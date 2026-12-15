import { NextRequest, NextResponse } from "next/server";
import { validateProductionReadiness } from "@/lib/config/env";
import { verifyCronRequestSecret } from "@/lib/security/cron";
import { requireSuperAdminWithMfa } from "@/lib/security/session";

/**
 * Production Liveness & Readiness Probe (`GET /api/health`).
 * - Default public response returns minimal non-sensitive liveness status for load balancers.
 * - `?detailed=true` requires either MFA-verified Super Admin session or valid cron secret
 *   and returns boolean readiness flags (never exposes actual secrets).
 */
export async function GET(req: NextRequest) {
  const wantDetailed = req.nextUrl.searchParams.get("detailed") === "true";

  if (!wantDetailed) {
    return NextResponse.json(
      {
        status: "ok",
        service: "shortlet-connect-v1",
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const authorizedByCron = verifyCronRequestSecret(req.headers);
  if (!authorizedByCron) {
    const superAdmin = await requireSuperAdminWithMfa(req.headers);
    if (!superAdmin.ok) {
      return NextResponse.json(
        { error: "Detailed readiness diagnostics require Super Admin MFA or cron secret." },
        { status: superAdmin.status }
      );
    }
  }

  const report = validateProductionReadiness();
  return NextResponse.json(
    {
      status: report.readyForLiveMoney ? "ready" : "degraded_missing_config",
      service: "shortlet-connect-v1",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      ...report,
    },
    { headers: { "Cache-Control": "no-store, private" } }
  );
}
