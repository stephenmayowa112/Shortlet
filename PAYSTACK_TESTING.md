# Paystack Payment Testing Guide

## Current Configuration
✅ Test Secret Key: Configured  
✅ Test Public Key: Configured  
✅ Mode: `sandbox` (for local testing)

## Testing Steps

### 1. Test Paystack Configuration
Visit: http://localhost:3000/api/test-paystack

Expected response:
```json
{
  "status": "Paystack Configuration Test",
  "mode": "sandbox" or "test_api",
  "environment": {
    "hasSecretKey": true,
    "hasPublicKey": true,
    "secretKeyType": "TEST"
  },
  "initializationTest": {
    "reference": "SC-PSK-TEST-001-...",
    "authorizationUrl": "...",
    "amountKobo": 100000,
    "currency": "NGN",
    "mode": "sandbox"
  }
}
```

### 2. Test Payment Initialization
Once configuration is verified, test the full payment flow:

#### Create a test booking
1. Go to a listing page on your site
2. Fill out the booking form
3. Click "Book Now" or "Pay Now"
4. Should redirect to Paystack payment page

#### Paystack Test Cards
Use these cards for testing:

**Successful Payment:**
- Card Number: `5531886652142950` or `4084084084084081`
- CVV: `408`
- Expiry: Any future date
- PIN: `0000`
- OTP: `123456`

**Failed Payment:**
- Card Number: `5061020000000000094`
- CVV: Any 3 digits
- Expiry: Any future date

**Insufficient Funds:**
- Card Number: `5060990580000217499`

### 3. Test Payment Verification
After payment, the system should:
1. Receive callback from Paystack
2. Verify the transaction
3. Update booking status to `payment_confirmed`
4. Send confirmation email

### 4. Test Webhook Events
Paystack will send webhooks for:
- `charge.success` - Payment successful
- `charge.failed` - Payment failed
- `transfer.success` - Partner payout successful
- `transfer.failed` - Partner payout failed

Webhook endpoint: `https://www.shortlectconnect.ng/api/paystack/webhook`

### 5. Test Partner Payouts
To test transferring funds to partners:

```sql
-- Ensure partner has valid bank details
SELECT partner_uid, bank_code, bank_name, account_number, account_name
FROM partner_profiles
WHERE verification_status = 'approved';
```

Then trigger a payout from the admin dashboard or via API.

## Production Checklist

Before going live with real payments:

- [ ] Switch `PAYSTACK_MODE` from `"sandbox"` to `"live"`
- [ ] Update `PAYSTACK_SECRET_KEY` to live key (`sk_live_...`)
- [ ] Update `PAYSTACK_PUBLIC_KEY` to live key (`pk_live_...`)
- [ ] Configure webhook URL in Paystack Dashboard:
  - URL: `https://www.shortlectconnect.ng/api/paystack/webhook`
  - Events: `charge.success`, `charge.failed`, `transfer.success`, `transfer.failed`
- [ ] Test with small real transactions first
- [ ] Monitor for failed payments
- [ ] Set up alerts for payment issues

## Troubleshooting

### "Paystack not configured" error
- Check `.env.local` has `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY`
- Verify keys don't have extra spaces or quotes
- Restart dev server after changing env vars

### Payment initialization fails
- Check the amount is in kobo (multiply Naira by 100)
- Verify currency is `"NGN"`
- Check customer email is valid format

### Webhook not receiving events
- Verify webhook URL is publicly accessible (use ngrok for local testing)
- Check Paystack dashboard for webhook delivery logs
- Verify webhook secret matches in env vars

### Payment verification fails
- Check the reference matches what was sent to Paystack
- Verify the amount matches exactly (in kobo)
- Check Paystack dashboard for transaction status

## API Endpoints

- `POST /api/bookings/initialize-payment` - Initialize payment for a booking
- `GET /api/paystack/callback` - Handle Paystack redirect after payment
- `POST /api/paystack/webhook` - Handle Paystack webhook events
- `POST /api/paystack/verify` - Manually verify a payment
- `GET /api/test-paystack` - Test Paystack configuration

## Next Steps
1. ✅ Verify test endpoint works
2. Test full booking + payment flow
3. Test webhook delivery (use ngrok for local)
4. Test partner payout flow
5. Switch to production keys when ready
