import { logInfo, logWarn } from "@/lib/security/logger";
import type { BookingRecord } from "@/lib/types";
import { formatNairaFromKobo } from "@/lib/domain/pricing";

export interface EmailResult {
  sent: boolean;
  provider: "resend" | "sandbox";
  emailId?: string;
  error?: string;
}

const RESEND_EMAIL_ENDPOINT = "https://api.resend.com/emails";

/**
 * Core email sending function using Resend API
 */
async function sendEmail(params: {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}): Promise<EmailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  
  if (!resendKey || resendKey.includes("replace_with")) {
    if (process.env.NODE_ENV === "production") {
      logWarn("email.unconfigured_in_production");
      return {
        sent: false,
        provider: "sandbox",
        error: "Email service is not configured for production.",
      };
    }
    // Sandbox mode for local development
    logInfo("email.sandbox_mode", { to: params.to, subject: params.subject });
    return { sent: true, provider: "sandbox" };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "Shortlet Connect <connectshortlet@gmail.com>";

  try {
    const res = await fetch(RESEND_EMAIL_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: Array.isArray(params.to) ? params.to : [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      logWarn("email.send_failed", { status: res.status, error: errorData });
      return {
        sent: false,
        provider: "resend",
        error: `Email delivery failed: ${res.status}`,
      };
    }

    const data = await res.json();
    logInfo("email.sent", { to: params.to, subject: params.subject });
    return { sent: true, provider: "resend", emailId: data.id };
  } catch (error) {
    logWarn("email.network_error", { error: error instanceof Error ? error.message : "Unknown" });
    return {
      sent: false,
      provider: "resend",
      error: "Email gateway unreachable.",
    };
  }
}

/**
 * Send booking confirmation email
 */
export async function sendBookingConfirmationEmail(
  booking: BookingRecord
): Promise<EmailResult> {
  const checkInDate = new Date(booking.startIso).toLocaleDateString("en-NG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const checkOutDate = new Date(booking.endIso).toLocaleDateString("en-NG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #111318; color: white; padding: 30px 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9f9f9; padding: 30px 20px; }
        .booking-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
        .detail-label { font-weight: 600; color: #666; }
        .detail-value { color: #111318; }
        .total { font-size: 1.2em; font-weight: bold; color: #9A6B32; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 0.9em; }
        .button { display: inline-block; background: #9A6B32; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Booking Confirmed!</h1>
          <p>Your reservation is confirmed</p>
        </div>
        <div class="content">
          <p>Dear ${booking.customerName},</p>
          <p>Thank you for booking with Shortlet Connect! Your reservation has been confirmed and payment received.</p>
          
          <div class="booking-details">
            <h2 style="color: #111318; margin-top: 0;">Booking Details</h2>
            
            <div class="detail-row">
              <span class="detail-label">Booking Reference:</span>
              <span class="detail-value"><strong>${booking.bookingRef}</strong></span>
            </div>
            
            <div class="detail-row">
              <span class="detail-label">Property:</span>
              <span class="detail-value">${booking.listingTitle}</span>
            </div>
            
            <div class="detail-row">
              <span class="detail-label">Check-in:</span>
              <span class="detail-value">${checkInDate}</span>
            </div>
            
            <div class="detail-row">
              <span class="detail-label">Check-out:</span>
              <span class="detail-value">${checkOutDate}</span>
            </div>
            
            <div class="detail-row">
              <span class="detail-label">Duration:</span>
              <span class="detail-value">${booking.units} ${booking.category === "apartment" ? "nights" : "units"}</span>
            </div>
            
            <div class="detail-row">
              <span class="detail-label">Rental Amount:</span>
              <span class="detail-value">${formatNairaFromKobo(booking.rentalPrincipalKobo)}</span>
            </div>
            
            <div class="detail-row">
              <span class="detail-label">Service Charge:</span>
              <span class="detail-value">${formatNairaFromKobo(booking.serviceChargeKobo)}</span>
            </div>
            
            ${booking.cautionFeeKobo > 0 ? `
            <div class="detail-row">
              <span class="detail-label">Caution Deposit:</span>
              <span class="detail-value">${formatNairaFromKobo(booking.cautionFeeKobo)}</span>
            </div>
            ` : ''}
            
            <div class="detail-row" style="border-bottom: none; padding-top: 20px;">
              <span class="detail-label total">Total Paid:</span>
              <span class="detail-value total">${formatNairaFromKobo(booking.customerTotalKobo)}</span>
            </div>
          </div>
          
          <p><strong>What's Next?</strong></p>
          <ul>
            <li>You'll receive check-in instructions 24 hours before your arrival</li>
            <li>Keep this email for your records</li>
            <li>Contact us on WhatsApp for any questions: ${process.env.NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER || "+234 809 000 1234"}</li>
          </ul>
          
          <center>
            <a href="${process.env.NEXT_PUBLIC_SITE_URL}/bookings/${booking.bookingRef}" class="button">View Booking Details</a>
          </center>
        </div>
        
        <div class="footer">
          <p>Shortlet Connect - Premium Short-term Rentals in Nigeria</p>
          <p>Visit us at <a href="${process.env.NEXT_PUBLIC_SITE_URL}">${process.env.NEXT_PUBLIC_SITE_URL}</a></p>
          <p>Email: connectshortlet@gmail.com</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
Booking Confirmed!

Dear ${booking.customerName},

Your reservation has been confirmed and payment received.

Booking Details:
- Reference: ${booking.bookingRef}
- Property: ${booking.listingTitle}
- Check-in: ${checkInDate}
- Check-out: ${checkOutDate}
- Duration: ${booking.units} ${booking.category === "apartment" ? "nights" : "units"}
- Total Paid: ${formatNairaFromKobo(booking.customerTotalKobo)}

You'll receive check-in instructions 24 hours before your arrival.

Questions? Contact us on WhatsApp: ${process.env.NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER || "+234 809 000 1234"}

Shortlet Connect
${process.env.NEXT_PUBLIC_SITE_URL}
  `;

  return sendEmail({
    to: booking.customerContact,
    subject: `Booking Confirmed - ${booking.listingTitle} (${booking.bookingRef})`,
    html,
    text,
  });
}

/**
 * Send payment receipt email
 */
export async function sendPaymentReceiptEmail(params: {
  customerEmail: string;
  customerName: string;
  bookingRef: string;
  amountKobo: number;
  paymentReference: string;
  paidAt: string;
}): Promise<EmailResult> {
  const paidDate = new Date(params.paidAt).toLocaleDateString("en-NG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #111318; color: white; padding: 30px 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 30px 20px; }
        .receipt-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #9A6B32; }
        .amount { font-size: 2em; color: #9A6B32; font-weight: bold; text-align: center; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 0.9em; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>💳 Payment Receipt</h1>
        </div>
        <div class="content">
          <p>Dear ${params.customerName},</p>
          <p>This is to confirm that we have received your payment.</p>
          
          <div class="receipt-box">
            <h2 style="color: #111318; margin-top: 0;">Payment Details</h2>
            <p><strong>Booking Reference:</strong> ${params.bookingRef}</p>
            <p><strong>Payment Reference:</strong> ${params.paymentReference}</p>
            <p><strong>Payment Date:</strong> ${paidDate}</p>
            
            <div class="amount">${formatNairaFromKobo(params.amountKobo)}</div>
            
            <p style="text-align: center; color: #28a745; font-weight: bold;">✓ PAYMENT SUCCESSFUL</p>
          </div>
          
          <p>Keep this receipt for your records. If you have any questions, please contact us.</p>
        </div>
        
        <div class="footer">
          <p>Shortlet Connect</p>
          <p>Email: connectshortlet@gmail.com</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
Payment Receipt

Dear ${params.customerName},

Your payment has been received successfully.

Payment Details:
- Booking Reference: ${params.bookingRef}
- Payment Reference: ${params.paymentReference}
- Amount Paid: ${formatNairaFromKobo(params.amountKobo)}
- Payment Date: ${paidDate}

PAYMENT SUCCESSFUL ✓

Keep this receipt for your records.

Shortlet Connect
Email: connectshortlet@gmail.com
  `;

  return sendEmail({
    to: params.customerEmail,
    subject: `Payment Receipt - ${params.bookingRef}`,
    html,
    text,
  });
}

/**
 * Send booking status update email
 */
export async function sendBookingStatusUpdateEmail(params: {
  customerEmail: string;
  customerName: string;
  bookingRef: string;
  listingTitle: string;
  newStatus: string;
  statusMessage: string;
}): Promise<EmailResult> {
  const statusColors: Record<string, string> = {
    payment_confirmed: "#28a745",
    checked_in: "#17a2b8",
    checked_out: "#6c757d",
    cancelled: "#dc3545",
  };

  const statusColor = statusColors[params.newStatus] || "#111318";

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: ${statusColor}; color: white; padding: 30px 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 30px 20px; }
        .status-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${statusColor}; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 0.9em; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📢 Booking Update</h1>
        </div>
        <div class="content">
          <p>Dear ${params.customerName},</p>
          <p>Your booking status has been updated.</p>
          
          <div class="status-box">
            <h3 style="color: ${statusColor}; margin-top: 0;">${params.newStatus.replace(/_/g, " ").toUpperCase()}</h3>
            <p><strong>Booking Reference:</strong> ${params.bookingRef}</p>
            <p><strong>Property:</strong> ${params.listingTitle}</p>
            <p>${params.statusMessage}</p>
          </div>
          
          <p>If you have any questions, please don't hesitate to contact us.</p>
        </div>
        
        <div class="footer">
          <p>Shortlet Connect</p>
          <p>Email: connectshortlet@gmail.com | WhatsApp: ${process.env.NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER || "+234 809 000 1234"}</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
Booking Update

Dear ${params.customerName},

Your booking status has been updated.

Status: ${params.newStatus.replace(/_/g, " ").toUpperCase()}
Booking Reference: ${params.bookingRef}
Property: ${params.listingTitle}

${params.statusMessage}

Questions? Contact us:
Email: connectshortlet@gmail.com
WhatsApp: ${process.env.NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER || "+234 809 000 1234"}

Shortlet Connect
  `;

  return sendEmail({
    to: params.customerEmail,
    subject: `Booking Update - ${params.bookingRef}`,
    html,
    text,
  });
}

/**
 * Send partner verification approval email
 */
export async function sendPartnerApprovalEmail(params: {
  partnerEmail: string;
  partnerName: string;
  businessType: string;
}): Promise<EmailResult> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #28a745; color: white; padding: 30px 20px; text-align: center; }
        .content { background: #f9f9f9; padding: 30px 20px; }
        .success-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border: 2px solid #28a745; }
        .button { display: inline-block; background: #9A6B32; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 0.9em; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Welcome to Shortlet Connect!</h1>
          <p>Your partner account has been approved</p>
        </div>
        <div class="content">
          <p>Dear ${params.partnerName},</p>
          
          <div class="success-box">
            <h2 style="color: #28a745; margin-top: 0;">✓ Account Approved</h2>
            <p>Congratulations! Your ${params.businessType} account has been approved and verified.</p>
            <p>You can now:</p>
            <ul>
              <li>List your properties on our platform</li>
              <li>Manage bookings and availability</li>
              <li>Track earnings and payouts</li>
              <li>Access partner dashboard tools</li>
            </ul>
          </div>
          
          <center>
            <a href="${process.env.NEXT_PUBLIC_SITE_URL}/partner/dashboard" class="button">Access Partner Dashboard</a>
          </center>
          
          <p>Need help getting started? Contact our partner support team.</p>
        </div>
        
        <div class="footer">
          <p>Shortlet Connect Partner Program</p>
          <p>Email: connectshortlet@gmail.com</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
Welcome to Shortlet Connect!

Dear ${params.partnerName},

Your ${params.businessType} account has been approved!

You can now:
- List your properties on our platform
- Manage bookings and availability
- Track earnings and payouts
- Access partner dashboard tools

Access your dashboard: ${process.env.NEXT_PUBLIC_SITE_URL}/partner/dashboard

Shortlet Connect Partner Program
Email: connectshortlet@gmail.com
  `;

  return sendEmail({
    to: params.partnerEmail,
    subject: "Partner Account Approved - Welcome to Shortlet Connect!",
    html,
    text,
  });
}
