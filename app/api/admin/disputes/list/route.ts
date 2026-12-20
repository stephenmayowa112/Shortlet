import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/admin/disputes/list
 * Lists all disputes, optionally filtered by booking reference.
 * Requires Super Admin with MFA.
 */
export async function GET(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const { searchParams } = new URL(req.url);
    const bookingRef = searchParams.get("bookingRef");

    const repos = getRepositories();
    const disputes = bookingRef
      ? await repos.disputes.listByBookingRef(bookingRef)
      : await repos.disputes.listAll();

    return NextResponse.json({
      success: true,
      disputes,
      count: disputes.length,
    });
  } catch (error) {
    console.error("Error listing disputes:", error);
    return NextResponse.json(
      { error: "Internal server error while listing disputes" },
      { status: 500 }
    );
  }
}
