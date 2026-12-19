import { transitionBookingStatus } from "@/lib/domain/booking-lifecycle";
import { validatePartnerBankDetails } from "@/lib/domain/banks";
import type {
  BookingPayoutStatus,
  BookingRecord,
  LedgerEntry,
  ListingCategory,
  PartnerProfile,
  SupportIssue,
} from "@/lib/types";

export const ISSUE_REPORTING_WINDOW_HOURS = 6;
export const ISSUE_REPORTING_WINDOW_MS = ISSUE_REPORTING_WINDOW_HOURS * 60 * 60 * 1000;
const LAGOS_OFFSET_MS = 60 * 60 * 1000; // Africa/Lagos (WAT, UTC+1, no DST)

/**
 * Computes the automatic check-in timestamp at 2:00 PM WAT (14:00+01:00 = 13:00Z)
 * on the check-in Lagos calendar date for apartments, or max(startIso, 2:00 PM WAT) for timed cars/boats.
 */
export function computeScheduledCheckInIso(
  startIso: string,
  category: ListingCategory = "apartment"
): string {
  const startMs = Date.parse(startIso);
  if (!Number.isFinite(startMs)) {
    throw new Error(`Invalid booking startIso timestamp: ${startIso}`);
  }
  const lagosDate = new Date(startMs + LAGOS_OFFSET_MS).toISOString().slice(0, 10);
  const twoPmWatMs = Date.parse(`${lagosDate}T14:00:00+01:00`);
  if (category === "apartment") {
    return new Date(twoPmWatMs).toISOString();
  }
  return new Date(Math.max(startMs, twoPmWatMs)).toISOString();
}

export function computeIssueWindowClosesIso(checkInIso: string): string {
  const checkInMs = Date.parse(checkInIso);
  if (!Number.isFinite(checkInMs)) {
    throw new Error(`Invalid checkInIso timestamp: ${checkInIso}`);
  }
  return new Date(checkInMs + ISSUE_REPORTING_WINDOW_MS).toISOString();
}

export function hasOpenSupportIssue(
  bookingRef: string,
  supportIssues: SupportIssue[]
): boolean {
  return supportIssues.some(
    (issue) => issue.bookingRef === bookingRef && issue.status !== "closed"
  );
}

export function isInsideIssueReportingWindow(
  booking: Pick<BookingRecord, "status" | "checkedInAtIso" | "issueWindowClosesAtIso">,
  nowIso = new Date().toISOString()
): boolean {
  if (!booking.checkedInAtIso || !booking.issueWindowClosesAtIso) return false;
  if (
    booking.status !== "checked_in" &&
    booking.status !== "checked_out" &&
    booking.status !== "completed"
  ) {
    return false;
  }
  const nowMs = Date.parse(nowIso);
  const openMs = Date.parse(booking.checkedInAtIso);
  const closeMs = Date.parse(booking.issueWindowClosesAtIso);
  return Number.isFinite(nowMs) && nowMs >= openMs && nowMs < closeMs;
}

export function resolveBookingPayoutState(params: {
  booking: BookingRecord;
  supportIssues: SupportIssue[];
  releasedBookingRefs?: Set<string>;
  nowIso?: string;
}): BookingPayoutStatus {
  const { booking, supportIssues, releasedBookingRefs, nowIso = new Date().toISOString() } = params;

  if (
    booking.payoutStatus === "released" ||
    Boolean(booking.payoutTransferRef) ||
    releasedBookingRefs?.has(booking.bookingRef)
  ) {
    return "released";
  }

  if (booking.status === "refunded_disputed" || hasOpenSupportIssue(booking.bookingRef, supportIssues)) {
    return "held_dispute";
  }

  if (!booking.paymentVerified || booking.status === "cancelled") {
    return "pending";
  }

  const hasCheckedIn =
    booking.status === "checked_in" ||
    booking.status === "checked_out" ||
    booking.status === "completed";

  if (!hasCheckedIn) {
    return "pending";
  }

  const checkInIso =
    booking.checkedInAtIso ?? computeScheduledCheckInIso(booking.startIso, booking.category);
  const closeIso = booking.issueWindowClosesAtIso ?? computeIssueWindowClosesIso(checkInIso);

  if (Date.parse(nowIso) >= Date.parse(closeIso)) {
    return "ready_for_payout";
  }

  return "pending";
}

export interface EscrowEvaluationResult {
  bookings: BookingRecord[];
  autoCheckedInRefs: string[];
  updatedRefs: string[];
}

/**
 * Pure deterministic evaluator that:
 * 1) Automatically transitions verified `confirmed` bookings to `checked_in` at 2:00 PM WAT (and opens the 6h issue window),
 * 2) Syncs `payoutStatus` across Pending -> Held (Dispute) -> Ready for Payout -> Released based on check-in, 6h clean window, and SupportIssues.
 */
export function evaluateEscrowAndCheckIns(params: {
  bookings: BookingRecord[];
  ledgerEntries?: Array<Pick<LedgerEntry, "bookingRef" | "settlementStatus"> & { category: string }>;
  supportIssues: SupportIssue[];
  nowIso?: string;
}): EscrowEvaluationResult {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const releasedBookingRefs = new Set<string>(
    (params.ledgerEntries ?? [])
      .filter(
        (e) =>
          e.category === "partner_rental_payout" ||
          (e.category === "rental_principal" && e.settlementStatus === "paid")
      )
      .map((e) => e.bookingRef)
  );

  const autoCheckedInRefs: string[] = [];
  const updatedRefs: string[] = [];

  const nextBookings = params.bookings.map((booking) => {
    let working = booking;
    let mutated = false;

    const scheduledCheckInIso = computeScheduledCheckInIso(
      working.startIso,
      working.category
    );
    const scheduledCheckInMs = Date.parse(scheduledCheckInIso);

    if (
      working.status === "confirmed" &&
      working.paymentVerified &&
      Number.isFinite(scheduledCheckInMs) &&
      nowMs >= scheduledCheckInMs
    ) {
      const transitioned = transitionBookingStatus({
        booking: working,
        to: "checked_in",
        actorUid: "system_auto_checkin",
        actorRole: "system",
        reason:
          "Automatic 2:00 PM WAT check-in triggered; 6-hour guest issue-reporting window opened.",
        nowIso,
      });
      const checkInAt = nowIso;
      const windowCloses = computeIssueWindowClosesIso(checkInAt);
      working = {
        ...transitioned,
        checkedInAtIso: checkInAt,
        autoCheckedIn: true,
        issueWindowClosesAtIso: windowCloses,
      };
      autoCheckedInRefs.push(working.bookingRef);
      mutated = true;
    } else if (
      (working.status === "checked_in" ||
        working.status === "checked_out" ||
        working.status === "completed") &&
      (!working.checkedInAtIso || !working.issueWindowClosesAtIso)
    ) {
      const fallbackCheckInIso =
        working.checkedInAtIso ?? scheduledCheckInIso;
      const fallbackClosesIso =
        working.issueWindowClosesAtIso ?? computeIssueWindowClosesIso(fallbackCheckInIso);
      working = {
        ...working,
        checkedInAtIso: fallbackCheckInIso,
        issueWindowClosesAtIso: fallbackClosesIso,
      };
      mutated = true;
    }

    if (working.paymentVerified) {
      const nextPayoutStatus = resolveBookingPayoutState({
        booking: working,
        supportIssues: params.supportIssues,
        releasedBookingRefs,
        nowIso,
      });
      if (working.payoutStatus !== nextPayoutStatus) {
        working = {
          ...working,
          payoutStatus: nextPayoutStatus,
          updatedAt: mutated ? working.updatedAt : nowIso,
        };
        mutated = true;
      }
    }

    if (mutated) {
      updatedRefs.push(working.bookingRef);
    }
    return working;
  });

  return {
    bookings: nextBookings,
    autoCheckedInRefs,
    updatedRefs,
  };
}

export function canReleasePartnerPayout(params: {
  booking: BookingRecord;
  partnerProfile?: PartnerProfile | null;
  supportIssues: SupportIssue[];
  nowIso?: string;
}): { eligible: boolean; reason: string; payoutStatus: BookingPayoutStatus } {
  const { booking, partnerProfile, supportIssues, nowIso = new Date().toISOString() } = params;
  const payoutStatus = resolveBookingPayoutState({
    booking,
    supportIssues,
    nowIso,
  });

  if (!booking.paymentVerified) {
    return {
      eligible: false,
      payoutStatus,
      reason: "Payment has not been verified server-side via Paystack.",
    };
  }
  if (booking.status === "cancelled" || booking.status === "refunded_disputed") {
    return {
      eligible: false,
      payoutStatus,
      reason: `Booking is ${booking.status.replace(/_/g, " ")} and cannot be released to partner.`,
    };
  }
  if (payoutStatus === "released") {
    return {
      eligible: false,
      payoutStatus,
      reason: `Rental principal already released (${booking.payoutTransferRef ?? "paid"}).`,
    };
  }
  if (hasOpenSupportIssue(booking.bookingRef, supportIssues)) {
    return {
      eligible: false,
      payoutStatus: "held_dispute",
      reason:
        "Payout is frozen in Escrow because there is an open or escalated support issue on this booking.",
    };
  }
  if (
    booking.status !== "checked_in" &&
    booking.status !== "checked_out" &&
    booking.status !== "completed"
  ) {
    return {
      eligible: false,
      payoutStatus: "pending",
      reason:
        "Funds remain Pending until automatic 2:00 PM WAT check-in and the 6-hour issue-reporting window completes.",
    };
  }

  const checkInIso =
    booking.checkedInAtIso ?? computeScheduledCheckInIso(booking.startIso, booking.category);
  const closeIso = booking.issueWindowClosesAtIso ?? computeIssueWindowClosesIso(checkInIso);
  if (Date.parse(nowIso) < Date.parse(closeIso)) {
    return {
      eligible: false,
      payoutStatus: "pending",
      reason: `6-hour post-check-in issue-reporting window is still open until ${closeIso}. Payout stays Pending.`,
    };
  }

  if (!partnerProfile) {
    return {
      eligible: false,
      payoutStatus,
      reason: "Partner profile not found for this listing.",
    };
  }
  if (partnerProfile.verificationStatus !== "approved") {
    return {
      eligible: false,
      payoutStatus,
      reason: `Partner KYC status is ${partnerProfile.verificationStatus.replace(/_/g, " ")} — must be approved before payout release.`,
    };
  }

  const bankCheck = validatePartnerBankDetails(partnerProfile.bankDetails);
  if (!bankCheck.ok) {
    return {
      eligible: false,
      payoutStatus,
      reason: `Valid compulsory partner bank details required before payout: ${bankCheck.error}`,
    };
  }

  return {
    eligible: true,
    payoutStatus: "ready_for_payout",
    reason: "2:00 PM check-in and 6-hour clean window completed with verified partner bank details.",
  };
}

export interface PartnerWalletItem {
  bookingRef: string;
  listingId: string;
  listingTitle: string;
  amountKobo: number;
  bookingStatus: BookingRecord["status"];
  payoutStatus: BookingPayoutStatus;
  scheduledCheckInIso: string;
  issueWindowClosesAtIso?: string;
  transferRef?: string;
  hasOpenIssue: boolean;
}

export interface PartnerWalletSummary {
  partnerUid: string;
  pendingKobo: number;
  heldDisputeKobo: number;
  availableForPayoutKobo: number;
  paidOutKobo: number;
  bankConfigured: boolean;
  items: PartnerWalletItem[];
}

export function summarizePartnerWallet(params: {
  partnerUid: string;
  partnerProfile?: PartnerProfile | null;
  bookings: BookingRecord[];
  ledgerEntries: Array<Pick<LedgerEntry, "bookingRef" | "settlementStatus"> & { category: string }>;
  supportIssues: SupportIssue[];
  nowIso?: string;
}): PartnerWalletSummary {
  const {
    partnerUid,
    partnerProfile,
    bookings,
    ledgerEntries,
    supportIssues,
    nowIso = new Date().toISOString(),
  } = params;

  const releasedBookingRefs = new Set(
    ledgerEntries
      .filter(
        (e) =>
          e.category === "partner_rental_payout" ||
          (e.category === "rental_principal" && e.settlementStatus === "paid")
      )
      .map((e) => e.bookingRef)
  );

  let pendingKobo = 0;
  let heldDisputeKobo = 0;
  let availableForPayoutKobo = 0;
  let paidOutKobo = 0;
  const items: PartnerWalletItem[] = [];

  for (const b of bookings) {
    if (b.partnerUid !== partnerUid || !b.paymentVerified || b.status === "cancelled") {
      continue;
    }
    const payoutStatus = resolveBookingPayoutState({
      booking: b,
      supportIssues,
      releasedBookingRefs,
      nowIso,
    });
    const openIssue = hasOpenSupportIssue(b.bookingRef, supportIssues);

    if (payoutStatus === "released") {
      paidOutKobo += b.rentalPrincipalKobo;
    } else if (payoutStatus === "held_dispute") {
      heldDisputeKobo += b.rentalPrincipalKobo;
    } else if (payoutStatus === "ready_for_payout") {
      availableForPayoutKobo += b.rentalPrincipalKobo;
    } else {
      pendingKobo += b.rentalPrincipalKobo;
    }

    items.push({
      bookingRef: b.bookingRef,
      listingId: b.listingId,
      listingTitle: b.listingTitle,
      amountKobo: b.rentalPrincipalKobo,
      bookingStatus: b.status,
      payoutStatus,
      scheduledCheckInIso: computeScheduledCheckInIso(b.startIso, b.category),
      issueWindowClosesAtIso:
        b.issueWindowClosesAtIso ??
        (b.checkedInAtIso ? computeIssueWindowClosesIso(b.checkedInAtIso) : undefined),
      transferRef: b.payoutTransferRef,
      hasOpenIssue: openIssue,
    });
  }

  return {
    partnerUid,
    pendingKobo,
    heldDisputeKobo,
    availableForPayoutKobo,
    paidOutKobo,
    bankConfigured: partnerProfile
      ? validatePartnerBankDetails(partnerProfile.bankDetails).ok
      : false,
    items,
  };
}
