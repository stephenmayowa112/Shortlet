import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/admin/compensation/list
 * Lists all compensations, optionally filtered by booking reference.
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
    const compensations = bookingRef
      ? await repos.compensations.listByBookingRef(bookingRef)
      : await repos.compensations.listAll();

    return NextResponse.json({
      success: true,
      compensations,
      count: compensations.length,
    });
  } catch (error) {
    console.error("Error listing compensations:", error);
    return NextResponse.json(
      { error: "Internal server error while listing compensations" },
      { status: 500 }
    );
  }
}
