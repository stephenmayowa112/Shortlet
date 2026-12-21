/**
 * WhatsApp Notification Templates for Protection Systems
 * 
 * SMS-style messages for partner violations, compensation, and disputes
 * Character limit: Keep messages under 1600 characters for optimal delivery
 * Format: Plain text with minimal formatting for maximum compatibility
 */

import { formatNairaFromKobo, formatAfricaLagos } from "@/lib/domain/pricing";

// ============================================================================
// VIOLATION & SUSPENSION NOTIFICATIONS
// ============================================================================

export function createViolationWarningWhatsApp(params: {
  partnerName: string;
  violationType: string;
  severity: string;
  bookingRef?: string;
  description: string;
  escalationLevel: number;
  violationId: string;
}): string {
  const { partnerName, violationType, severity, bookingRef, description, escalationLevel, violationId } = params;
  
  return `🚨 SHORTLET CONNECT - VIOLATION WARNING

Dear ${partnerName},

We have identified a ${severity.toUpperCase()} violation on your account:

📋 Violation Type: ${violationType.replace(/_/g, " ").toUpperCase()}
${bookingRef ? `📌 Booking: ${bookingRef}` : ""}
⚠️ Severity: ${severity.toUpperCase()}
🔄 Offense Count: ${escalationLevel}${escalationLevel === 1 ? "st" : escalationLevel === 2 ? "nd" : "rd"}

📝 Details:
${description}

🔍 Case ID: ${violationId}

⏰ This matter is under investigation. Please respond within 48 hours with any relevant information or evidence.

📧 Contact: support@shortlectconnect.ng
📱 WhatsApp: +234-XXX-XXX-XXXX

Shortlet Connect Protection Team`;
}

export function createSuspensionNoticeWhatsApp(params: {
  partnerName: string;
  violationType: string;
  suspensionDays: number;
  suspensionEndDate: string;
  escalationLevel: number;
  violationId: string;
}): string {
  const { partnerName, violationType, suspensionDays, suspensionEndDate, escalationLevel, violationId } = params;
  
  return `❌ SHORTLET CONNECT - ACCOUNT SUSPENDED

Dear ${partnerName},

Your account has been TEMPORARILY SUSPENDED due to a verified violation.

📋 Violation: ${violationType.replace(/_/g, " ").toUpperCase()}
⏱️ Suspension Duration: ${suspensionDays} days
📅 Suspension Ends: ${formatAfricaLagos(suspensionEndDate)}
🔄 Offense: ${escalationLevel}${escalationLevel === 1 ? "st" : escalationLevel === 2 ? "nd" : "rd"}

🚫 IMMEDIATE EFFECTS:
- All active listings are hidden
- Cannot accept new bookings
- Cannot access partner dashboard
- Existing bookings honored but monitored

⚖️ REINSTATEMENT:
Your account will be automatically reviewed for reinstatement on ${formatAfricaLagos(suspensionEndDate)}.

⚠️ WARNING: Further violations may result in PERMANENT ACCOUNT TERMINATION.

🔍 Case ID: ${violationId}

📧 Appeal: legal@shortlectconnect.ng (within 7 days)
(Include Case ID in subject line)

Shortlet Connect Governance Team`;
}

export function createPermanentBanNoticeWhatsApp(params: {
  partnerName: string;
  violationType: string;
  reason: string;
  violationId: string;
}): string {
  const { partnerName, violationType, reason, violationId } = params;
  
  return `🛑 SHORTLET CONNECT - ACCOUNT PERMANENTLY BANNED

Dear ${partnerName},

Your Shortlet Connect account has been PERMANENTLY TERMINATED.

📋 Violation: ${violationType.replace(/_/g, " ").toUpperCase()}

📝 Reason:
${reason}

🚫 IMMEDIATE EFFECTS:
- All listings permanently removed
- All bookings cancelled
- Cannot create new account
- Payouts suspended pending investigation

⚖️ LEGAL NOTICE:
This decision is final. Any attempt to create a new account using different credentials will be detected and reported to authorities.

🔍 Case ID: ${violationId}

Outstanding financial obligations will be addressed separately by our legal team.

For serious appeals only: legal@shortletconnect.ng

Shortlet Connect Governance Team`;
}

export function createAppealApprovedWhatsApp(params: {
  partnerName: string;
  violationId: string;
  originalViolation: string;
  appealDecision: string;
}): string {
  const { partnerName, violationId, originalViolation, appealDecision } = params;
  
  return `✅ SHORTLET CONNECT - APPEAL APPROVED

Dear ${partnerName},

Good news! Your appeal has been APPROVED.

🔍 Case ID: ${violationId}
📋 Original Violation: ${originalViolation.replace(/_/g, " ")}

📝 Decision:
${appealDecision}

✨ ACCOUNT STATUS:
Your account suspension has been LIFTED. You can now:
- Access your partner dashboard
- Publish listings
- Accept bookings

⚠️ GOING FORWARD:
Please ensure strict compliance with our Partner Code of Conduct. This appeal approval is a one-time consideration.

Thank you for your cooperation.

📧 Questions: support@shortletconnect.ng

Shortlet Connect Governance Team`;
}

// ============================================================================
// COMPENSATION NOTIFICATIONS
// ============================================================================

export function createCompensationSubmittedWhatsApp(params: {
  claimantName: string;
  compensationId: string;
  compensationType: string;
  claimedAmountKobo: number;
  bookingRef: string;
}): string {
  const { claimantName, compensationId, compensationType, claimedAmountKobo, bookingRef } = params;
  
  return `📋 SHORTLET CONNECT - COMPENSATION CLAIM RECEIVED

Dear ${claimantName},

We have received your compensation claim.

🆔 Claim ID: ${compensationId}
📌 Booking: ${bookingRef}
💰 Claimed Amount: ${formatNairaFromKobo(claimedAmountKobo)}
📂 Type: ${compensationType.replace(/_/g, " ")}

⏰ NEXT STEPS:
1. Our team will review within 48-72 hours
2. We may request additional evidence
3. You'll be notified of the decision

📄 SUPPORTING DOCUMENTS:
Please ensure you've uploaded all relevant evidence (photos, receipts, etc.) to support your claim.

🔍 Track status: shortletconnect.ng/compensation/${compensationId}

📧 Questions: support@shortletconnect.ng

Shortlet Connect Support Team`;
}

export function createCompensationApprovedWhatsApp(params: {
  claimantName: string;
  compensationId: string;
  approvedAmountKobo: number;
  paymentMethod: string;
  paymentScheduledDate: string;
  bookingRef: string;
}): string {
  const { claimantName, compensationId, approvedAmountKobo, paymentMethod, paymentScheduledDate, bookingRef } = params;
  
  return `✅ SHORTLET CONNECT - COMPENSATION APPROVED

Dear ${claimantName},

Your compensation claim has been APPROVED!

🆔 Claim ID: ${compensationId}
📌 Booking: ${bookingRef}
💰 Approved Amount: ${formatNairaFromKobo(approvedAmountKobo)}

💳 PAYMENT DETAILS:
Method: ${paymentMethod.replace(/_/g, " ")}
Scheduled Date: ${formatAfricaLagos(paymentScheduledDate)}
Expected Processing: 3-5 business days

📱 You will receive an SMS/email confirmation when payment is processed.

🔍 Track payment: shortletconnect.ng/compensation/${compensationId}

Thank you for your patience.

📧 Payment queries: finance@shortletconnect.ng

Shortlet Connect Finance Team`;
}

export function createCompensationPaidWhatsApp(params: {
  claimantName: string;
  compensationId: string;
  paidAmountKobo: number;
  paymentReference: string;
  bookingRef: string;
}): string {
  const { claimantName, compensationId, paidAmountKobo, paymentReference, bookingRef } = params;
  
  return `💰 SHORTLET CONNECT - COMPENSATION PAID

Dear ${claimantName},

Your compensation has been PAID!

🆔 Claim ID: ${compensationId}
📌 Booking: ${bookingRef}
💵 Amount Paid: ${formatNairaFromKobo(paidAmountKobo)}
📄 Payment Ref: ${paymentReference}

✅ Payment has been processed successfully.

⏰ Please allow 24-48 hours for funds to reflect in your account depending on your bank.

🧾 Need a receipt? Download from: shortletconnect.ng/compensation/${compensationId}

📧 Payment not received? Contact: finance@shortletconnect.ng (include payment reference)

Thank you for choosing Shortlet Connect.

Shortlet Connect Finance Team`;
}

export function createCompensationRejectedWhatsApp(params: {
  claimantName: string;
  compensationId: string;
  rejectionReason: string;
  bookingRef: string;
}): string {
  const { claimantName, compensationId, rejectionReason, bookingRef } = params;
  
  return `❌ SHORTLET CONNECT - COMPENSATION CLAIM REJECTED

Dear ${claimantName},

After careful review, your compensation claim has been REJECTED.

🆔 Claim ID: ${compensationId}
📌 Booking: ${bookingRef}

📝 Reason:
${rejectionReason}

⚖️ APPEAL PROCESS:
If you believe this decision is incorrect, you may appeal within 7 days by:
1. Providing additional evidence
2. Clarifying disputed points
3. Requesting a second review

📧 Submit appeal: support@shortletconnect.ng
(Include Claim ID in subject line)

🔍 Case details: shortletconnect.ng/compensation/${compensationId}

Shortlet Connect Resolution Team`;
}

// ============================================================================
// DISPUTE NOTIFICATIONS
// ============================================================================

export function createDisputeOpenedWhatsApp(params: {
  initiatorName: string;
  respondentName: string;
  disputeId: string;
  disputeType: string;
  bookingRef: string;
  claimedAmountKobo?: number;
}): string {
  const { initiatorName, respondentName, disputeId, disputeType, bookingRef, claimedAmountKobo } = params;
  
  return `⚖️ SHORTLET CONNECT - DISPUTE OPENED

Dear ${respondentName},

${initiatorName} has opened a dispute against you.

🆔 Dispute ID: ${disputeId}
📌 Booking: ${bookingRef}
📂 Type: ${disputeType.replace(/_/g, " ")}
${claimedAmountKobo ? `💰 Claimed Amount: ${formatNairaFromKobo(claimedAmountKobo)}` : ""}

⏰ YOU MUST RESPOND WITHIN 48 HOURS

Please log in to view full details and submit your response with supporting evidence.

🔒 ESCROW HOLD:
Relevant funds may be held until resolution.

🔍 Respond now: shortletconnect.ng/disputes/${disputeId}

📧 Questions: disputes@shortletconnect.ng

Shortlet Connect Dispute Resolution Team`;
}

export function createDisputeRespondedWhatsApp(params: {
  initiatorName: string;
  respondentName: string;
  disputeId: string;
  bookingRef: string;
}): string {
  const { initiatorName, respondentName, disputeId, bookingRef } = params;
  
  return `📨 SHORTLET CONNECT - DISPUTE RESPONSE RECEIVED

Dear ${initiatorName},

${respondentName} has responded to your dispute.

🆔 Dispute ID: ${disputeId}
📌 Booking: ${bookingRef}

⏰ NEXT STEPS:
Our mediation team will now review both sides and may request additional information.

🔍 View response: shortletconnect.ng/disputes/${disputeId}

Expected resolution timeline: 5-7 business days

📧 Questions: disputes@shortletconnect.ng

Shortlet Connect Dispute Resolution Team`;
}

export function createDisputeResolvedWhatsApp(params: {
  partyName: string;
  disputeId: string;
  resolutionOutcome: string;
  resolutionDetails: string;
  settlementAmountKobo?: number;
  settlementPaidTo?: string;
  bookingRef: string;
}): string {
  const { partyName, disputeId, resolutionOutcome, resolutionDetails, settlementAmountKobo, settlementPaidTo, bookingRef } = params;
  
  return `✅ SHORTLET CONNECT - DISPUTE RESOLVED

Dear ${partyName},

Your dispute has been RESOLVED.

🆔 Dispute ID: ${disputeId}
📌 Booking: ${bookingRef}
⚖️ Outcome: ${resolutionOutcome.toUpperCase()}

📝 Resolution Details:
${resolutionDetails}

${settlementAmountKobo && settlementPaidTo ? `💰 Settlement: ${formatNairaFromKobo(settlementAmountKobo)} to ${settlementPaidTo}

💳 Payment will be processed within 3-5 business days.` : ""}

🔒 Escrow funds will be released accordingly.

🔍 Full decision: shortletconnect.ng/disputes/${disputeId}

This decision is final unless appealed within 7 days.

📧 Appeal: legal@shortletconnect.ng

Shortlet Connect Dispute Resolution Team`;
}

export function createDisputeEscalatedWhatsApp(params: {
  partyName: string;
  disputeId: string;
  escalationReason: string;
  bookingRef: string;
}): string {
  const { partyName, disputeId, escalationReason, bookingRef } = params;
  
  return `⚠️ SHORTLET CONNECT - DISPUTE ESCALATED

Dear ${partyName},

Your dispute has been ESCALATED to senior resolution team.

🆔 Dispute ID: ${disputeId}
📌 Booking: ${bookingRef}

📝 Escalation Reason:
${escalationReason}

⏰ NEXT STEPS:
A senior mediator or arbitrator will now handle this case. Resolution may take 7-14 business days.

📄 Additional evidence may be requested from both parties.

🔍 Track status: shortletconnect.ng/disputes/${disputeId}

📧 Questions: disputes@shortletconnect.ng

Shortlet Connect Senior Resolution Team`;
}

export function createDisputeEvidenceRequestWhatsApp(params: {
  partyName: string;
  disputeId: string;
  requiredEvidence: string[];
  deadline: string;
  bookingRef: string;
}): string {
  const { partyName, disputeId, requiredEvidence, deadline, bookingRef } = params;
  
  return `📎 SHORTLET CONNECT - EVIDENCE REQUIRED

Dear ${partyName},

Additional evidence is needed for your dispute case.

🆔 Dispute ID: ${disputeId}
📌 Booking: ${bookingRef}

📋 REQUIRED DOCUMENTS:
${requiredEvidence.map((item, idx) => `${idx + 1}. ${item}`).join("\n")}

⏰ DEADLINE: ${formatAfricaLagos(deadline)}

Failure to submit required evidence by deadline may result in automatic decision in favor of the other party.

🔍 Upload now: shortletconnect.ng/disputes/${disputeId}/evidence

📧 Questions: disputes@shortletconnect.ng

Shortlet Connect Dispute Resolution Team`;
}

export function createMediationScheduledWhatsApp(params: {
  partyName: string;
  disputeId: string;
  mediatorName: string;
  scheduledDate: string;
  bookingRef: string;
}): string {
  const { partyName, disputeId, mediatorName, scheduledDate, bookingRef } = params;
  
  return `🤝 SHORTLET CONNECT - MEDIATION SCHEDULED

Dear ${partyName},

A mediation session has been scheduled for your dispute.

🆔 Dispute ID: ${disputeId}
📌 Booking: ${bookingRef}
👤 Mediator: ${mediatorName}
📅 Scheduled: ${formatAfricaLagos(scheduledDate)}

⏰ PREPARATION:
1. Review all submitted evidence
2. Prepare your position statement
3. Be ready to discuss settlement options

🤝 MEDIATION GOAL:
Reach a mutually acceptable resolution without formal arbitration.

🔍 Join meeting: shortletconnect.ng/disputes/${disputeId}/mediation

📧 Questions: disputes@shortletconnect.ng

Shortlet Connect Dispute Resolution Team`;
}

