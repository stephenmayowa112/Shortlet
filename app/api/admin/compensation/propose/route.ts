import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";
import { calculateCompensation } from "@/lib/domain/compensation";
import type { CompensationReason, CompensationRecord } from "@/lib/types";
import crypto from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ProposeCompensationRequest {
  bookingRef: string;
  reason: CompensationReason;
  guestUid?: string;
  agentUid?: string;
  ownerUid?: string;
  agentCommissionKobo?: number;
  overrideAmounts?: {
    guestRefundKobo?: number;
    agentCompensationKobo?: number;
  };
}

/**
 * POST /api/admin/compensation/propose
 * Proposes a compensation record for a booking incident.
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as ProposeCompensationRequest;
    const {
      bookingRef,
      reason,
      guestUid,
      agentUid,
      ownerUid,
      agentCommissionKobo,
      overrideAmounts,
    } = body;

    if (!bookingRef || !reason) {
      return NextResponse.json(
        { error: "Missing required fields: bookingRef, reason" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const booking = await repos.bookings.getBooking(bookingRef);
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const calculation = calculateCompensation({
      reason,
      rentalPrincipalKobo: booking.rentalPrincipalKobo,
      serviceChargeKobo: booking.serviceChargeKobo,
      cautionFeeKobo: booking.cautionFeeKobo,
      agentCommissionKobo,
    });

    if (!calculation) {
      return NextResponse.json(
        { error: "Invalid compensation reason or unable to calculate" },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const compensationId = `COMP-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

    // Allow admin to override calculated amounts
    const guestRefundKobo =
      overrideAmounts?.guestRefundKobo ?? calculation.guestRefundKobo;
    const agentCompensationKobo =
      overrideAmounts?.agentCompensationKobo ?? calculation.agentCompensationKobo;
    const guestInconvenienceKobo = calculation.guestInconvenienceKobo;
    const agentInconvenienceKobo = calculation.agentInconvenienceKobo;

    // Validate amounts are non-negative
    if (guestRefundKobo < 0 || agentCompensationKobo < 0) {
      return NextResponse.json(
        { error: "Compensation amounts cannot be negative" },
        { status: 400 }
      );
    }

    const totalCompensationKobo =
      guestRefundKobo +
      agentCompensationKobo +
      guestInconvenienceKobo +
      agentInconvenienceKobo;

    // Validate total compensation is positive
    if (totalCompensationKobo <= 0) {
      return NextResponse.json(
        { error: "Total compensation must be greater than zero" },
        { status: 400 }
      );
    }

    const guestTotalKobo = guestRefundKobo + guestInconvenienceKobo;
    const agentTotalKobo = agentCompensationKobo + agentInconvenienceKobo;
    const affectedParty =
      guestTotalKobo > 0 && agentTotalKobo > 0
        ? "both"
        : guestTotalKobo > 0
          ? "guest"
          : "agent";

    const compensation: CompensationRecord = {
      compensationId,
      bookingRef,
      reason,
      affectedParty,
      guestUid: guestUid || booking.customerUid,
      agentUid,
      ownerUid: ownerUid || booking.partnerUid,
      guestRefundKobo,
      guestInconvenienceKobo,
      agentCompensationKobo,
      agentInconvenienceKobo,
      totalCompensationKobo,
      currency: "NGN",
      status: "proposed",
      proposedBy: authResult.session.uid,
      proposedAt: nowIso,
      createdAt: nowIso,
    };

    await repos.compensations.saveCompensation(compensation);

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "compensation_proposed",
      targetType: "compensation",
      targetId: compensationId,
      reason: `Proposed ${reason} compensation for booking ${bookingRef}`,
      afterSummary: JSON.stringify({
        totalCompensationKobo,
        guestRefundKobo,
        agentCompensationKobo,
      }),
    });

    return NextResponse.json({
      success: true,
      compensation,
      calculation,
    });
  } catch (error) {
    console.error("Error proposing compensation:", error);
    return NextResponse.json(
      { error: "Internal server error while proposing compensation" },
      { status: 500 }
    );
  }
}
