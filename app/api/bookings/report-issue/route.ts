import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRepositories } from "@/lib/repositories";
import {
  evaluateEscrowAndCheckIns,
  isInsideIssueReportingWindow,
} from "@/lib/domain/escrow-wallet";
import {
  authenticateSession,
  extractSessionTokenFromRequest,
  verifyMutationOrigin,
} from "@/lib/security/session";
import type { SupportIssue } from "@/lib/types";

const ReportIssueSchema = z.object({
  bookingRef: z.string().min(4).max(60),
  summary: z.string().min(5).max(1000),
  severity: z.enum(["low", "medium", "high"]).default("high"),
  nowIso: z.string().datetime().optional(),
});

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req.headers)) {
    return NextResponse.json({ error: "Cross-origin mutation rejected." }, { status: 403 });
  }

  const token = extractSessionTokenFromRequest(req.headers);
  const auth = await authenticateSession(token);
  if (!auth.ok) {
    return NextResponse.json(
      { error: "Authentication required to report a booking issue.", code: auth.code },
      { status: auth.code === "ACCOUNT_SUSPENDED" ? 403 : 401 }
    );
  }

  const parsed = ReportIssueSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid issue report payload." },
      { status: 400 }
    );
  }

  const { session } = auth;
  const repos = getRepositories();
  const booking = await repos.bookings.getBooking(parsed.data.bookingRef);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const isStaff = session.role === "operational_admin" || session.role === "super_admin";
  const isOwnerCustomer =
    session.role === "customer" &&
    session.verifiedContact === booking.customerContact.trim().toLowerCase();

  if (!isStaff && !isOwnerCustomer) {
    return NextResponse.json(
      { error: "You do not have permission to report an issue on this booking." },
      { status: 403 }
    );
  }

  const nowIso =
    process.env.NODE_ENV !== "production" && parsed.data.nowIso
      ? parsed.data.nowIso
      : new Date().toISOString();

  if (!isStaff) {
    if (!booking.paymentVerified || booking.status === "cancelled") {
      return NextResponse.json(
        { error: "Issues can only be filed against paid, active bookings." },
        { status: 409 }
      );
    }
    if (booking.payoutStatus === "released") {
      return NextResponse.json(
        {
          error:
            "Partner payout has already been released after the 6-hour issue window closed. Please contact Concierge Support.",
        },
        { status: 409 }
      );
    }
    if (
      booking.issueWindowClosesAtIso &&
      Date.parse(nowIso) >= Date.parse(booking.issueWindowClosesAtIso)
    ) {
      return NextResponse.json(
        {
          error: `The 6-hour post-check-in issue-reporting window closed at ${booking.issueWindowClosesAtIso}. Contact Concierge Desk for manual assistance.`,
        },
        { status: 409 }
      );
    }
  }

  const issue: SupportIssue = {
    issueId: `ISS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex")}`,
    bookingRef: booking.bookingRef,
    listingId: booking.listingId,
    reportedByUid: session.uid,
    reportedByRole: isStaff ? "operational_admin" : "customer",
    severity: parsed.data.severity,
    summary: parsed.data.summary.trim(),
    status: "escalated",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await repos.supportIssues.saveIssue(issue);

  const [ledgerEntries, bookingIssues] = await Promise.all([
    repos.ledger.listByBookingRef(booking.bookingRef),
    repos.supportIssues.listByBookingRef(booking.bookingRef),
  ]);

  const evalResult = evaluateEscrowAndCheckIns({
    bookings: [booking],
    ledgerEntries,
    supportIssues: bookingIssues,
    nowIso,
  });
  const updatedBooking = evalResult.bookings[0] ?? booking;
  await repos.bookings.saveBooking(updatedBooking);

  await repos.audit.append({
    actorUid: session.uid,
    actorRole: session.role,
    action: "ESCROW_FROZEN_ISSUE_REPORTED",
    targetType: "booking",
    targetId: booking.bookingRef,
    reason: issue.summary,
    beforeSummary: `payoutStatus=${booking.payoutStatus ?? "pending"}`,
    afterSummary: `payoutStatus=${updatedBooking.payoutStatus ?? "held_dispute"}, issueId=${issue.issueId}`,
    createdAt: nowIso,
  });

  return NextResponse.json({
    issue,
    booking: updatedBooking,
    insideSixHourWindow: isInsideIssueReportingWindow(updatedBooking, nowIso),
  });
}
