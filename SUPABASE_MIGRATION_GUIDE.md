# Supabase Migration Guide

## ✅ Database Changes Required

Based on all features implemented, we need to add **22 new columns** across 3 tables to support the updated Terms & Conditions policies.

---

## 🎯 What This Migration Does

### 1. **Video Inspection Fees** (₦5,000)
- Tracks whether customer paid for live video inspection
- Records payment reference and timestamp
- Default: ₦5,000 (500,000 kobo)

### 2. **Split Payment Schedule** (60/40 split)
- Implements "60% on check-in, 40% after 3 days" policy
- Tracks each payout separately with timestamps
- Configurable split percentage and days

### 3. **Bank Account Verification**
- Verifies partner bank account name matches legal name
- Tracks verification status and method
- Supports manual review for edge cases

### 4. **Cancellation Tracking** (Bonus)
- Records who cancelled and when
- Tracks refund amounts per 48hr/24hr/no-show policy
- Maintains refund references

---

## 📋 How to Run the Migration

### Step 1: Access Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your project: **vgvxcjdaabzilrbsotld.supabase.co**
3. Click on **SQL Editor** in the left sidebar

### Step 2: Run the Migration
1. Click **"New Query"**
2. Copy the entire contents of `supabase/migrations/20250128_terms_policy_implementation.sql`
3. Paste into the SQL Editor
4. Click **"Run"** (or press Ctrl+Enter)

### Step 3: Verify Success
Check for success message: "Success. No rows returned"

**Expected output:**
```
Success. No rows returned
```

If you see any errors, they're likely:
- Table already has column (safe to ignore if re-running)
- Table doesn't exist (check schema setup)

---

## 🔍 Verification Queries

After running the migration, verify the columns exist:

### Check Inspections Table
```sql
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'inspections'
  AND column_name IN ('inspection_fee_kobo', 'inspection_fee_paid', 'inspection_fee_payment_ref', 'inspection_fee_paid_at')
ORDER BY column_name;
```

**Expected:** 4 rows returned

### Check Bookings Table
```sql
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'bookings'
  AND column_name IN (
    'initial_payout_percent', 'initial_payout_kobo', 'initial_payout_released_at',
    'remaining_payout_kobo', 'remaining_payout_released_at', 'payout_schedule_days',
    'cancelled_at', 'cancellation_reason', 'refund_amount_kobo'
  )
ORDER BY column_name;
```

**Expected:** 9+ rows returned

### Check Partner Profiles Table
```sql
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'partner_profiles'
  AND column_name IN ('bank_verification_status', 'bank_verification_method', 'bank_verified_at', 'bank_verification_notes')
ORDER BY column_name;
```

**Expected:** 4 rows returned

---

## 📊 Impact on Existing Data

### Zero Data Loss ✅
- All new columns have default values
- Existing bookings remain unchanged
- Existing inspections remain unchanged
- Existing partner profiles remain unchanged

### Backward Compatibility ✅
- Application works before and after migration
- Old code paths continue functioning
- New features optional until implemented

### Safe to Rollback ✅
If needed, columns can be dropped:
```sql
-- ROLLBACK (only if necessary)
ALTER TABLE inspections
DROP COLUMN IF EXISTS inspection_fee_kobo,
DROP COLUMN IF EXISTS inspection_fee_paid,
DROP COLUMN IF EXISTS inspection_fee_payment_ref,
DROP COLUMN IF EXISTS inspection_fee_paid_at;

ALTER TABLE bookings
DROP COLUMN IF EXISTS initial_payout_percent,
DROP COLUMN IF EXISTS initial_payout_kobo,
-- ... (etc)

ALTER TABLE partner_profiles
DROP COLUMN IF EXISTS bank_verification_status,
-- ... (etc)
```

---

## 🚀 Next Steps After Migration

### 1. Update TypeScript Types
Update `lib/types.ts` to include new fields:

```typescript
// In BookingRecord interface
interface BookingRecord {
  // ... existing fields
  initial_payout_percent?: number;
  initial_payout_kobo?: number;
  initial_payout_released_at?: string;
  remaining_payout_kobo?: number;
  remaining_payout_released_at?: string;
  payout_schedule_days?: number;
  cancelled_at?: string;
  cancellation_reason?: string;
  refund_amount_kobo?: number;
  // ...
}

// In PartnerProfile interface
interface PartnerProfile {
  // ... existing fields
  bank_verification_status?: 'pending' | 'verified' | 'name_mismatch' | 'manual_review' | 'rejected';
  bank_verification_method?: 'automatic' | 'manual' | 'paystack_api';
  bank_verified_at?: string;
  bank_verification_notes?: string;
  // ...
}

// In Inspection interface (if exists)
interface Inspection {
  // ... existing fields
  inspection_fee_kobo: number;
  inspection_fee_paid: boolean;
  inspection_fee_payment_ref?: string;
  inspection_fee_paid_at?: string;
  // ...
}
```

### 2. Implement Business Logic

#### Video Inspection Fee Payment
```typescript
// When customer requests video inspection
const inspectionFee = 500000; // ₦5,000 in kobo
// Add to Paystack payment flow
// Update inspection record with payment details
```

#### Split Payment Release
```typescript
// On check-in confirmation
const initialPayout = booking.customer_total_kobo * 0.60;
const remainingPayout = booking.customer_total_kobo * 0.40;
// Schedule remaining payout for 3 days later
```

#### Bank Verification
```typescript
// On partner registration
const isNameMatch = verifyBankAccountName(
  partnerProfile.account_name,
  partnerProfile.legal_name
);
// Update bank_verification_status
```

### 3. Test Key Workflows
- [ ] Create booking → verify split payment calculations
- [ ] Request video inspection → verify ₦5,000 fee applies
- [ ] Cancel booking → verify correct refund amount per policy
- [ ] Register partner → verify bank account verification

---

## 📝 Migration Summary

**File:** `supabase/migrations/20250128_terms_policy_implementation.sql`

**Tables Modified:** 3
- `inspections` (4 columns added)
- `bookings` (14 columns added)
- `partner_profiles` (4 columns added)

**Total Columns Added:** 22

**Deployment Time:** ~2 minutes

**Risk Level:** 🟢 LOW
- Idempotent (safe to re-run)
- Backward compatible
- Default values provided
- No data modification

---

## ✅ Ready to Run

The migration file is ready and safe to execute. All changes support the new Terms & Conditions policies while maintaining backward compatibility with existing functionality.

**Next Action:** Run the SQL in Supabase dashboard SQL Editor.
