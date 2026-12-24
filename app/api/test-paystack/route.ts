import { NextResponse } from "next/server";
import { getActivePaymentProvider } from "@/lib/adapters/payment-provider";
import { getPaystackMode } from "@/lib/config/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Test endpoint to verify Paystack configuration
 * GET /api/test-paystack
 */
export async function GET() {
  try {
    const mode = getPaystackMode();
    const provider = getActivePaymentProvider();
    
    // Check environment variables
    const hasSecretKey = !!process.env.PAYSTACK_SECRET_KEY;
    const hasPublicKey = !!process.env.PAYSTACK_PUBLIC_KEY;
    
    // Test transaction initialization
    let initTest: any = null;
    try {
      initTest = await provider.initializeTransaction({
        bookingRef: "TEST-001",
        customerEmail: "test@shortlectconnect.ng",
        amountKobo: 100000, // ₦1,000
        currency: "NGN",
      });
    } catch (error) {
      initTest = {
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }

    return NextResponse.json({
      status: "Paystack Configuration Test",
      mode,
      environment: {
        hasSecretKey,
        hasPublicKey,
        secretKeyType: hasSecretKey 
          ? process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_live_") 
            ? "LIVE" 
            : process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_")
            ? "TEST"
            : "SANDBOX"
          : "NONE",
      },
      initializationTest: initTest,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Paystack test failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
