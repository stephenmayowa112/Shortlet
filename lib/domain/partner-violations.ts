import type {
  ViolationType,
  ViolationSeverity,
  ConsequenceType,
  ViolationConsequenceRule,
  PartnerViolation,
  PartnerVerificationStatus,
} from "@/lib/types";

/**
 * Violation consequence rules defining automatic penalties based on offense count.
 * Critical violations result in immediate permanent ban.
 */
export const VIOLATION_CONSEQUENCE_RULES: ViolationConsequenceRule[] = [
  {
    violationType: "double_booking_breach",
    severity: "critical",
    firstOffense: "14_day_suspension",
    secondOffense: "90_day_suspension",
    thirdOffense: "permanent_ban",
    autoApply: true,
  },
  {
    violationType: "fake_listing",
    severity: "critical",
    firstOffense: "permanent_ban",
    secondOffense: "permanent_ban",
    thirdOffense: "permanent_ban",
    autoApply: true,
  },
  {
    violationType: "misrepresentation",
    severity: "major",
    firstOffense: "warning",
    secondOffense: "listing_removal",
    thirdOffense: "90_day_suspension",
    autoApply: true,
  },
  {
    violationType: "no_show",
    severity: "critical",
    firstOffense: "warning",
    secondOffense: "90_day_suspension",
    thirdOffense: "permanent_ban",
    autoApply: true,
  },
  {
    violationType: "property_damage_dispute",
    severity: "major",
    firstOffense: "warning",
    secondOffense: "listing_removal",
    thirdOffense: "90_day_suspension",
    autoApply: false,
  },
  {
    violationType: "harassment",
    severity: "critical",
    firstOffense: "30_day_suspension",
    secondOffense: "permanent_ban",
    thirdOffense: "permanent_ban",
    autoApply: true,
  },
  {
    violationType: "payment_fraud",
    severity: "critical",
    firstOffense: "permanent_ban",
    secondOffense: "permanent_ban",
    thirdOffense: "permanent_ban",
    autoApply: true,
  },
  {
    violationType: "policy_violation",
    severity: "minor",
    firstOffense: "warning",
    secondOffense: "warning",
    thirdOffense: "14_day_suspension",
    autoApply: false,
  },
];

/**
 * Returns the recommended consequence based on violation type, severity, and offense count.
 */
export function getRecommendedConsequence(params: {
  violationType: ViolationType;
  severity: ViolationSeverity;
  priorConfirmedViolations: PartnerViolation[];
}): ConsequenceType {
  const { violationType, severity, priorConfirmedViolations } = params;

  const rule = VIOLATION_CONSEQUENCE_RULES.find(
    (r) => r.violationType === violationType && r.severity === severity
  );

  if (!rule) {
    // Default fallback for unmatched rules
    if (severity === "critical") return "30_day_suspension";
    if (severity === "major") return "warning";
    return "warning";
  }

  // Count prior confirmed violations of the same type
  const sameTypeCount = priorConfirmedViolations.filter(
    (v) => v.violationType === violationType && v.status === "confirmed"
  ).length;

  if (sameTypeCount === 0) return rule.firstOffense;
  if (sameTypeCount === 1) return rule.secondOffense;
  return rule.thirdOffense;
}

/**
 * Computes the partner's status based on their most severe active consequence.
 */
export function computePartnerStatus(params: {
  currentStatus: PartnerVerificationStatus;
  activeViolations: PartnerViolation[];
  nowIso?: string;
}): PartnerVerificationStatus {
  const { currentStatus, activeViolations, nowIso = new Date().toISOString() } = params;

  // If already permanently banned, stay banned
  if (currentStatus === "permanently_banned") {
    return "permanently_banned";
  }

  // Check for active permanent ban
  const permanentBan = activeViolations.find(
    (v) =>
      v.status === "confirmed" &&
      v.consequenceApplied === "permanent_ban"
  );
  if (permanentBan) return "permanently_banned";

  // Check for active temporary suspensions
  const activeSuspension = activeViolations.find((v) => {
    if (v.status !== "confirmed") return false;
    if (
      !["14_day_suspension", "30_day_suspension", "90_day_suspension"].includes(
        v.consequenceApplied
      )
    ) {
      return false;
    }
    if (!v.suspensionEndIso) return false;
    return new Date(v.suspensionEndIso) > new Date(nowIso);
  });

  if (activeSuspension) return "temporarily_suspended";

  // Check for under investigation status
  const underInvestigation = activeViolations.find(
    (v) => v.status === "under_investigation"
  );
  if (underInvestigation) return "under_investigation";

  // Check for warnings
  const hasWarning = activeViolations.find(
    (v) => v.status === "confirmed" && v.consequenceApplied === "warning"
  );
  if (hasWarning && currentStatus === "approved") return "warned";

  // Otherwise, return current status or default to approved if previously approved
  if (["approved", "warned"].includes(currentStatus)) return "approved";
  return currentStatus;
}

/**
 * Computes suspension end date based on consequence type and start date.
 */
export function computeSuspensionEndDate(params: {
  consequenceType: ConsequenceType;
  startIso: string;
}): string | null {
  const { consequenceType, startIso } = params;
  const startDate = new Date(startIso);

  switch (consequenceType) {
    case "14_day_suspension":
      startDate.setDate(startDate.getDate() + 14);
      return startDate.toISOString();
    case "30_day_suspension":
      startDate.setDate(startDate.getDate() + 30);
      return startDate.toISOString();
    case "90_day_suspension":
      startDate.setDate(startDate.getDate() + 90);
      return startDate.toISOString();
    case "permanent_ban":
      return null; // No end date for permanent ban
    default:
      return null;
  }
}

/**
 * Checks if a partner is currently suspended.
 */
export function isPartnerSuspended(params: {
  verificationStatus: PartnerVerificationStatus;
  nowIso?: string;
}): boolean {
  const { verificationStatus } = params;
  return (
    verificationStatus === "temporarily_suspended" ||
    verificationStatus === "permanently_banned" ||
    verificationStatus === "suspended"
  );
}

/**
 * Returns a numeric severity score for sorting and filtering.
 */
export function getViolationSeverityScore(severity: ViolationSeverity): number {
  switch (severity) {
    case "critical":
      return 3;
    case "major":
      return 2;
    case "minor":
      return 1;
    default:
      return 0;
  }
}

/**
 * Determines if a violation should trigger automatic enforcement.
 */
export function shouldAutoApplyConsequence(params: {
  violationType: ViolationType;
  severity: ViolationSeverity;
}): boolean {
  const rule = VIOLATION_CONSEQUENCE_RULES.find(
    (r) =>
      r.violationType === params.violationType &&
      r.severity === params.severity
  );
  return rule?.autoApply ?? false;
}
