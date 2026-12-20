import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";
import {
  getRecommendedResolution,
  shouldEscalateToSuperAdmin,
  calculateDisputeDaysOpen,
} from "@/lib/domain/dispute-resolution";
import type { DisputeResolution } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface InvestigateDisputeRequest {
  disputeId: string;
  investigationNotes: string;
  recommendedResolution?: DisputeResolution;
  escalate?: boolean;
  escalationReason?: string;
}

/**
 * POST /api/admin/disputes/investigate
 * Updates investigation notes and recommended resolution for a dispute.
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as InvestigateDisputeRequest;
    const {
      disputeId,
      investigationNotes,
      recommendedResolution,
      escalate,
      escalationReason,
    } = body;

    if (!disputeId || !investigationNotes) {
      return NextResponse.json(
        { error: "Missing required fields: disputeId, investigationNotes" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const dispute = await repos.disputes.getDispute(disputeId);
    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
    }

    const booking = await repos.bookings.getBooking(dispute.bookingRef);
    if (!booking) {
      return NextResponse.json({ error: "Associated booking not found" }, { status: 404 });
    }

    // Count evidence by role
    const guestEvidenceCount = dispute.evidence.filter(
      (e) => e.submittedByRole === "customer"
    ).length;
    const ownerEvidenceCount = dispute.evidence.filter(
      (e) => e.submittedByRole === "partner"
    ).length;

    // Get AI-recommended resolution if not provided
    const finalRecommendedResolution =
      recommendedResolution ||
      getRecommendedResolution({
        disputeType: dispute.disputeType,
        initiatedByRole: dispute.initiatedByRole,
        guestEvidenceCount,
        ownerEvidenceCount,
        investigationNotes,
      });

    // Check if should auto-escalate
    const daysOpen = calculateDisputeDaysOpen(dispute.createdAt);
    const autoEscalate = shouldEscalateToSuperAdmin({
      disputeType: dispute.disputeType,
      totalAmountKobo: booking.customerTotalKobo,
      evidenceCount: dispute.evidence.length,
      daysOpen,
    });

    const shouldEscalate = escalate || autoEscalate;

    const updatedDispute = {
      ...dispute,
      investigationNotes,
      recommendedResolution: finalRecommendedResolution,
      status: shouldEscalate ? ("escalated" as const) : ("awaiting_decision" as const),
      escalatedToSuperAdmin: shouldEscalate,
      escalationReason: shouldEscalate
        ? escalationReason || "Auto-escalated based on dispute criteria"
        : undefined,
    };

    await repos.disputes.saveDispute(updatedDispute);

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "dispute_investigated",
      targetType: "dispute",
      targetId: disputeId,
      reason: shouldEscalate
        ? `Investigation complete, escalated: ${escalationReason || "Auto-escalated"}`
        : `Investigation complete, recommended resolution: ${finalRecommendedResolution}`,
      beforeSummary: JSON.stringify({ status: dispute.status }),
      afterSummary: JSON.stringify({
        status: updatedDispute.status,
        recommendedResolution: finalRecommendedResolution,
        escalated: shouldEscalate,
      }),
    });

    return NextResponse.json({
      success: true,
      dispute: updatedDispute,
      autoEscalated: autoEscalate,
    });
  } catch (error) {
    console.error("Error investigating dispute:", error);
    return NextResponse.json(
      { error: "Internal server error while investigating dispute" },
      { status: 500 }
    );
  }
}
