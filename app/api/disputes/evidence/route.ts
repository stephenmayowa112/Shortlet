import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { authenticateSession, extractSessionTokenFromRequest } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";
import type { DisputeEvidence } from "@/lib/types";
import crypto from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SubmitEvidenceRequest {
  disputeId: string;
  evidenceType: DisputeEvidence["evidenceType"];
  fileUrl?: string;
  description: string;
}

/**
 * POST /api/disputes/evidence
 * Allows involved parties to submit additional evidence for a dispute.
 * Requires authentication.
 */
export async function POST(req: NextRequest) {
  const token = extractSessionTokenFromRequest(req.headers);
  const authResult = await authenticateSession(token);

  if (!authResult.ok) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as SubmitEvidenceRequest;
    const { disputeId, evidenceType, fileUrl, description } = body;

    if (!disputeId || !evidenceType || !description) {
      return NextResponse.json(
        { error: "Missing required fields: disputeId, evidenceType, description" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const dispute = await repos.disputes.getDispute(disputeId);
    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 });
    }

    // Verify user is involved in this dispute
    const booking = await repos.bookings.getBooking(dispute.bookingRef);
    if (!booking) {
      return NextResponse.json({ error: "Associated booking not found" }, { status: 404 });
    }

    const isInvolved =
      dispute.initiatedBy === authResult.session.uid ||
      dispute.respondentUid === authResult.session.uid ||
      booking.customerUid === authResult.session.uid ||
      booking.partnerUid === authResult.session.uid;

    if (!isInvolved) {
      return NextResponse.json(
        { error: "You are not authorized to submit evidence for this dispute" },
        { status: 403 }
      );
    }

    // Check if evidence submission window is still open
    const nowIso = new Date().toISOString();
    if (dispute.evidenceDeadlineIso && new Date(nowIso) > new Date(dispute.evidenceDeadlineIso)) {
      return NextResponse.json(
        { error: "Evidence submission deadline has passed" },
        { status: 400 }
      );
    }

    const submitterRole =
      dispute.initiatedBy === authResult.session.uid
        ? dispute.initiatedByRole
        : dispute.respondentRole;

    const newEvidence: DisputeEvidence = {
      evidenceId: `EV-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
      submittedBy: authResult.session.uid,
      submittedByRole: submitterRole,
      evidenceType,
      fileUrl,
      description,
      submittedAt: nowIso,
    };

    const updatedDispute = {
      ...dispute,
      evidence: [...dispute.evidence, newEvidence],
      status: dispute.status === "submitted" ? ("evidence_collection" as const) : dispute.status,
    };

    await repos.disputes.saveDispute(updatedDispute);

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "dispute_evidence_submitted",
      targetType: "dispute",
      targetId: disputeId,
      reason: `Submitted ${evidenceType} evidence for dispute ${disputeId}`,
      afterSummary: JSON.stringify({ evidenceCount: updatedDispute.evidence.length }),
    });

    return NextResponse.json({
      success: true,
      evidence: newEvidence,
      dispute: updatedDispute,
    });
  } catch (error) {
    console.error("Error submitting evidence:", error);
    return NextResponse.json(
      { error: "Internal server error while submitting evidence" },
      { status: 500 }
    );
  }
}
