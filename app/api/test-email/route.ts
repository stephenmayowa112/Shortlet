import { NextResponse } from "next/server";
import {
  sendBookingConfirmationEmail,
  sendPaymentReceiptEmail,
  sendBookingStatusUpdateEmail,
  sendPartnerApprovalEmail,
} from "@/lib/adapters/email-service";
import type { BookingRecord } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Test endpoint to verify email service configuration
 * GET /api/test-email?type=confirmation|receipt|status|partner
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "confirmation";
    const testEmail = searchParams.get("email") || "connectshortlet@gmail.com";

    // Check Resend configuration
    const hasResendKey = !!process.env.RESEND_API_KEY;
    const hasFromEmail = !!process.env.RESEND_FROM_EMAIL;

    let result;

    switch (type) {
      case "confirmation": {
        // Test booking confirmation email
        const mockBooking: BookingRecord = {
          bookingRef: "TEST-BOOKING-001",
          listingId: "SC-APT-101",
          listingTitle: "Luxury 3BR Penthouse in Lekki Phase 1",
          category: "apartment",
          partnerUid: "test-partner-001",
          customerName: "Test Customer",
          customerContact: testEmail,
          startIso: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          endIso: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString(),
          units: 2,
          status: "payment_confirmed",
          rentalPrincipalKobo: 170000000,
          serviceChargeKobo: 6000000,
          cautionFeeKobo: 10000000,
          extrasKobo: 0,
          customerTotalKobo: 186000000,
          currency: "NGN",
          paymentVerified: true,
          payoutStatus: "pending",
          cautionDepositStatus: "pending_collection",
          statusHistory: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        result = await sendBookingConfirmationEmail(mockBooking);
        break;
      }

      case "receipt": {
        // Test payment receipt email
        result = await sendPaymentReceiptEmail({
          customerEmail: testEmail,
          customerName: "Test Customer",
          bookingRef: "TEST-BOOKING-001",
          amountKobo: 186000000,
          paymentReference: "PSK-TEST-123456",
          paidAt: new Date().toISOString(),
        });
        break;
      }

      case "status": {
        // Test booking status update email
        result = await sendBookingStatusUpdateEmail({
          customerEmail: testEmail,
          customerName: "Test Customer",
          bookingRef: "TEST-BOOKING-001",
          listingTitle: "Luxury 3BR Penthouse in Lekki Phase 1",
          newStatus: "checked_in",
          statusMessage:
            "You have successfully checked in. Enjoy your stay! If you encounter any issues, please report them within 6 hours of check-in.",
        });
        break;
      }

      case "partner": {
        // Test partner approval email
        result = await sendPartnerApprovalEmail({
          partnerEmail: testEmail,
          partnerName: "Test Partner",
          businessType: "agent",
        });
        break;
      }

      default:
        return NextResponse.json(
          { error: "Invalid email type. Use: confirmation, receipt, status, or partner" },
          { status: 400 }
        );
    }

    return NextResponse.json({
      status: "Email Service Test",
      emailType: type,
      configuration: {
        hasResendKey,
        hasFromEmail,
        fromEmail: process.env.RESEND_FROM_EMAIL || "Shortlet Connect <connectshortlet@gmail.com>",
        mode: hasResendKey && !process.env.RESEND_API_KEY?.includes("replace_with") ? "LIVE" : "SANDBOX",
      },
      result: {
        sent: result.sent,
        provider: result.provider,
        emailId: result.emailId,
        error: result.error,
      },
      testRecipient: testEmail,
      message: result.sent
        ? `Test ${type} email sent successfully to ${testEmail}`
        : `Failed to send ${type} email: ${result.error}`,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Email test failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
