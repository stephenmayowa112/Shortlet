import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";
import type { DisputeResolution, CompensationReason } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ResolveDisputeRequest {
  disputeId: string;
  finalResolution: DisputeResolution;
  resolutionReason: string;
  createCompensation?: boolean;
  compensationReason?: CompensationReason;
}

/**
 * POST /api/admin/disputes/resolve
 * Resolves a dispute with a final decision.
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as ResolveDisputeRequest;
    const {
      disputeId,
      finalResolution,
      resolutionReason,
      createCompensation,
      compensationReason,
    } = body;

    if (!disputeId || !finalResolution || !resolutionReason) {
      return NextResponse.json(
        { error: "Missing required fields: disputeId, finalResolution, resolutionReason" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const dispute = await repos.disputes.getDispute(disputeId);
    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
    }

    if (!["awaiting_decision", "escalated", "under_investigation"].includes(dispute.status)) {
      return NextResponse.json(
        { error: "Dispute must be awaiting decision to resolve" },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const updatedDispute = {
      ...dispute,
      finalResolution,
      resolutionReason,
      status: "resolved" as const,
      resolvedAt: nowIso,
      resolvedBy: authResult.session.uid,
    };

    await repos.disputes.saveDispute(updatedDispute);

    // Create compensation record if requested
    let compensationId: string | undefined;
    if (createCompensation && compensationReason) {
      const booking = await repos.bookings.getBooking(dispute.bookingRef);
      if (booking) {
        const { calculateCompensation } = await import("@/lib/domain/compensation");
        const crypto = await import("node:crypto");

        const calculation = calculateCompensation({
          reason: compensationReason,
          rentalPrincipalKobo: booking.rentalPrincipalKobo,
          serviceChargeKobo: booking.serviceChargeKobo,
          cautionFeeKobo: booking.cautionFeeKobo,
        });

        if (calculation) {
          compensationId = `COMP-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

          const guestTotalKobo =
            calculation.guestRefundKobo + calculation.guestInconvenienceKobo;
          const agentTotalKobo =
            calculation.agentCompensationKobo + calculation.agentInconvenienceKobo;
          const affectedParty =
            guestTotalKobo > 0 && agentTotalKobo > 0
              ? "both"
              : guestTotalKobo > 0
                ? "guest"
                : "agent";

          await repos.compensations.saveCompensation({
            compensationId,
            bookingRef: dispute.bookingRef,
            reason: compensationReason,
            affectedParty,
            guestUid: booking.customerUid,
            agentUid: booking.partnerUid,
            ownerUid: booking.partnerUid,
            guestRefundKobo: calculation.guestRefundKobo,
            guestInconvenienceKobo: calculation.guestInconvenienceKobo,
            agentCompensationKobo: calculation.agentCompensationKobo,
            agentInconvenienceKobo: calculation.agentInconvenienceKobo,
            totalCompensationKobo: calculation.totalCompensationKobo,
            currency: "NGN",
            status: "proposed",
            proposedBy: authResult.session.uid,
            proposedAt: nowIso,
            createdAt: nowIso,
          });

          // Link compensation to dispute
          updatedDispute.compensationId = compensationId;
          await repos.disputes.saveDispute(updatedDispute);
        }
      }
    }

    // Update associated support issue to closed
    const issues = await repos.supportIssues.listByBookingRef(dispute.bookingRef);
    for (const issue of issues) {
      if (issue.status === "open" || issue.status === "escalated") {
        await repos.supportIssues.saveIssue({
          ...issue,
          status: "closed",
          resolutionNotes: `Dispute resolved: ${finalResolution}`,
          updatedAt: nowIso,
        });
      }
    }

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "dispute_resolved",
      targetType: "dispute",
      targetId: disputeId,
      reason: `Resolved dispute with ${finalResolution}: ${resolutionReason}`,
      beforeSummary: JSON.stringify({ status: dispute.status }),
      afterSummary: JSON.stringify({
        status: "resolved",
        finalResolution,
        compensationId,
      }),
    });

    return NextResponse.json({
      success: true,
      dispute: updatedDispute,
      compensationId,
    });
  } catch (error) {
    console.error("Error resolving dispute:", error);
    return NextResponse.json(
      { error: "Internal server error while resolving dispute" },
      { status: 500 }
    );
  }
}
