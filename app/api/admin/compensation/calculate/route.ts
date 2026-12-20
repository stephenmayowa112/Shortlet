import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";
import { calculateCompensation } from "@/lib/domain/compensation";
import type { CompensationReason } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CalculateCompensationRequest {
  bookingRef: string;
  reason: CompensationReason;
  agentCommissionKobo?: number;
}

/**
 * POST /api/admin/compensation/calculate
 * Calculates compensation amounts based on booking details and reason.
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as CalculateCompensationRequest;
    const { bookingRef, reason, agentCommissionKobo } = body;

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

    return NextResponse.json({
      success: true,
      bookingRef,
      reason,
      calculation,
      booking: {
        rentalPrincipalKobo: booking.rentalPrincipalKobo,
        serviceChargeKobo: booking.serviceChargeKobo,
        cautionFeeKobo: booking.cautionFeeKobo,
        customerTotalKobo: booking.customerTotalKobo,
      },
    });
  } catch (error) {
    console.error("Error calculating compensation:", error);
    return NextResponse.json(
      { error: "Internal server error while calculating compensation" },
      { status: 500 }
    );
  }
}
