# Supabase Database Review - New Features Assessment

## Recent Feature Implementations

### 1. ✅ Booking Calendar Component
**Feature:** Visual calendar showing available/booked dates
**Database Requirement:** Uses existing `bookings` table
**Status:** ✅ No changes needed - filters existing bookings by listing_id and date ranges

### 2. ✅ Service Charge Display Fix
**Feature:** Fixed service charge format (removed "3 ×")
**Database Requirement:** None - UI display only
**Status:** ✅ No changes needed

### 3. ✅ Terms & Conditions Updates
**Feature:** Updated 11-section T&C with new policies
**New Policies Requiring Database Support:**

#### a) Video Inspection Fee (₦5,000)
**Requirement:** Track paid video inspections
**Current Table:** `inspections` exists in schema
**Missing:** `inspection_fee_paid` boolean, `inspection_fee_kobo` bigint
**Action Needed:** ⚠️ Add columns to `inspections` table

#### b) Split Payment Schedule
**Requirement:** Release 60% on check-in, 40% after 3 days
**Current:** `bookings.payout_status` exists
**Missing:** Split payment tracking fields
**Suggested Fields:**
- `initial_payout_kobo` BIGINT
- `initial_payout_released_at` TIMESTAMPTZ
- `remaining_payout_kobo` BIGINT
- `remaining_payout_released_at` TIMESTAMPTZ
**Action Needed:** ⚠️ Add split payment columns to `bookings` table

#### c) Bank Account Verification
**Requirement:** Verify bank account name matches partner/company name
**Current Table:** `partner_profiles` has `account_name`, `legal_name`
**Missing:** Verification status field
**Suggested:** `bank_verification_status` TEXT CHECK IN ('pending', 'verified', 'mismatch', 'manual_review')
**Action Needed:** ⚠️ Add to `partner_profiles` table

#### d) Duplicate Listing Detection
**Requirement:** Flag duplicates based on photos
**Current:** `private_listings.duplicate_flag_refs TEXT[]` exists
**Status:** ✅ Already implemented - no changes needed

### 4. ✅ 3D Glassmorphism UI
**Feature:** Applied to all dashboards and homepage
**Database Requirement:** None - CSS/styling only
**Status:** ✅ No changes needed

### 5. ✅ Floating WhatsApp Button
**Feature:** Persistent WhatsApp contact button
**Database Requirement:** None - hardcoded phone number
**Status:** ✅ No changes needed

### 6. ✅ Footer Contact Details
**Feature:** Email and phone in footer
**Database Requirement:** None - hardcoded values
**Status:** ✅ No changes needed

---

## Summary of Required Database Changes

### PRIORITY 1: Inspection Fee Tracking

**Table:** `inspections`
**Add Columns:**
```sql
ALTER TABLE inspections
ADD COLUMN IF NOT EXISTS inspection_fee_kobo BIGINT NOT NULL DEFAULT 500000 CHECK (inspection_fee_kobo >= 0),
ADD COLUMN IF NOT EXISTS inspection_fee_paid BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS inspection_fee_payment_ref TEXT,
ADD COLUMN IF NOT EXISTS inspection_fee_paid_at TIMESTAMPTZ;

COMMENT ON COLUMN inspections.inspection_fee_kobo IS 'Video inspection fee in kobo (₦5,000 = 500000 kobo)';
```

### PRIORITY 2: Split Payment Schedule

**Table:** `bookings`
**Add Columns:**
```sql
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS initial_payout_percent INTEGER NOT NULL DEFAULT 60 CHECK (initial_payout_percent > 0 AND initial_payout_percent <= 100),
ADD COLUMN IF NOT EXISTS initial_payout_kobo BIGINT CHECK (initial_payout_kobo >= 0),
ADD COLUMN IF NOT EXISTS initial_payout_released_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS initial_payout_transfer_ref TEXT,
ADD COLUMN IF NOT EXISTS remaining_payout_kobo BIGINT CHECK (remaining_payout_kobo >= 0),
ADD COLUMN IF NOT EXISTS remaining_payout_released_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS remaining_payout_transfer_ref TEXT,
ADD COLUMN IF NOT EXISTS payout_schedule_days INTEGER NOT NULL DEFAULT 3 CHECK (payout_schedule_days >= 0);

COMMENT ON COLUMN bookings.initial_payout_percent IS 'Percentage of total payout released on check-in (default 60%)';
COMMENT ON COLUMN bookings.payout_schedule_days IS 'Days after check-in for remaining payout (default 3 days)';
```

### PRIORITY 3: Bank Account Verification Status

**Table:** `partner_profiles`
**Add Columns:**
```sql
ALTER TABLE partner_profiles
ADD COLUMN IF NOT EXISTS bank_verification_status TEXT NOT NULL DEFAULT 'pending' 
  CHECK (bank_verification_status IN ('pending', 'verified', 'name_mismatch', 'manual_review', 'rejected')),
ADD COLUMN IF NOT EXISTS bank_verification_method TEXT 
  CHECK (bank_verification_method IN ('automatic', 'manual', 'paystack_api')),
ADD COLUMN IF NOT EXISTS bank_verified_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS bank_verification_notes TEXT;

COMMENT ON COLUMN partner_profiles.bank_verification_status IS 'Status of bank account name verification against legal_name/agency_name';
```

---

## Migration File to Create

**File:** `supabase/migrations/20250128_terms_policy_implementation.sql`

**Contents:** Combined SQL for all three priorities above

**Rollback Strategy:**
- All columns added with `IF NOT EXISTS` and defaults
- Safe to run multiple times (idempotent)
- Existing data preserved

---

## Additional Recommendations

### 1. Cancellation Policy Tracking
**Current:** No explicit cancellation reason/timestamp fields
**Suggested Addition:**
```sql
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
ADD COLUMN IF NOT EXISTS cancellation_initiated_by TEXT CHECK (cancellation_initiated_by IN ('customer', 'partner', 'admin', 'system')),
ADD COLUMN IF NOT EXISTS refund_amount_kobo BIGINT CHECK (refund_amount_kobo >= 0),
ADD COLUMN IF NOT EXISTS refund_processed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS refund_reference TEXT;
```

### 2. Contact Details Configuration
**Current:** Hardcoded email/phone in footer
**Future Enhancement:** Store in `system_config` table for easy updates
```sql
-- Add to system_config table if not exists
INSERT INTO system_config (config_key, config_value, updated_at)
VALUES 
  ('contact_email', 'connectshortlet@gmail.com', NOW()),
  ('contact_phone', '+2347078514349', NOW()),
  ('whatsapp_number', '+2347078514349', NOW())
ON CONFLICT (config_key) DO UPDATE 
  SET config_value = EXCLUDED.config_value, updated_at = NOW();
```

---

## Action Items

1. ✅ Create migration file with 3 priority changes
2. ✅ Test migration on Supabase staging (if available)
3. ✅ Run migration in production Supabase
4. ✅ Update TypeScript types in codebase to match new schema
5. ✅ Implement business logic for:
   - Video inspection fee payment flow
   - Split payment release logic
   - Bank verification workflow

---

## Existing Tables Analysis

**Tables Already Supporting Current Features:**
- ✅ `bookings` - Booking flow, payment tracking
- ✅ `availability_reservations` - Calendar blocking (via BookingCalendar component)
- ✅ `private_listings` - Duplicate detection (`duplicate_flag_refs`)
- ✅ `partner_profiles` - Bank account details
- ✅ `customer_profiles` - Saved listings
- ✅ `feature_catalogue` - Feature filtering
- ✅ `reviews` - Property reviews
- ✅ `support_issues` - Issue reporting

**No Critical Missing Tables**

---

## Conclusion

**Required Database Changes: 3 priorities**
1. Inspection fee tracking (2 columns)
2. Split payment schedule (8 columns)
3. Bank verification status (4 columns)

**Total New Columns: 14**
**Tables Affected: 3** (`inspections`, `bookings`, `partner_profiles`)

**Risk Level:** LOW
- All additions are backward-compatible
- Default values provided
- No data deletion or modification
- Idempotent migrations

**Estimated Implementation Time:** 15-20 minutes
- Write migration SQL: 5 min
- Test locally: 5 min
- Run in Supabase: 2 min
- Update TypeScript types: 5 min
