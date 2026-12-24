import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Test endpoint to create a full booking
 * POST /api/test-create-booking
 */
export async function POST() {
  try {
    // Step 1: Create a booking hold
    const holdResponse = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/bookings/hold`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: "SC-APT-101",
        listingTitle: "Luxury 3BR Penthouse in Lekki Phase 1",
        category: "apartment",
        startIso: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        endIso: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString(),
        quantity: 2,
        unitRateKobo: 85000000,
        cautionFeeKobo: 10000000,
        extrasKobo: 0,
        bookingRef: `TEST-BK-${Date.now().toString(36).toUpperCase()}`,
        customerName: "Test Customer",
        customerContact: "connectshortlet@gmail.com",
      }),
    });

    const holdData = await holdResponse.json();

    if (!holdResponse.ok) {
      return NextResponse.json({
        step: "hold_creation",
        success: false,
        error: holdData.error || "Failed to create booking hold",
        details: holdData,
      }, { status: holdResponse.status });
    }

    return NextResponse.json({
      success: true,
      steps: {
        "1_hold_created": {
          success: true,
          holdAcquired: holdData.holdAcquired,
          slotCount: holdData.slotCount,
          holdExpiresAt: holdData.holdExpiresAtIso,
          quote: holdData.quote,
        },
      },
      nextSteps: [
        "Initialize Paystack payment for this booking",
        "Redirect customer to Paystack payment page",
        "Verify payment callback",
        "Update booking status to 'payment_confirmed'",
      ],
      bookingDetails: holdData,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Booking creation test failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
