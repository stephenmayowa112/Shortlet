# Email Notifications Setup with Resend

## Current Status: ⚠️ CONFIGURATION NEEDED

The email service is built and ready, but Resend requires additional setup.

## Error Encountered
```
Email delivery failed: 403
```

This typically means:
1. The Resend API key is invalid or expired
2. The sender email domain is not verified
3. The API key doesn't have permission to send from the specified email

## Setup Steps

### 1. Verify Resend Account & API Key

Go to your Resend dashboard: https://resend.com/api-keys

#### Check API Key:
- Check your current API key in Resend dashboard
- If expired or invalid, generate a new one
- Copy the new key

#### Update Environment Variables:
**Local (.env.local):**
```env
RESEND_API_KEY="re_your_new_api_key"
RESEND_FROM_EMAIL="Shortlet Connect <connectshortlet@gmail.com>"
```

**Production (Vercel):**
Add to Vercel environment variables:
- `RESEND_API_KEY` = your new API key
- `RESEND_FROM_EMAIL` = `Shortlet Connect <connectshortlet@gmail.com>`

### 2. Verify Sender Domain

Resend requires domain verification to send from custom emails.

#### Option A: Verify Domain (Recommended for Production)
1. Go to Resend Dashboard → Domains
2. Add domain: `shortlectconnect.ng`
3. Add the DNS records they provide to your domain registrar:
   - SPF record
   - DKIM records
   - Return-Path record
4. Wait for verification (usually 5-30 minutes)
5. Once verified, you can send from `connectshortlet@gmail.com` or any `@shortlectconnect.ng` email

#### Option B: Use Resend's Test Domain (For Testing Only)
If you don't want to verify your domain yet:
1. Use Resend's onboarding email: `onboarding@resend.dev`
2. Update `.env.local`:
   ```env
   RESEND_FROM_EMAIL="Shortlet Connect <onboarding@resend.dev>"
   ```
3. **Note:** This only works in development/testing. Production requires domain verification.

### 3. Test Email Service

Once configured, test each email type:

#### Test Booking Confirmation
```bash
GET http://localhost:3000/api/test-email?type=confirmation&email=YOUR_EMAIL@gmail.com
```

#### Test Payment Receipt
```bash
GET http://localhost:3000/api/test-email?type=receipt&email=YOUR_EMAIL@gmail.com
```

#### Test Booking Status Update
```bash
GET http://localhost:3000/api/test-email?type=status&email=YOUR_EMAIL@gmail.com
```

#### Test Partner Approval
```bash
GET http://localhost:3000/api/test-email?type=partner&email=YOUR_EMAIL@gmail.com
```

Expected successful response:
```json
{
  "status": "Email Service Test",
  "emailType": "confirmation",
  "configuration": {
    "hasResendKey": true,
    "hasFromEmail": true,
    "mode": "LIVE"
  },
  "result": {
    "sent": true,
    "provider": "resend",
    "emailId": "re_abc123..."
  },
  "message": "Test confirmation email sent successfully"
}
```

## Email Templates Available

### 1. Booking Confirmation Email
**When:** After successful payment
**To:** Customer
**Contains:**
- Booking reference
- Property details
- Check-in/check-out dates
- Payment breakdown
- Total amount paid
- Next steps
- Contact information

### 2. Payment Receipt Email
**When:** Payment is processed
**To:** Customer
**Contains:**
- Payment reference
- Amount paid
- Payment date
- Booking reference
- Receipt for records

### 3. Booking Status Update Email
**When:** Booking status changes (check-in, check-out, cancellation)
**To:** Customer
**Contains:**
- New status
- Status message
- Booking reference
- Property name
- Contact information

### 4. Partner Approval Email
**When:** Partner account is verified and approved
**To:** Partner
**Contains:**
- Approval confirmation
- Account type
- Dashboard access link
- Getting started guide

## Integration Points

### Automatic Email Triggers

#### In Booking Flow:
```typescript
// After payment confirmation
import { sendBookingConfirmationEmail, sendPaymentReceiptEmail } from "@/lib/adapters/email-service";

// Send confirmation
await sendBookingConfirmationEmail(booking);

// Send receipt
await sendPaymentReceiptEmail({
  customerEmail: booking.customerContact,
  customerName: booking.customerName,
  bookingRef: booking.bookingRef,
  amountKobo: booking.customerTotalKobo,
  paymentReference: payment.reference,
  paidAt: payment.paidAtIso,
});
```

#### In Booking Status Transitions:
```typescript
import { sendBookingStatusUpdateEmail } from "@/lib/adapters/email-service";

await sendBookingStatusUpdateEmail({
  customerEmail: booking.customerContact,
  customerName: booking.customerName,
  bookingRef: booking.bookingRef,
  listingTitle: booking.listingTitle,
  newStatus: "checked_in",
  statusMessage: "You have successfully checked in. Enjoy your stay!",
});
```

#### In Partner Verification:
```typescript
import { sendPartnerApprovalEmail } from "@/lib/adapters/email-service";

await sendPartnerApprovalEmail({
  partnerEmail: partner.email,
  partnerName: partner.displayName,
  businessType: partner.businessType,
});
```

## Troubleshooting

### Error: "Email delivery failed: 403"
**Solution:** 
- Verify API key is valid
- Check domain verification status
- Use `onboarding@resend.dev` for testing

### Error: "Email gateway unreachable"
**Solution:**
- Check internet connection
- Verify Resend API is not down: https://status.resend.com

### Emails going to spam
**Solution:**
- Verify domain with SPF/DKIM records
- Use consistent "From" email
- Include unsubscribe link (optional but recommended)

### No error but email not received
**Solution:**
- Check spam/junk folder
- Verify recipient email is correct
- Check Resend dashboard logs: https://resend.com/emails

## Next Steps

1. ✅ Email service code complete
2. ⏳ Verify Resend API key
3. ⏳ Verify sender domain OR use onboarding@resend.dev for testing
4. ⏳ Test all 4 email types
5. ⏳ Integrate into booking payment callback
6. ⏳ Integrate into status transition endpoints
7. ⏳ Deploy to production with verified domain

## Production Checklist

Before going live:
- [ ] Domain verified in Resend (shortlectconnect.ng)
- [ ] SPF/DKIM DNS records added
- [ ] Test emails from production domain
- [ ] All 4 email types tested and working
- [ ] Email templates reviewed for branding
- [ ] Unsubscribe functionality added (if needed)
- [ ] Email delivery monitoring setup
- [ ] Fallback notification method (SMS/WhatsApp) configured
