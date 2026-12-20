/**
 * Email Notification Templates for Shortlet Connect Protection Systems
 * Using Resend API for transactional emails
 */

import type { 
  ViolationType, 
  ConsequenceType, 
  CompensationReason,
  DisputeType,
  DisputeResolution 
} from "@/lib/types";

const APP_URL = process.env.APP_URL || "https://shortletconnect.ng";
const BRAND_COLOR = "#9A6B32";

/**
 * Common email wrapper/layout
 */
function emailWrapper(content: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Shortlet Connect</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #F8F7F4;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #F8F7F4; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); overflow: hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color: #111318; padding: 30px 40px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 700;">Shortlet Connect</h1>
              <p style="margin: 8px 0 0 0; color: #D4A259; font-size: 12px; font-weight: 600;">Verified Apartments, Cars & Boats in Lagos</p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px;">
              ${content}
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #F8F7F4; padding: 30px 40px; border-top: 1px solid #E7E5E4;">
              <p style="margin: 0 0 12px 0; font-size: 12px; color: #78716C; text-align: center;">
                © ${new Date().getFullYear()} Shortlet Connect Nigeria. All rights reserved.
              </p>
              <p style="margin: 0; font-size: 11px; color: #A8A29E; text-align: center;">
                ${APP_URL} · Support: <a href="https://wa.me/2348090001234" style="color: ${BRAND_COLOR};">WhatsApp</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * VIOLATION NOTIFICATIONS
 */

export function violationWarningEmail(params: {
  partnerName: string;
  violationType: ViolationType;
  description: string;
  bookingRef?: string;
  consequence: ConsequenceType;
}): { subject: string; html: string } {
  const { partnerName, violationType, description, bookingRef, consequence } = params;

  const violationLabels: Record<ViolationType, string> = {
    double_booking_breach: "Double Booking Breach",
    fake_listing: "Fake Listing",
    misrepresentation: "Property Misrepresentation",
    no_show: "No-Show",
    property_damage_dispute: "Property Damage Dispute",
    unauthorized_cancellation: "Unauthorized Cancellation",
    payment_fraud: "Payment Fraud",
    harassment: "Harassment",
  };

  const consequenceLabels: Record<ConsequenceType, string> = {
    warning: "Official Warning",
    listing_removal: "Listing Removal",
    "14_day_suspension": "14-Day Suspension",
    "30_day_suspension": "30-Day Suspension",
    "90_day_suspension": "90-Day Suspension",
    permanent_ban: "Permanent Ban",
    police_referral: "Police Referral",
    legal_action: "Legal Action",
  };

  const content = `
    <div style="border-left: 4px solid #EF4444; padding-left: 20px; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; font-size: 20px; color: #DC2626; font-weight: 700;">Violation Notice</h2>
      <p style="margin: 0; font-size: 14px; color: #991B1B;">${consequenceLabels[consequence]}</p>
    </div>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #111318; line-height: 1.6;">
      Dear <strong>${partnerName}</strong>,
    </p>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #111318; line-height: 1.6;">
      We are writing to inform you of a violation on your Shortlet Connect partner account:
    </p>

    <table width="100%" cellpadding="12" style="background-color: #FEF2F2; border: 1px solid #FCA5A5; border-radius: 8px; margin-bottom: 24px;">
      <tr>
        <td style="font-size: 13px; color: #7C2D12;">
          <strong>Violation Type:</strong><br/>
          <span style="font-size: 14px; color: #111318;">${violationLabels[violationType]}</span>
        </td>
      </tr>
      ${bookingRef ? `
      <tr>
        <td style="font-size: 13px; color: #7C2D12; padding-top: 8px;">
          <strong>Booking Reference:</strong><br/>
          <span style="font-size: 14px; color: #111318; font-family: monospace;">${bookingRef}</span>
        </td>
      </tr>
      ` : ''}
      <tr>
        <td style="font-size: 13px; color: #7C2D12; padding-top: 8px;">
          <strong>Description:</strong><br/>
          <span style="font-size: 14px; color: #111318;">${description}</span>
        </td>
      </tr>
      <tr>
        <td style="font-size: 13px; color: #7C2D12; padding-top: 8px;">
          <strong>Consequence:</strong><br/>
          <span style="font-size: 15px; color: #DC2626; font-weight: 700;">${consequenceLabels[consequence]}</span>
        </td>
      </tr>
    </table>

    ${consequence === "warning" ? `
    <p style="margin: 0 0 20px 0; font-size: 14px; color: #111318; line-height: 1.6;">
      This is an <strong>official warning</strong>. Any further violations may result in account suspension or permanent ban.
    </p>
    ` : consequence.includes("suspension") ? `
    <p style="margin: 0 0 20px 0; font-size: 14px; color: #111318; line-height: 1.6;">
      Your account has been <strong>temporarily suspended</strong>. You will not be able to create new listings or receive bookings during this period.
    </p>
    ` : consequence === "permanent_ban" ? `
    <p style="margin: 0 0 20px 0; font-size: 14px; color: #DC2626; line-height: 1.6; font-weight: 600;">
      Your account has been permanently banned. You will no longer be able to operate on Shortlet Connect.
    </p>
    ` : ''}

    <div style="background-color: #FFFBEB; border: 1px solid #FCD34D; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0 0 12px 0; font-size: 13px; color: #92400E; font-weight: 600;">
        Right to Appeal
      </p>
      <p style="margin: 0; font-size: 13px; color: #78350F; line-height: 1.5;">
        If you believe this violation was issued in error, you have the right to appeal within <strong>7 days</strong>. Log in to your partner portal and submit an appeal with supporting evidence.
      </p>
    </div>

    <p style="margin: 0 0 20px 0; font-size: 14px; color: #57534E; line-height: 1.6;">
      To review this violation or submit an appeal, please log in to your partner portal:
    </p>

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding: 20px 0;">
          <a href="${APP_URL}/portals" style="display: inline-block; padding: 14px 28px; background-color: #111318; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
            View Violation Details
          </a>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 13px; color: #78716C; line-height: 1.6;">
      If you have any questions, please contact our support team via WhatsApp or email.
    </p>
  `;

  return {
    subject: `Violation Notice: ${violationLabels[violationType]} - Action Required`,
    html: emailWrapper(content),
  };
}

/**
 * COMPENSATION NOTIFICATIONS
 */

export function compensationApprovedEmail(params: {
  recipientName: string;
  recipientType: "guest" | "agent";
  reason: CompensationReason;
  amountKobo: number;
  bookingRef: string;
}): { subject: string; html: string } {
  const { recipientName, recipientType, reason, amountKobo, bookingRef } = params;

  const amountNaira = (amountKobo / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const reasonLabels: Record<CompensationReason, string> = {
    owner_double_booking: "Property Owner Double-Booked Your Reservation",
    fake_listing: "Fake Listing",
    major_misrepresentation: "Major Property Misrepresentation",
    owner_no_show: "Property Owner No-Show",
    platform_tech_failure: "Platform Technical Failure",
    property_damage_refund: "Property Damage Caution Refund",
    service_failure: "Service Failure",
  };

  const content = `
    <div style="border-left: 4px solid #10B981; padding-left: 20px; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; font-size: 20px; color: #059669; font-weight: 700;">Compensation Approved</h2>
      <p style="margin: 0; font-size: 14px; color: #047857;">Payment will be processed within 24 hours</p>
    </div>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #111318; line-height: 1.6;">
      Dear <strong>${recipientName}</strong>,
    </p>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #111318; line-height: 1.6;">
      We sincerely apologize for the inconvenience you experienced. Your compensation has been approved:
    </p>

    <table width="100%" cellpadding="20" style="background: linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%); border: 2px solid #10B981; border-radius: 12px; margin-bottom: 24px;">
      <tr>
        <td align="center">
          <div style="font-size: 13px; color: #047857; font-weight: 600; margin-bottom: 8px;">COMPENSATION AMOUNT</div>
          <div style="font-size: 36px; color: #059669; font-weight: 700; font-family: monospace;">₦${amountNaira}</div>
        </td>
      </tr>
    </table>

    <table width="100%" cellpadding="12" style="background-color: #F8F7F4; border: 1px solid #E7E5E4; border-radius: 8px; margin-bottom: 24px;">
      <tr>
        <td style="font-size: 13px; color: #78716C;">
          <strong>Booking Reference:</strong><br/>
          <span style="font-size: 14px; color: #111318; font-family: monospace;">${bookingRef}</span>
        </td>
      </tr>
      <tr>
        <td style="font-size: 13px; color: #78716C; padding-top: 8px;">
          <strong>Reason:</strong><br/>
          <span style="font-size: 14px; color: #111318;">${reasonLabels[reason]}</span>
        </td>
      </tr>
      <tr>
        <td style="font-size: 13px; color: #78716C; padding-top: 8px;">
          <strong>Recipient:</strong><br/>
          <span style="font-size: 14px; color: #111318;">${recipientType === "guest" ? "Guest" : "Partner Agent"}</span>
        </td>
      </tr>
    </table>

    <div style="background-color: #DBEAFE; border: 1px solid #60A5FA; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0 0 12px 0; font-size: 13px; color: #1E40AF; font-weight: 600;">
        Payment Processing Timeline
      </p>
      <p style="margin: 0; font-size: 13px; color: #1E3A8A; line-height: 1.5;">
        Your compensation will be processed via Paystack Transfers within 24 hours. ${recipientType === "guest" ? "The refund will be sent to your original payment method." : "Payment will be sent to your registered bank account."}
      </p>
    </div>

    <p style="margin: 0 0 20px 0; font-size: 14px; color: #111318; line-height: 1.6;">
      We truly value your ${recipientType === "guest" ? "trust as a guest" : "partnership"} with Shortlet Connect. We have taken appropriate action against the property owner responsible for this incident.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding: 20px 0;">
          <a href="${APP_URL}/${recipientType === "guest" ? "bookings" : "portals"}" style="display: inline-block; padding: 14px 28px; background-color: #111318; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
            View ${recipientType === "guest" ? "My Bookings" : "Partner Dashboard"}
          </a>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 13px; color: #78716C; line-height: 1.6;">
      If you have any questions about this compensation, please contact our support team.
    </p>
  `;

  return {
    subject: `Compensation Approved: ₦${amountNaira} for Booking ${bookingRef}`,
    html: emailWrapper(content),
  };
}

/**
 * DISPUTE NOTIFICATIONS
 */

export function disputeSubmittedEmail(params: {
  submitterName: string;
  disputeType: DisputeType;
  bookingRef: string;
  disputeId: string;
}): { subject: string; html: string } {
  const { submitterName, disputeType, bookingRef, disputeId } = params;

  const disputeLabels: Record<DisputeType, string> = {
    property_condition: "Property Condition Issue",
    amenities_missing: "Missing Amenities",
    access_denied: "Access Denied",
    property_damage_claim: "Property Damage Claim",
    unauthorized_charges: "Unauthorized Charges",
    early_checkout_forced: "Forced Early Checkout",
    harassment: "Harassment",
    refund_dispute: "Refund Dispute",
  };

  const content = `
    <div style="border-left: 4px solid #F59E0B; padding-left: 20px; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; font-size: 20px; color: #D97706; font-weight: 700;">Dispute Submitted</h2>
      <p style="margin: 0; font-size: 14px; color: #92400E;">Investigation has begun</p>
    </div>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #111318; line-height: 1.6;">
      Dear <strong>${submitterName}</strong>,
    </p>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #111318; line-height: 1.6;">
      Your dispute has been successfully submitted and assigned to our investigation team.
    </p>

    <table width="100%" cellpadding="12" style="background-color: #FFFBEB; border: 1px solid #FCD34D; border-radius: 8px; margin-bottom: 24px;">
      <tr>
        <td style="font-size: 13px; color: #92400E;">
          <strong>Dispute ID:</strong><br/>
          <span style="font-size: 14px; color: #111318; font-family: monospace;">${disputeId}</span>
        </td>
      </tr>
      <tr>
        <td style="font-size: 13px; color: #92400E; padding-top: 8px;">
          <strong>Booking Reference:</strong><br/>
          <span style="font-size: 14px; color: #111318; font-family: monospace;">${bookingRef}</span>
        </td>
      </tr>
      <tr>
        <td style="font-size: 13px; color: #92400E; padding-top: 8px;">
          <strong>Issue Type:</strong><br/>
          <span style="font-size: 14px; color: #111318;">${disputeLabels[disputeType]}</span>
        </td>
      </tr>
    </table>

    <div style="background-color: #EFF6FF; border: 1px solid #93C5FD; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0 0 12px 0; font-size: 13px; color: #1E40AF; font-weight: 600;">
        What Happens Next?
      </p>
      <ol style="margin: 0; padding-left: 20px; font-size: 13px; color: #1E3A8A; line-height: 1.8;">
        <li>Investigation begins immediately</li>
        <li>Both parties can submit evidence within <strong>48 hours</strong></li>
        <li>Our team reviews all evidence</li>
        <li>Resolution within <strong>72 hours</strong> (3 business days)</li>
      </ol>
    </div>

    <div style="background-color: #FEF2F2; border: 1px solid #FCA5A5; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0 0 12px 0; font-size: 13px; color: #991B1B; font-weight: 600;">
        🕐 Evidence Submission Deadline: 48 Hours
      </p>
      <p style="margin: 0; font-size: 13px; color: #7C2D12; line-height: 1.5;">
        Please submit any supporting evidence (photos, videos, documents) within 48 hours to strengthen your case. Late evidence may not be considered.
      </p>
    </div>

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding: 20px 0;">
          <a href="${APP_URL}/disputes/${disputeId}" style="display: inline-block; padding: 14px 28px; background-color: #111318; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
            View Dispute & Upload Evidence
          </a>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 13px; color: #78716C; line-height: 1.6;">
      Our investigation team will reach out if additional information is needed. You will receive updates via email and WhatsApp.
    </p>
  `;

  return {
    subject: `Dispute Submitted: ${disputeLabels[disputeType]} - ${bookingRef}`,
    html: emailWrapper(content),
  };
}

export function disputeResolvedEmail(params: {
  recipientName: string;
  disputeType: DisputeType;
  bookingRef: string;
  disputeId: string;
  resolution: DisputeResolution;
  financialAdjustmentKobo?: number;
  resolutionNotes: string;
}): { subject: string; html: string } {
  const { recipientName, disputeType, bookingRef, disputeId, resolution, financialAdjustmentKobo, resolutionNotes } = params;

  const disputeLabels: Record<DisputeType, string> = {
    property_condition: "Property Condition Issue",
    amenities_missing: "Missing Amenities",
    access_denied: "Access Denied",
    property_damage_claim: "Property Damage Claim",
    unauthorized_charges: "Unauthorized Charges",
    early_checkout_forced: "Forced Early Checkout",
    harassment: "Harassment",
    refund_dispute: "Refund Dispute",
  };

  const resolutionLabels: Record<DisputeResolution, string> = {
    full_refund_guest: "Full Refund to Guest",
    partial_refund_guest: "Partial Refund to Guest",
    no_refund_guest: "No Refund",
    compensation_to_guest: "Compensation to Guest",
    compensation_to_owner: "Compensation to Owner",
    caution_returned_full: "Caution Deposit Returned in Full",
    caution_deduction_approved: "Caution Deduction Approved",
    violation_logged: "Violation Logged Against Property Owner",
    no_action: "No Action Required",
  };

  const isPositiveForGuest = ["full_refund_guest", "partial_refund_guest", "compensation_to_guest", "caution_returned_full"].includes(resolution);
  const borderColor = isPositiveForGuest ? "#10B981" : "#F59E0B";
  const bgColor = isPositiveForGuest ? "#ECFDF5" : "#FFFBEB";

  const content = `
    <div style="border-left: 4px solid ${borderColor}; padding-left: 20px; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; font-size: 20px; color: ${borderColor}; font-weight: 700;">Dispute Resolved</h2>
      <p style="margin: 0; font-size: 14px; color: #78716C;">Investigation complete</p>
    </div>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #111318; line-height: 1.6;">
      Dear <strong>${recipientName}</strong>,
    </p>

    <p style="margin: 0 0 20px 0; font-size: 15px; color: #111318; line-height: 1.6;">
      After carefully reviewing all evidence, our investigation team has reached a resolution for your dispute.
    </p>

    <table width="100%" cellpadding="12" style="background-color: ${bgColor}; border: 2px solid ${borderColor}; border-radius: 8px; margin-bottom: 24px;">
      <tr>
        <td style="font-size: 13px; color: #78716C;">
          <strong>Dispute ID:</strong><br/>
          <span style="font-size: 14px; color: #111318; font-family: monospace;">${disputeId}</span>
        </td>
      </tr>
      <tr>
        <td style="font-size: 13px; color: #78716C; padding-top: 8px;">
          <strong>Issue Type:</strong><br/>
          <span style="font-size: 14px; color: #111318;">${disputeLabels[disputeType]}</span>
        </td>
      </tr>
      <tr>
        <td style="font-size: 13px; color: #78716C; padding-top: 8px;">
          <strong>Resolution:</strong><br/>
          <span style="font-size: 16px; color: ${borderColor}; font-weight: 700;">${resolutionLabels[resolution]}</span>
        </td>
      </tr>
      ${financialAdjustmentKobo ? `
      <tr>
        <td style="font-size: 13px; color: #78716C; padding-top: 8px;">
          <strong>Amount:</strong><br/>
          <span style="font-size: 20px; color: ${borderColor}; font-weight: 700; font-family: monospace;">₦${(financialAdjustmentKobo / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</span>
        </td>
      </tr>
      ` : ''}
    </table>

    <div style="background-color: #F8F7F4; border: 1px solid #E7E5E4; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0 0 8px 0; font-size: 13px; color: #78716C; font-weight: 600;">
        Resolution Notes:
      </p>
      <p style="margin: 0; font-size: 14px; color: #111318; line-height: 1.6;">
        ${resolutionNotes}
      </p>
    </div>

    ${financialAdjustmentKobo && isPositiveForGuest ? `
    <div style="background-color: #DBEAFE; border: 1px solid #60A5FA; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0; font-size: 13px; color: #1E3A8A; line-height: 1.5;">
        💳 <strong>Payment Processing:</strong> Your refund/compensation will be processed within 24-48 hours via Paystack.
      </p>
    </div>
    ` : ''}

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding: 20px 0;">
          <a href="${APP_URL}/disputes/${disputeId}" style="display: inline-block; padding: 14px 28px; background-color: #111318; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
            View Full Resolution Details
          </a>
        </td>
      </tr>
    </table>

    <p style="margin: 0; font-size: 13px; color: #78716C; line-height: 1.6;">
      This dispute is now closed. If you have any questions about this resolution, please contact our support team.
    </p>
  `;

  return {
    subject: `Dispute Resolved: ${resolutionLabels[resolution]} - ${bookingRef}`,
    html: emailWrapper(content),
  };
}
