-- ============================================================================
-- Shortlet Connect V1 — Production PostgreSQL / Supabase Migration Schema
-- Covers all 19 collections, atomic double-booking locks (EXCLUDE USING gist),
-- integer-kobo ledger checks, append-only immutability triggers, and RLS.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Users & Roles
CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('customer', 'partner', 'operational_admin', 'super_admin')),
  status TEXT NOT NULL CHECK (status IN ('active', 'pending_review', 'suspended', 'deactivated')),
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  mfa_enforced BOOLEAN NOT NULL DEFAULT FALSE,
  totp_secret_enc TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Partner Verification Profiles
CREATE TABLE IF NOT EXISTS partner_profiles (
  partner_uid TEXT PRIMARY KEY REFERENCES users(uid),
  display_name TEXT NOT NULL,
  business_type TEXT NOT NULL CHECK (business_type IN ('agent', 'owner', 'manager')),
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('pending', 'approved', 'rejected', 'suspended')),
  channel_verified BOOLEAN NOT NULL DEFAULT FALSE,
  bank_code TEXT NOT NULL CHECK (char_length(bank_code) BETWEEN 2 AND 16),
  bank_name TEXT NOT NULL CHECK (char_length(bank_name) BETWEEN 2 AND 140),
  account_number CHAR(10) NOT NULL CHECK (account_number ~ '^[0-9]{10}$'),
  account_name TEXT NOT NULL CHECK (char_length(account_name) BETWEEN 2 AND 140),
  paystack_recipient_code TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Private Encrypted Partner Identity Documents
CREATE TABLE IF NOT EXISTS identity_documents (
  doc_id TEXT PRIMARY KEY,
  partner_uid TEXT NOT NULL REFERENCES users(uid),
  id_type TEXT NOT NULL CHECK (id_type IN ('nin_slip', 'international_passport', 'drivers_licence', 'pvc')),
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'application/pdf')),
  byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 5242880),
  encrypted_storage_key TEXT NOT NULL UNIQUE,
  iv_hex TEXT NOT NULL,
  auth_tag_hex TEXT NOT NULL,
  retain_until TIMESTAMPTZ NOT NULL,
  deleted_at TIMESTAMPTZ,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Verified Customer Profiles
CREATE TABLE IF NOT EXISTS customer_profiles (
  contact_hash TEXT PRIMARY KEY,
  verified_contact TEXT NOT NULL UNIQUE,
  saved_listing_ids TEXT[] NOT NULL DEFAULT '{}',
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Feature Catalogue
CREATE TABLE IF NOT EXISTS feature_catalogue (
  feature_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  feature_group TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  synonyms TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Private Operational Listings
CREATE TABLE IF NOT EXISTS private_listings (
  listing_id TEXT PRIMARY KEY,
  partner_uid TEXT NOT NULL REFERENCES users(uid),
  category TEXT NOT NULL CHECK (category IN ('apartment', 'car', 'boat')),
  status TEXT NOT NULL CHECK (status IN ('draft', 'pending_review', 'approved', 'rejected', 'suspended')),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  city TEXT NOT NULL,
  area TEXT NOT NULL,
  safe_street_label TEXT,
  rate_kobo BIGINT NOT NULL CHECK (rate_kobo > 0),
  caution_fee_kobo BIGINT NOT NULL DEFAULT 0 CHECK (caution_fee_kobo >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  specs JSONB NOT NULL DEFAULT '{}',
  rules JSONB NOT NULL DEFAULT '{}',
  feature_ids TEXT[] NOT NULL DEFAULT '{}',
  watermarked_photos TEXT[] NOT NULL DEFAULT '{}',
  original_introducer_uid TEXT REFERENCES users(uid),
  duplicate_flag_refs TEXT[] NOT NULL DEFAULT '{}',
  verified_property_badge BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Public Listings (Approved only, zero private addresses/contacts)
CREATE TABLE IF NOT EXISTS public_listings (
  listing_id TEXT PRIMARY KEY REFERENCES private_listings(listing_id),
  category TEXT NOT NULL CHECK (category IN ('apartment', 'car', 'boat')),
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status = 'approved'),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  city TEXT NOT NULL,
  area TEXT NOT NULL,
  safe_street_label TEXT,
  rate_kobo BIGINT NOT NULL CHECK (rate_kobo > 0),
  rental_basis TEXT NOT NULL,
  caution_fee_kobo BIGINT NOT NULL DEFAULT 0 CHECK (caution_fee_kobo >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  originator_display_name TEXT NOT NULL,
  verified_property_badge BOOLEAN NOT NULL DEFAULT FALSE,
  specs JSONB NOT NULL DEFAULT '{}',
  rules JSONB NOT NULL DEFAULT '{}',
  feature_ids TEXT[] NOT NULL DEFAULT '{}',
  watermarked_photos TEXT[] NOT NULL DEFAULT '{}',
  average_rating NUMERIC(3, 2),
  review_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Super Admin-Only Listing Owner Secrets
CREATE TABLE IF NOT EXISTS listing_owner_secrets (
  listing_id TEXT PRIMARY KEY REFERENCES private_listings(listing_id),
  exact_building_number TEXT,
  exact_street_address TEXT,
  legal_owner_name TEXT,
  legal_owner_phone TEXT,
  legal_owner_email TEXT,
  property_manager_phone TEXT,
  authority_evidence_ref TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Bookings
CREATE TABLE IF NOT EXISTS bookings (
  booking_ref TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES private_listings(listing_id),
  listing_title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('apartment', 'car', 'boat')),
  customer_name TEXT NOT NULL,
  customer_contact TEXT NOT NULL,
  partner_uid TEXT REFERENCES users(uid),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  units INTEGER NOT NULL CHECK (units > 0),
  status TEXT NOT NULL,
  rental_principal_kobo BIGINT NOT NULL CHECK (rental_principal_kobo >= 0),
  service_charge_kobo BIGINT NOT NULL CHECK (service_charge_kobo >= 0),
  caution_fee_kobo BIGINT NOT NULL CHECK (caution_fee_kobo >= 0),
  extras_kobo BIGINT NOT NULL DEFAULT 0 CHECK (extras_kobo >= 0),
  customer_total_kobo BIGINT NOT NULL CHECK (customer_total_kobo > 0),
  currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  payment_verified BOOLEAN NOT NULL DEFAULT FALSE,
  paystack_reference TEXT,
  hold_expires_at TIMESTAMPTZ,
  checked_in_at TIMESTAMPTZ,
  auto_checked_in BOOLEAN NOT NULL DEFAULT FALSE,
  issue_window_closes_at TIMESTAMPTZ,
  payout_status TEXT NOT NULL DEFAULT 'pending' CHECK (payout_status IN ('pending', 'held_dispute', 'ready_for_payout', 'released')),
  payout_released_at TIMESTAMPTZ,
  payout_transfer_ref TEXT,
  payout_approver_uid TEXT REFERENCES users(uid),
  caution_deposit_status TEXT NOT NULL,
  status_history JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_at > start_at)
);

-- 10. Atomic Double-Booking Prevention (Half-Open TSTZRANGE EXCLUDE USING gist)
CREATE TABLE IF NOT EXISTS availability_reservations (
  id BIGSERIAL PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES private_listings(listing_id),
  booking_ref TEXT NOT NULL REFERENCES bookings(booking_ref),
  hold_type TEXT NOT NULL CHECK (hold_type IN ('hold', 'confirmed')),
  reserved_range TSTZRANGE NOT NULL,
  expires_at TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (lower(reserved_range) < upper(reserved_range)),
  CONSTRAINT no_overlapping_active_reservations
    EXCLUDE USING gist (
      listing_id WITH =,
      reserved_range WITH &&
    ) WHERE (active = TRUE)
);

-- 11. Payments (Strict 1:1 Reference Binding)
CREATE TABLE IF NOT EXISTS payments (
  payment_reference TEXT PRIMARY KEY,
  booking_ref TEXT NOT NULL UNIQUE REFERENCES bookings(booking_ref),
  expected_amount_kobo BIGINT NOT NULL CHECK (expected_amount_kobo > 0),
  paid_amount_kobo BIGINT,
  currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  status TEXT NOT NULL CHECK (status IN (
    'initialized', 'verified', 'failed', 'underpaid_review', 'overpaid_review', 'late_payment_review'
  )),
  gateway_event_ids TEXT[] NOT NULL DEFAULT '{}',
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Customer-Safe Receipts (Zero internal splits)
CREATE TABLE IF NOT EXISTS receipts (
  receipt_id TEXT PRIMARY KEY,
  booking_ref TEXT NOT NULL REFERENCES bookings(booking_ref),
  customer_contact TEXT NOT NULL,
  paystack_reference TEXT NOT NULL,
  customer_total_kobo BIGINT NOT NULL CHECK (customer_total_kobo > 0),
  currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Append-Only Integer-Kobo Ledger Entries
CREATE TABLE IF NOT EXISTS ledger_entries (
  entry_id TEXT PRIMARY KEY,
  booking_ref TEXT NOT NULL REFERENCES bookings(booking_ref),
  category TEXT NOT NULL CHECK (category IN (
    'rental_principal',
    'service_charge_gross',
    'coordinating_admin_allocation',
    'founder_allocation',
    'ads_ops_allocation',
    'caution_deposit_liability',
    'caution_refund_payout',
    'partner_rental_payout',
    'reversal_adjustment'
  )),
  amount_kobo BIGINT NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  settlement_status TEXT NOT NULL,
  coordinating_admin_uid TEXT,
  partner_uid TEXT,
  paystack_reference TEXT,
  reverses_entry_id TEXT REFERENCES ledger_entries(entry_id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (category = 'reversal_adjustment' AND reverses_entry_id IS NOT NULL)
    OR (category <> 'reversal_adjustment' AND amount_kobo >= 0)
  )
);

-- 14. WhatsApp / Enquiry Tickets
CREATE TABLE IF NOT EXISTS enquiry_tickets (
  ticket_ref TEXT PRIMARY KEY,
  listing_id TEXT,
  listing_title TEXT,
  customer_contact TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  assigned_admin_uid TEXT NOT NULL REFERENCES users(uid),
  status TEXT NOT NULL,
  last_message_text TEXT NOT NULL,
  internal_notes TEXT NOT NULL DEFAULT '',
  messages JSONB NOT NULL DEFAULT '[]',
  provider_message_ids TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Live Video Inspections
CREATE TABLE IF NOT EXISTS live_inspections (
  inspection_ref TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES private_listings(listing_id),
  customer_contact TEXT NOT NULL,
  assigned_admin_uid TEXT REFERENCES users(uid),
  scheduled_at TIMESTAMPTZ,
  meeting_url TEXT,
  participants JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL,
  outcome_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Apartment-Only Reviews (1 per completed booking)
CREATE TABLE IF NOT EXISTS apartment_reviews (
  review_id TEXT PRIMARY KEY,
  booking_ref TEXT NOT NULL UNIQUE REFERENCES bookings(booking_ref),
  listing_id TEXT NOT NULL REFERENCES private_listings(listing_id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  moderation_status TEXT NOT NULL CHECK (moderation_status IN ('pending', 'published', 'removed')),
  moderation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Booking-Linked Support Issues
CREATE TABLE IF NOT EXISTS support_issues (
  issue_id TEXT PRIMARY KEY,
  booking_ref TEXT NOT NULL REFERENCES bookings(booking_ref),
  reported_by_uid TEXT,
  escalated_to_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL,
  summary TEXT NOT NULL,
  resolution_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. Append-Only Immutable Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  log_id TEXT PRIMARY KEY,
  actor_uid TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  after_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. System Configuration (Single Row 'default')
CREATE TABLE IF NOT EXISTS system_config (
  config_key TEXT PRIMARY KEY DEFAULT 'default',
  operational_admin_cap INTEGER NOT NULL DEFAULT 5,
  service_charge_unit_kobo BIGINT NOT NULL DEFAULT 3000000,
  admin_split_kobo BIGINT NOT NULL DEFAULT 1000000,
  founder_split_kobo BIGINT NOT NULL DEFAULT 1000000,
  ads_ops_split_kobo BIGINT NOT NULL DEFAULT 1000000,
  car_partial_day_cutoff_hours INTEGER NOT NULL DEFAULT 24,
  identity_doc_retention_days INTEGER NOT NULL DEFAULT 90,
  official_whatsapp_number TEXT NOT NULL DEFAULT '2348090001234',
  video_watermark_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (admin_split_kobo + founder_split_kobo + ads_ops_split_kobo = service_charge_unit_kobo)
);

-- Append-Only Triggers for Financial & Security Audit Integrity
CREATE OR REPLACE FUNCTION reject_append_only_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Table % is strictly append-only; % is prohibited.', TG_TABLE_NAME, TG_OP;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ledger_immutable ON ledger_entries;
CREATE TRIGGER trg_ledger_immutable
  BEFORE UPDATE OR DELETE ON ledger_entries
  FOR EACH ROW EXECUTE FUNCTION reject_append_only_mutation();

DROP TRIGGER IF EXISTS trg_audit_immutable ON audit_logs;
CREATE TRIGGER trg_audit_immutable
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION reject_append_only_mutation();

-- Baseline Row-Level Security (RLS) Enablement
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_owner_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiry_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE apartment_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_listings_read ON public_listings;
CREATE POLICY public_listings_read ON public_listings
  FOR SELECT USING (status = 'approved');

DROP POLICY IF EXISTS published_reviews_read ON apartment_reviews;
CREATE POLICY published_reviews_read ON apartment_reviews
  FOR SELECT USING (moderation_status = 'published');
