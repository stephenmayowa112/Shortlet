import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ApproveCompensationRequest {
  compensationId: string;
  approve: boolean;
  rejectionReason?: string;
}

/**
 * POST /api/admin/compensation/approve
 * Approves or rejects a proposed compensation.
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as ApproveCompensationRequest;
    const { compensationId, approve, rejectionReason } = body;

    if (!compensationId || typeof approve !== "boolean") {
      return NextResponse.json(
        { error: "Missing required fields: compensationId, approve" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const compensation = await repos.compensations.getCompensation(compensationId);
    if (!compensation) {
      return NextResponse.json({ error: "Compensation not found" }, { status: 404 });
    }

    if (compensation.status !== "proposed") {
      return NextResponse.json(
        { error: "Only proposed compensations can be approved/rejected" },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const updatedCompensation = {
      ...compensation,
      status: approve ? ("approved" as const) : ("rejected" as const),
      approvedBy: authResult.session.uid,
      approvedAt: nowIso,
      rejectionReason: approve ? undefined : rejectionReason,
    };

    await repos.compensations.saveCompensation(updatedCompensation);

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: approve ? "compensation_approved" : "compensation_rejected",
      targetType: "compensation",
      targetId: compensationId,
      reason: approve
        ? `Approved compensation of ₦${(compensation.totalCompensationKobo / 100).toFixed(2)}`
        : `Rejected compensation: ${rejectionReason || "No reason provided"}`,
      beforeSummary: JSON.stringify({ status: "proposed" }),
      afterSummary: JSON.stringify({ status: updatedCompensation.status }),
    });

    return NextResponse.json({
      success: true,
      compensation: updatedCompensation,
    });
  } catch (error) {
    console.error("Error approving compensation:", error);
    return NextResponse.json(
      { error: "Internal server error while approving compensation" },
      { status: 500 }
    );
  }
}
