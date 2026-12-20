import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface AssignDisputeRequest {
  disputeId: string;
  investigatorUid: string;
}

/**
 * POST /api/admin/disputes/assign
 * Assigns a dispute to an investigator (Operational Admin or Super Admin).
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as AssignDisputeRequest;
    const { disputeId, investigatorUid } = body;

    if (!disputeId || !investigatorUid) {
      return NextResponse.json(
        { error: "Missing required fields: disputeId, investigatorUid" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const dispute = await repos.disputes.getDispute(disputeId);
    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
    }

    // Verify investigator exists and has admin role
    const investigator = await repos.users.getUser(investigatorUid);
    if (!investigator) {
      return NextResponse.json({ error: "Investigator not found" }, { status: 404 });
    }

    if (!["operational_admin", "super_admin"].includes(investigator.role)) {
      return NextResponse.json(
        { error: "Investigator must have admin role" },
        { status: 400 }
      );
    }

    const updatedDispute = {
      ...dispute,
      assignedInvestigatorUid: investigatorUid,
      status: "under_investigation" as const,
    };

    await repos.disputes.saveDispute(updatedDispute);

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "dispute_assigned",
      targetType: "dispute",
      targetId: disputeId,
      reason: `Assigned dispute to investigator ${investigatorUid}`,
      beforeSummary: JSON.stringify({ status: dispute.status }),
      afterSummary: JSON.stringify({ status: "under_investigation", investigatorUid }),
    });

    return NextResponse.json({
      success: true,
      dispute: updatedDispute,
    });
  } catch (error) {
    console.error("Error assigning dispute:", error);
    return NextResponse.json(
      { error: "Internal server error while assigning dispute" },
      { status: 500 }
    );
  }
}
