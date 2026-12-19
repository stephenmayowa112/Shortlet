import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepositories } from "@/lib/repositories";
import { evaluateEscrowAndCheckIns } from "@/lib/domain/escrow-wallet";
import { verifyCronRequestSecret } from "@/lib/security/cron";
import {
  authenticateSession,
  extractSessionTokenFromRequest,
  verifyMutationOrigin,
} from "@/lib/security/session";

const AutoCheckInBodySchema = z
  .object({
    nowIso: z.string().datetime().optional(),
  })
  .optional();

async function handleAutoCheckIn(req: NextRequest, nowIsoOverride?: string) {
  const isCron = verifyCronRequestSecret(req.headers);
  let actorUid = "system_cron_auto_checkin";
  let actorRole: "system" | "operational_admin" | "super_admin" = "system";
  let triggeredBy: "scheduled_cron" | "staff_manual" = "scheduled_cron";

  if (!isCron) {
    if (req.method === "POST" && !verifyMutationOrigin(req.headers)) {
      return NextResponse.json({ error: "Cross-origin mutation rejected." }, { status: 403 });
    }
    const token = extractSessionTokenFromRequest(req.headers);
    const auth = await authenticateSession(token);
    if (!auth.ok) {
      return NextResponse.json(
        { error: "Cron secret or active staff session required.", code: auth.code },
        { status: auth.code === "ACCOUNT_SUSPENDED" ? 403 : 401 }
      );
    }
    if (auth.session.role !== "operational_admin" && auth.session.role !== "super_admin") {
      return NextResponse.json(
        { error: "Only Shortlet Connect admins or cron workers may trigger automatic check-ins." },
        { status: 403 }
      );
    }
    actorUid = auth.session.uid;
    actorRole = auth.session.role;
    triggeredBy = "staff_manual";
  }

  const nowIso =
    process.env.NODE_ENV !== "production" && nowIsoOverride
      ? nowIsoOverride
      : new Date().toISOString();

  const repos = getRepositories();
  const [bookings, ledgerEntries, supportIssues] = await Promise.all([
    repos.bookings.listAll(),
    repos.ledger.listAll(),
    repos.supportIssues.listAll(),
  ]);

  const evaluation = evaluateEscrowAndCheckIns({
    bookings,
    ledgerEntries,
    supportIssues,
    nowIso,
  });

  const updatedSet = new Set(evaluation.updatedRefs);
  const autoSet = new Set(evaluation.autoCheckedInRefs);

  for (const booking of evaluation.bookings) {
    if (updatedSet.has(booking.bookingRef)) {
      await repos.bookings.saveBooking(booking);
    }
    if (autoSet.has(booking.bookingRef)) {
      await repos.audit.append({
        actorUid,
        actorRole,
        action: "AUTO_CHECKIN_2PM_WAT",
        targetType: "booking",
        targetId: booking.bookingRef,
        reason: `Automatic 2:00 PM WAT check-in processed (${triggeredBy}); 6-hour issue-reporting window opened until ${booking.issueWindowClosesAtIso ?? "unknown"}.`,
        beforeSummary: "status=confirmed",
        afterSummary: `status=checked_in, payoutStatus=${booking.payoutStatus ?? "pending"}`,
        createdAt: nowIso,
      });
    }
  }

  return NextResponse.json({
    triggeredBy,
    evaluatedCount: bookings.length,
    updatedCount: evaluation.updatedRefs.length,
    autoCheckedInRefs: evaluation.autoCheckedInRefs,
    updatedRefs: evaluation.updatedRefs,
    ranAtIso: nowIso,
  });
}

export async function POST(req: NextRequest) {
  let nowIsoOverride: string | undefined;
  try {
    const text = await req.text();
    if (text.trim()) {
      const parsed = AutoCheckInBodySchema.safeParse(JSON.parse(text));
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid auto-checkin payload." },
          { status: 400 }
        );
      }
      nowIsoOverride = parsed.data?.nowIso;
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
  return handleAutoCheckIn(req, nowIsoOverride);
}

export async function GET(req: NextRequest) {
  const param = req.nextUrl.searchParams.get("nowIso") ?? undefined;
  return handleAutoCheckIn(req, param);
}
