import type {
  DisputeType,
  DisputeStatus,
  DisputeResolution,
  DisputeRecord,
} from "@/lib/types";

/**
 * Investigation timeline in hours for dispute resolution.
 * Disputes must be resolved within this timeframe.
 */
export const DISPUTE_INVESTIGATION_TIMELINE_HOURS = 72; // 3 days

/**
 * Evidence submission window in hours after dispute is submitted.
 * Both parties can submit evidence during this period.
 */
export const EVIDENCE_SUBMISSION_WINDOW_HOURS = 48; // 2 days

/**
 * Computes the deadline for evidence submission.
 */
export function computeEvidenceDeadline(submittedAtIso: string): string {
  const submittedAt = new Date(submittedAtIso);
  submittedAt.setHours(
    submittedAt.getHours() + EVIDENCE_SUBMISSION_WINDOW_HOURS
  );
  return submittedAt.toISOString();
}

/**
 * Computes the deadline for dispute resolution.
 */
export function computeResolutionDeadline(submittedAtIso: string): string {
  const submittedAt = new Date(submittedAtIso);
  submittedAt.setHours(
    submittedAt.getHours() + DISPUTE_INVESTIGATION_TIMELINE_HOURS
  );
  return submittedAt.toISOString();
}

/**
 * Determines if a dispute should be escalated to Super Admin.
 */
export function shouldEscalateToSuperAdmin(params: {
  disputeType: DisputeType;
  totalAmountKobo: number;
  evidenceCount: number;
  daysOpen: number;
}): boolean {
  const { disputeType, totalAmountKobo, evidenceCount, daysOpen } = params;

  // Auto-escalate high-value disputes (> ₦500,000)
  if (totalAmountKobo > 50000000) return true;

  // Auto-escalate if dispute is open for more than resolution timeline
  if (daysOpen > DISPUTE_INVESTIGATION_TIMELINE_HOURS / 24) return true;

  // Auto-escalate specific dispute types
  const criticalTypes: DisputeType[] = [
    "booking_cancellation",
    "access_denied",
    "damage_claim",
  ];
  if (criticalTypes.includes(disputeType) && evidenceCount > 5) return true;

  return false;
}

/**
 * Returns recommended resolution based on dispute type and evidence analysis.
 * This is a simplified recommendation engine - real implementation would analyze evidence.
 */
export function getRecommendedResolution(params: {
  disputeType: DisputeType;
  initiatedByRole: "customer" | "partner";
  guestEvidenceCount: number;
  ownerEvidenceCount: number;
  investigationNotes?: string;
}): DisputeResolution {
  const {
    disputeType,
    initiatedByRole,
    guestEvidenceCount,
    ownerEvidenceCount,
    investigationNotes,
  } = params;

  // This is a simplified recommendation logic
  // Real implementation would use ML/AI or comprehensive rule engine

  // If guest has significantly more evidence
  if (guestEvidenceCount > ownerEvidenceCount + 2) {
    if (disputeType === "damage_claim") {
      return "owner_favor_damage_compensation";
    }
    return "guest_favor_full_refund";
  }

  // If owner has significantly more evidence
  if (ownerEvidenceCount > guestEvidenceCount + 2) {
    if (disputeType === "damage_claim") {
      return "owner_favor_damage_compensation";
    }
    return "owner_favor_no_refund";
  }

  // Balanced evidence - type-specific defaults
  switch (disputeType) {
    case "booking_cancellation":
      return initiatedByRole === "customer"
        ? "guest_favor_partial_refund"
        : "owner_favor_no_refund";

    case "property_condition":
      return "guest_favor_partial_refund";

    case "amenity_mismatch":
      return "guest_favor_partial_refund";

    case "pricing_dispute":
      return "mutual_settlement";

    case "damage_claim":
      return "owner_favor_damage_compensation";

    case "access_denied":
      return "guest_favor_full_refund";

    case "refund_request":
      return "guest_favor_partial_refund";

    case "service_quality":
      return "guest_favor_partial_refund";

    default:
      return "mutual_settlement";
  }
}

/**
 * Calculates the number of days a dispute has been open.
 */
export function calculateDisputeDaysOpen(createdAtIso: string): number {
  const createdAt = new Date(createdAtIso);
  const now = new Date();
  const diffMs = now.getTime() - createdAt.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Determines dispute priority based on type, amount, and time open.
 */
export function calculateDisputePriority(params: {
  disputeType: DisputeType;
  totalAmountKobo: number;
  daysOpen: number;
}): "low" | "medium" | "high" | "urgent" {
  const { disputeType, totalAmountKobo, daysOpen } = params;

  // Urgent if past resolution deadline
  if (daysOpen > DISPUTE_INVESTIGATION_TIMELINE_HOURS / 24) return "urgent";

  // High priority for critical types or high amounts
  const criticalTypes: DisputeType[] = ["access_denied", "damage_claim"];
  if (criticalTypes.includes(disputeType) || totalAmountKobo > 50000000) {
    return "high";
  }

  // Medium priority for time-sensitive types
  const timeSensitiveTypes: DisputeType[] = [
    "booking_cancellation",
    "refund_request",
  ];
  if (timeSensitiveTypes.includes(disputeType) || daysOpen > 1) {
    return "medium";
  }

  return "low";
}
