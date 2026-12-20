import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/admin/violations/list
 * Lists all violations, optionally filtered by partner UID.
 * Requires Super Admin with MFA.
 */
export async function GET(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const { searchParams } = new URL(req.url);
    const partnerUid = searchParams.get("partnerUid");

    const repos = getRepositories();
    const violations = partnerUid
      ? await repos.violations.listByPartner(partnerUid)
      : await repos.violations.listAll();

    return NextResponse.json({
      success: true,
      violations,
      count: violations.length,
    });
  } catch (error) {
    console.error("Error listing violations:", error);
    return NextResponse.json(
      { error: "Internal server error while listing violations" },
      { status: 500 }
    );
  }
}
