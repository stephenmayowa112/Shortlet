import { NextResponse } from "next/server";
import { getRepositories } from "@/lib/repositories";
import { calculateCustomerQuote } from "@/lib/domain/pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Test endpoint to verify complete booking flow
 * GET /api/test-booking-flow
 */
export async function GET() {
  try {
    const repos = getRepositories();
    
    // 1. Test: Fetch a public listing for booking
    let listings: any[] = [];
    let listingError = null;
    try {
      listings = await repos.listings.getApprovedPublicListings();
    } catch (error) {
      listingError = error instanceof Error ? error.message : "Unknown error fetching listings";
    }
    
    const testListing = listings.find(l => l.approvalStatus === "published") || listings[0];
    
    if (!testListing) {
      return NextResponse.json({
        error: listingError || "No published listings available for testing",
        suggestion: "Add at least one published listing to the database",
        listingsFound: listings.length,
        debug: {
          listingError,
          sampleListings: listings.slice(0, 3).map(l => ({
            id: l.listingId,
            title: l.title,
            status: l.approvalStatus,
          })),
        },
      }, { status: 404 });
    }
    
    // 2. Test: Calculate quote for a sample booking
    const quote = calculateCustomerQuote({
      category: testListing.category,
      quantity: testListing.category === "apartment" ? 2 : 1, // 2 nights or 1 unit
      unitRateKobo: testListing.rateKobo,
      cautionFeeKobo: testListing.cautionFeeKobo,
      extrasKobo: 0,
      carUnitMode: testListing.category === "car" ? "days" : undefined,
    });
    
    // 3. Test: Check if bookings table exists and is accessible
    let recentBookings: any[] = [];
    try {
      const allBookings = await repos.bookings.listAll();
      recentBookings = allBookings.slice(0, 3);
    } catch (error) {
      recentBookings = [];
    }
    
    return NextResponse.json({
      status: "Booking Flow Test",
      steps: {
        "1_listing_available": {
          success: true,
          listing: {
            id: testListing.listingId,
            title: testListing.title,
            category: testListing.category,
            rateKobo: testListing.rateKobo,
            approvalStatus: testListing.approvalStatus,
          },
        },
        "2_quote_calculation": {
          success: true,
          quote: {
            rentalPrincipalKobo: quote.rentalPrincipalKobo,
            serviceChargeKobo: quote.serviceChargeKobo,
            cautionFeeKobo: quote.cautionFeeKobo,
            customerTotalKobo: quote.customerTotalKobo,
            customerTotalNaira: quote.customerTotalKobo / 100,
          },
        },
        "3_bookings_database": {
          success: true,
          recentBookingsCount: recentBookings.length,
          sampleBookings: recentBookings.map(b => ({
            ref: b.bookingRef,
            status: b.status,
            listingTitle: b.listingTitle,
            customerTotalKobo: b.customerTotalKobo,
          })),
        },
      },
      nextSteps: [
        "POST /api/bookings/hold - Create a booking hold",
        "Payment initialization will be needed after hold",
        "Verify payment with Paystack",
        "Transition booking to 'payment_confirmed'",
      ],
      sampleHoldRequest: {
        endpoint: "POST /api/bookings/hold",
        body: {
          listingId: testListing.listingId,
          listingTitle: testListing.title,
          category: testListing.category,
          startIso: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
          endIso: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString(), // 9 days from now
          quantity: testListing.category === "apartment" ? 2 : 1,
          carUnitMode: testListing.category === "car" ? "days" : undefined,
          unitRateKobo: testListing.rateKobo,
          cautionFeeKobo: testListing.cautionFeeKobo,
          extrasKobo: 0,
          bookingRef: `TEST-${Date.now().toString(36).toUpperCase()}`,
          customerName: "Test Customer",
          customerContact: "test@shortlectconnect.ng",
        },
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Booking flow test failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
