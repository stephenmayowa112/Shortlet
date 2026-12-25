-- ============================================================================
-- Migration: Terms & Conditions Policy Implementation
-- Date: 2025-01-28
-- Purpose: Add database support for new T&C policies:
--   1. Video inspection fees (₦5,000)
--   2. Split payment schedule (60% on check-in, 40% after 3 days)
--   3. Bank account verification status
-- ============================================================================

-- ============================================================================
-- PRIORITY 0: Create inspections table if it doesn't exist
-- ============================================================================

CREATE TABLE IF NOT EXISTS inspections (
  inspection_id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  listing_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_contact TEXT NOT NULL,
  inspection_type TEXT NOT NULL CHECK (inspection_type IN ('physical', 'video')),
  inspection_status TEXT NOT NULL CHECK (inspection_status IN ('requested', 'scheduled', 'completed', 'cancelled')),
  scheduled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- PRIORITY 1: Video Inspection Fee Tracking
-- ============================================================================

-- Add inspection fee columns to inspections table
ALTER TABLE inspections
ADD COLUMN IF NOT EXISTS inspection_fee_kobo BIGINT NOT NULL DEFAULT 500000 CHECK (inspection_fee_kobo >= 0),
ADD COLUMN IF NOT EXISTS inspection_fee_paid BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS inspection_fee_payment_ref TEXT,
ADD COLUMN IF NOT EXISTS inspection_fee_paid_at TIMESTAMPTZ;

-- Add comments for documentation
COMMENT ON COLUMN inspections.inspection_fee_kobo IS 'Video inspection fee in kobo (₦5,000 = 500000 kobo, free physical inspection = 0)';
COMMENT ON COLUMN inspections.inspection_fee_paid IS 'Whether the video inspection fee has been paid';
COMMENT ON COLUMN inspections.inspection_fee_payment_ref IS 'Paystack or payment reference for inspection fee';
COMMENT ON COLUMN inspections.inspection_fee_paid_at IS 'Timestamp when inspection fee was paid';

-- ============================================================================
-- PRIORITY 2: Split Payment Schedule
-- ============================================================================

-- Add split payment columns to bookings table
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS initial_payout_percent INTEGER NOT NULL DEFAULT 60 CHECK (initial_payout_percent > 0 AND initial_payout_percent <= 100),
ADD COLUMN IF NOT EXISTS initial_payout_kobo BIGINT CHECK (initial_payout_kobo >= 0),
ADD COLUMN IF NOT EXISTS initial_payout_released_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS initial_payout_transfer_ref TEXT,
ADD COLUMN IF NOT EXISTS remaining_payout_kobo BIGINT CHECK (remaining_payout_kobo >= 0),
ADD COLUMN IF NOT EXISTS remaining_payout_released_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS remaining_payout_transfer_ref TEXT,
ADD COLUMN IF NOT EXISTS payout_schedule_days INTEGER NOT NULL DEFAULT 3 CHECK (payout_schedule_days >= 0);

-- Add comments for documentation
COMMENT ON COLUMN bookings.initial_payout_percent IS 'Percentage of total payout released on check-in (default 60% per T&C Section 3)';
COMMENT ON COLUMN bookings.initial_payout_kobo IS 'Amount released to partner on check-in confirmation';
COMMENT ON COLUMN bookings.initial_payout_released_at IS 'Timestamp when initial payout was released';
COMMENT ON COLUMN bookings.initial_payout_transfer_ref IS 'Paystack transfer reference for initial payout';
COMMENT ON COLUMN bookings.remaining_payout_kobo IS 'Amount released to partner after payout_schedule_days';
COMMENT ON COLUMN bookings.remaining_payout_released_at IS 'Timestamp when remaining payout was released';
COMMENT ON COLUMN bookings.remaining_payout_transfer_ref IS 'Paystack transfer reference for remaining payout';
COMMENT ON COLUMN bookings.payout_schedule_days IS 'Days after check-in for remaining payout (default 3 days per T&C Section 3)';

-- ============================================================================
-- PRIORITY 3: Bank Account Verification Status
-- ============================================================================

-- Add bank verification columns to partner_profiles table
ALTER TABLE partner_profiles
ADD COLUMN IF NOT EXISTS bank_verification_status TEXT NOT NULL DEFAULT 'pending' 
  CHECK (bank_verification_status IN ('pending', 'verified', 'name_mismatch', 'manual_review', 'rejected')),
ADD COLUMN IF NOT EXISTS bank_verification_method TEXT 
  CHECK (bank_verification_method IN ('automatic', 'manual', 'paystack_api', NULL)),
ADD COLUMN IF NOT EXISTS bank_verified_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS bank_verification_notes TEXT;

-- Add comments for documentation
COMMENT ON COLUMN partner_profiles.bank_verification_status IS 'Status of bank account name verification against legal_name/agency_name per T&C Section 5';
COMMENT ON COLUMN partner_profiles.bank_verification_method IS 'How bank account was verified (automatic, manual, or paystack_api)';
COMMENT ON COLUMN partner_profiles.bank_verified_at IS 'Timestamp when bank account was verified';
COMMENT ON COLUMN partner_profiles.bank_verification_notes IS 'Admin notes about bank verification status';

-- ============================================================================
-- BONUS: Cancellation Policy Tracking (from T&C Section 4)
-- ============================================================================

-- Add cancellation tracking columns to bookings table
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
ADD COLUMN IF NOT EXISTS cancellation_initiated_by TEXT 
  CHECK (cancellation_initiated_by IN ('customer', 'partner', 'admin', 'system', NULL)),
ADD COLUMN IF NOT EXISTS refund_amount_kobo BIGINT CHECK (refund_amount_kobo >= 0 OR refund_amount_kobo IS NULL),
ADD COLUMN IF NOT EXISTS refund_processed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS refund_reference TEXT;

-- Add comments for documentation
COMMENT ON COLUMN bookings.cancelled_at IS 'Timestamp when booking was cancelled';
COMMENT ON COLUMN bookings.cancellation_reason IS 'Reason for cancellation (free text)';
COMMENT ON COLUMN bookings.cancellation_initiated_by IS 'Who initiated the cancellation';
COMMENT ON COLUMN bookings.refund_amount_kobo IS 'Refund amount per T&C Section 4 policy (48hrs=100%, 24-48hrs=50%, <24hrs=0%)';
COMMENT ON COLUMN bookings.refund_processed_at IS 'Timestamp when refund was processed';
COMMENT ON COLUMN bookings.refund_reference IS 'Paystack or payment reference for refund transaction';

-- ============================================================================
-- OPTIONAL: System Configuration for Contact Details
-- ============================================================================

-- Update system config with current contact details (if system_config table exists)
DO $$
BEGIN
  -- Check if system_config table exists and what columns it has
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_config') THEN
    -- Try to insert with common column name variations
    BEGIN
      -- Attempt 1: Try with config_value column
      IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'system_config' AND column_name = 'config_value') THEN
        INSERT INTO system_config (config_key, config_value, updated_at)
        VALUES 
          ('contact_email', 'connectshortlet@gmail.com', NOW()),
          ('contact_phone', '+2347078514349', NOW()),
          ('whatsapp_number', '+2347078514349', NOW())
        ON CONFLICT (config_key) DO UPDATE 
          SET config_value = EXCLUDED.config_value, updated_at = NOW();
      -- Attempt 2: Try with value column
      ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'system_config' AND column_name = 'value') THEN
        INSERT INTO system_config (config_key, value, updated_at)
        VALUES 
          ('contact_email', 'connectshortlet@gmail.com', NOW()),
          ('contact_phone', '+2347078514349', NOW()),
          ('whatsapp_number', '+2347078514349', NOW())
        ON CONFLICT (config_key) DO UPDATE 
          SET value = EXCLUDED.value, updated_at = NOW();
      -- Attempt 3: Try with setting_value column
      ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'system_config' AND column_name = 'setting_value') THEN
        INSERT INTO system_config (config_key, setting_value, updated_at)
        VALUES 
          ('contact_email', 'connectshortlet@gmail.com', NOW()),
          ('contact_phone', '+2347078514349', NOW()),
          ('whatsapp_number', '+2347078514349', NOW())
        ON CONFLICT (config_key) DO UPDATE 
          SET setting_value = EXCLUDED.setting_value, updated_at = NOW();
      ELSE
        -- Skip if no matching column found
        RAISE NOTICE 'system_config table exists but column structure unknown - skipping contact details update';
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- Silently skip if any error occurs
      RAISE NOTICE 'Could not update system_config - skipping';
    END;
  END IF;
END $$;

-- ============================================================================
-- Migration Complete
-- ============================================================================

-- Summary of changes:
-- - inspections: 4 new columns (inspection_fee_kobo, inspection_fee_paid, inspection_fee_payment_ref, inspection_fee_paid_at)
-- - bookings: 14 new columns (8 for split payments, 6 for cancellation tracking)
-- - partner_profiles: 4 new columns (bank_verification_status, bank_verification_method, bank_verified_at, bank_verification_notes)
-- Total: 22 new columns across 3 tables
-- All changes are backward-compatible with default values
