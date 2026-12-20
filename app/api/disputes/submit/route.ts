import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { authenticateSession, extractSessionTokenFromRequest } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";
import {
  computeEvidenceDeadline,
  computeResolutionDeadline,
  calculateDisputePriority,
} from "@/lib/domain/dispute-resolution";
import type { DisputeType, DisputeRecord, DisputeEvidence } from "@/lib/types";
import crypto from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SubmitDisputeRequest {
  bookingRef: string;
  disputeType: DisputeType;
  summary: string;
  evidence?: {
    evidenceType: DisputeEvidence["evidenceType"];
    fileUrl?: string;
    description: string;
  }[];
}

/**
 * POST /api/disputes/submit
 * Allows customers or partners to submit a dispute for a booking.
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
    const body = (await req.json()) as SubmitDisputeRequest;
    const { bookingRef, disputeType, summary, evidence } = body;

    if (!bookingRef || !disputeType || !summary) {
      return NextResponse.json(
        { error: "Missing required fields: bookingRef, disputeType, summary" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const booking = await repos.bookings.getBooking(bookingRef);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    // Verify user is involved in this booking
    const isCustomer =
      booking.customerUid === authResult.session.uid ||
      booking.customerContact === authResult.session.verifiedContact;
    const isPartner = booking.partnerUid === authResult.session.uid;

    if (!isCustomer && !isPartner) {
      return NextResponse.json(
        { error: "You are not authorized to dispute this booking" },
        { status: 403 }
      );
    }

    const initiatedByRole = isCustomer ? "customer" : "partner";
    const respondentUid = isCustomer
      ? booking.partnerUid || ""
      : booking.customerUid || "";
    const respondentRole = isCustomer ? "partner" : "customer";

    const nowIso = new Date().toISOString();
    const disputeId = `DIS-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

    const daysOpen = 0; // Just created
    const priority = calculateDisputePriority({
      disputeType,
      totalAmountKobo: booking.customerTotalKobo,
      daysOpen,
    });

    const disputeEvidence: DisputeEvidence[] = (evidence || []).map((ev) => ({
      evidenceId: `EV-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
      submittedBy: authResult.session.uid,
      submittedByRole: initiatedByRole,
      evidenceType: ev.evidenceType,
      fileUrl: ev.fileUrl,
      description: ev.description,
      submittedAt: nowIso,
    }));

    const dispute: DisputeRecord = {
      disputeId,
      bookingRef,
      listingId: booking.listingId,
      disputeType,
      initiatedBy: authResult.session.uid,
      initiatedByRole,
      respondentUid,
      respondentRole,
      summary,
      status: "submitted",
      priority,
      evidence: disputeEvidence,
      evidenceDeadlineIso: computeEvidenceDeadline(nowIso),
      resolutionDeadlineIso: computeResolutionDeadline(nowIso),
      escalatedToSuperAdmin: false,
      createdAt: nowIso,
    };

    await repos.disputes.saveDispute(dispute);

    // Create a support issue linked to this dispute
    await repos.supportIssues.saveIssue({
      issueId: `ISS-${crypto.randomBytes(8).toString("hex").toUpperCase()}`,
      bookingRef,
      listingId: booking.listingId,
      reportedByUid: authResult.session.uid,
      reportedByRole: authResult.session.role,
      severity: priority === "urgent" || priority === "high" ? "high" : "medium",
      summary: `Dispute: ${disputeType} - ${summary}`,
      status: "open",
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "dispute_submitted",
      targetType: "dispute",
      targetId: disputeId,
      reason: `Submitted ${disputeType} dispute for booking ${bookingRef}`,
      afterSummary: JSON.stringify({ priority, status: "submitted" }),
    });

    return NextResponse.json({
      success: true,
      dispute,
    });
  } catch (error) {
    console.error("Error submitting dispute:", error);
    return NextResponse.json(
      { error: "Internal server error while submitting dispute" },
      { status: 500 }
    );
  }
}
