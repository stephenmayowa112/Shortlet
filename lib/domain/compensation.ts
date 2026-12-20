import type {
  CompensationReason,
  CompensationPolicy,
  ConsequenceType,
} from "@/lib/types";

/**
 * Compensation policies defining automatic compensation rules for different scenarios.
 * All amounts in kobo (1 Naira = 100 kobo).
 */
export const COMPENSATION_POLICIES: CompensationPolicy[] = [
  {
    reason: "owner_double_booking",
    guestRefundPercentage: 100,
    guestInconvenienceKobo: 5000000, // ₦50,000
    agentCompensationPercentage: 50,
    agentInconvenienceKobo: 2500000, // ₦25,000
    ownerPenalty: "14_day_suspension",
    requiresSuperAdminApproval: true,
  },
  {
    reason: "fake_listing",
    guestRefundPercentage: 100,
    guestInconvenienceKobo: 10000000, // ₦100,000
    agentCompensationPercentage: 100, // If agent was innocent
    agentInconvenienceKobo: 0,
    ownerPenalty: "permanent_ban",
    requiresSuperAdminApproval: true,
  },
  {
    reason: "major_misrepresentation",
    guestRefundPercentage: 50,
    guestInconvenienceKobo: 0,
    agentCompensationPercentage: 100, // Agent keeps commission
    agentInconvenienceKobo: 0,
    ownerPenalty: "warning",
    requiresSuperAdminApproval: true,
  },
  {
    reason: "no_show",
    guestRefundPercentage: 100,
    guestInconvenienceKobo: 2500000, // ₦25,000
    agentCompensationPercentage: 100,
    agentInconvenienceKobo: 0,
    ownerPenalty: "30_day_suspension",
    requiresSuperAdminApproval: true,
  },
  {
    reason: "platform_failure",
    guestRefundPercentage: 100,
    guestInconvenienceKobo: 2500000, // ₦25,000 voucher
    agentCompensationPercentage: 100,
    agentInconvenienceKobo: 0,
    ownerPenalty: "none",
    requiresSuperAdminApproval: true,
  },
  {
    reason: "property_damage_refund",
    guestRefundPercentage: 100, // Of caution deposit
    guestInconvenienceKobo: 0,
    agentCompensationPercentage: 100,
    agentInconvenienceKobo: 0,
    ownerPenalty: "none",
    requiresSuperAdminApproval: false,
  },
  {
    reason: "service_failure",
    guestRefundPercentage: 25,
    guestInconvenienceKobo: 0,
    agentCompensationPercentage: 100,
    agentInconvenienceKobo: 0,
    ownerPenalty: "warning",
    requiresSuperAdminApproval: false,
  },
];

/**
 * Returns the compensation policy for a given reason.
 */
export function getCompensationPolicy(
  reason: CompensationReason
): CompensationPolicy | null {
  return COMPENSATION_POLICIES.find((p) => p.reason === reason) || null;
}

/**
 * Calculates compensation amounts based on booking details and reason.
 */
export function calculateCompensation(params: {
  reason: CompensationReason;
  rentalPrincipalKobo: number;
  serviceChargeKobo: number;
  cautionFeeKobo: number;
  agentCommissionKobo?: number;
}): {
  guestRefundKobo: number;
  guestInconvenienceKobo: number;
  agentCompensationKobo: number;
  agentInconvenienceKobo: number;
  totalCompensationKobo: number;
  ownerPenalty: ConsequenceType;
  requiresSuperAdminApproval: boolean;
} | null {
  const policy = getCompensationPolicy(params.reason);
  if (!policy) return null;

  const {
    rentalPrincipalKobo,
    serviceChargeKobo,
    cautionFeeKobo,
    agentCommissionKobo = 0,
  } = params;

  // For property damage refund, base calculation on caution fee
  const baseAmount =
    params.reason === "property_damage_refund"
      ? cautionFeeKobo
      : rentalPrincipalKobo + serviceChargeKobo;

  const guestRefundKobo = Math.round(
    (baseAmount * policy.guestRefundPercentage) / 100
  );
  const guestInconvenienceKobo = policy.guestInconvenienceKobo;

  const agentCompensationKobo =
    agentCommissionKobo > 0
      ? Math.round((agentCommissionKobo * policy.agentCompensationPercentage) / 100)
      : 0;
  const agentInconvenienceKobo = policy.agentInconvenienceKobo;

  const totalCompensationKobo =
    guestRefundKobo +
    guestInconvenienceKobo +
    agentCompensationKobo +
    agentInconvenienceKobo;

  return {
    guestRefundKobo,
    guestInconvenienceKobo,
    agentCompensationKobo,
    agentInconvenienceKobo,
    totalCompensationKobo,
    ownerPenalty: policy.ownerPenalty,
    requiresSuperAdminApproval: policy.requiresSuperAdminApproval,
  };
}

/**
 * Formats compensation amount in Naira for display.
 */
export function formatCompensationAmount(kobo: number): string {
  const naira = kobo / 100;
  return `₦${naira.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
