import { NextRequest, NextResponse } from "next/server";
import { purgeExpiredIdentityDocs } from "@/lib/adapters/identity-doc-storage";
import { verifyCronRequestSecret } from "@/lib/security/cron";
import { requireSuperAdminWithMfa } from "@/lib/security/session";

async function handlePurgeRequest(req: NextRequest, nowIsoOverride?: string) {
  let actorUid = "system_retention_job";
  if (!verifyCronRequestSecret(req.headers)) {
    const guard = await requireSuperAdminWithMfa(req.headers);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.error, code: guard.code }, { status: guard.status });
    }
    actorUid = guard.session.uid;
  }

  const result = await purgeExpiredIdentityDocs(actorUid, nowIsoOverride);
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { nowIso?: string };
  return handlePurgeRequest(req, body.nowIso);
}

/** Supports Vercel Cron GET invocations authenticated via Authorization: Bearer $CRON_SECRET. */
export async function GET(req: NextRequest) {
  return handlePurgeRequest(req);
}
