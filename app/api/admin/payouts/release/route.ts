import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getActivePaymentProvider } from "@/lib/adapters/payment-provider";
import { canReleasePartnerPayout } from "@/lib/domain/escrow-wallet";
import { postPartnerControlledPayout } from "@/lib/domain/ledger";
import { getRepositories } from "@/lib/repositories";
import { requireSuperAdminWithMfa, verifyMutationOrigin } from "@/lib/security/session";

const ReleasePayoutSchema = z.object({
  bookingRef: z.string().min(4).max(60),
  reason: z.string().min(5).max(500),
  nowIso: z.string().datetime().optional(),
});

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req.headers)) {
    return NextResponse.json({ error: "Cross-origin mutation rejected." }, { status: 403 });
  }

  const superAdmin = await requireSuperAdminWithMfa(req.headers);
  if (!superAdmin.ok) {
    return NextResponse.json(
      { error: superAdmin.error, code: superAdmin.code },
      { status: superAdmin.status }
    );
  }

  const parsed = ReleasePayoutSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payout release payload." },
      { status: 400 }
    );
  }

  const nowIso =
    process.env.NODE_ENV !== "production" && parsed.data.nowIso
      ? parsed.data.nowIso
      : new Date().toISOString();

  const repos = getRepositories();
  const booking = await repos.bookings.getBooking(parsed.data.bookingRef);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const partnerProfile = booking.partnerUid
    ? await repos.partners.getPartner(booking.partnerUid)
    : null;
  const supportIssues = await repos.supportIssues.listByBookingRef(booking.bookingRef);

  const eligibility = canReleasePartnerPayout({
    booking,
    partnerProfile,
    supportIssues,
    nowIso,
  });

  if (!eligibility.eligible || !partnerProfile) {
    return NextResponse.json(
      {
        error: eligibility.reason,
        payoutStatus: eligibility.payoutStatus,
      },
      { status: 409 }
    );
  }

  const provider = getActivePaymentProvider();
  let recipientCode = partnerProfile.paystackRecipientCode;

  if (!recipientCode) {
    const recipient = await provider.createTransferRecipient({
      accountName: partnerProfile.bankDetails.accountName,
      accountNumber: partnerProfile.bankDetails.accountNumber,
      bankCode: partnerProfile.bankDetails.bankCode,
      currency: "NGN",
    });
    recipientCode = recipient.recipientCode;
    await repos.partners.savePartner({
      ...partnerProfile,
      paystackRecipientCode: recipientCode,
      updatedAt: nowIso,
    });
  }

  const transferRef = `SC-PAYOUT-${booking.bookingRef}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const transfer = await provider.initiateTransfer({
    amountKobo: booking.rentalPrincipalKobo,
    recipientCode,
    reference: transferRef,
    reason: parsed.data.reason.trim(),
  });

  const ledgerEntry = await postPartnerControlledPayout(repos.ledger, {
    bookingRef: booking.bookingRef,
    partnerUid: partnerProfile.ownerUid,
    amountKobo: booking.rentalPrincipalKobo,
    approverUid: superAdmin.session.uid,
    transferRef: transfer.reference,
    reason: `${parsed.data.reason.trim()} -> ${partnerProfile.bankDetails.bankName} (${partnerProfile.bankDetails.accountNumber})`,
    nowIso,
  });

  const updatedBooking = {
    ...booking,
    payoutStatus: "released" as const,
    payoutReleasedAtIso: nowIso,
    payoutTransferRef: transfer.reference,
    payoutApproverUid: superAdmin.session.uid,
    updatedAt: nowIso,
  };
  await repos.bookings.saveBooking(updatedBooking);

  await repos.audit.append({
    actorUid: superAdmin.session.uid,
    actorRole: "super_admin",
    action: "PARTNER_PAYOUT_RELEASED",
    targetType: "booking",
    targetId: booking.bookingRef,
    reason: parsed.data.reason.trim(),
    beforeSummary: `payoutStatus=${booking.payoutStatus ?? "pending"}`,
    afterSummary: `payoutStatus=released, transferRef=${transfer.reference}, amountKobo=${booking.rentalPrincipalKobo}`,
    createdAt: nowIso,
  });

  return NextResponse.json({
    released: true,
    booking: updatedBooking,
    transfer,
    ledgerEntry,
  });
}
