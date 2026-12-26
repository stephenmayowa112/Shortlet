-- ============================================================================
-- Shortlet Connect V1 — Production PostgreSQL / Supabase Migration Schema
-- Covers application persistence, atomic double-booking locks (EXCLUDE USING gist),
-- integer-kobo ledger checks, append-only immutability triggers, and RLS.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Users & Roles
CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('guest', 'customer', 'partner', 'operational_admin', 'super_admin')),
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
  verification_status TEXT NOT NULL CHECK (verification_status IN ('pending', 'pending_review', 'more_info_requested', 'approved', 'rejected', 'suspended')),
  legal_name TEXT NOT NULL,
  agency_name TEXT,
  display_attribution TEXT NOT NULL,
  id_type TEXT NOT NULL CHECK (id_type IN ('nin_slip', 'international_passport', 'drivers_licence', 'pvc')),
  private_id_doc_ref TEXT NOT NULL,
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
  status TEXT NOT NULL CHECK (status IN ('draft', 'pending_review', 'approved', 'changes_requested', 'rejected', 'suspended')),
  originator_display_name TEXT NOT NULL,
  designated_agent_uid TEXT REFERENCES users(uid),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  city TEXT NOT NULL,
  area TEXT NOT NULL,
  safe_street_label TEXT,
  rate_kobo BIGINT NOT NULL CHECK (rate_kobo > 0),
  caution_fee_kobo BIGINT NOT NULL DEFAULT 0 CHECK (caution_fee_kobo >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  rental_basis TEXT NOT NULL,
  specs JSONB NOT NULL DEFAULT '{}',
  rules JSONB NOT NULL DEFAULT '{}',
  feature_ids TEXT[] NOT NULL DEFAULT '{}',
  watermarked_photos TEXT[] NOT NULL DEFAULT '{}',
  private_original_media_refs TEXT[] NOT NULL DEFAULT '{}',
  watermarked_video_url TEXT,
  vehicle_or_vessel_identifier TEXT,
  authority_evidence_note TEXT,
  ownership_claim_status TEXT CHECK (ownership_claim_status IN ('none', 'claim_pending', 'verified_owner_assigned', 'rejected')),
  original_introducer_uid TEXT REFERENCES users(uid),
  duplicate_flag_refs TEXT[] NOT NULL DEFAULT '{}',
  verified_property_badge BOOLEAN NOT NULL DEFAULT FALSE,
  average_rating NUMERIC(3, 2),
  review_count INTEGER NOT NULL DEFAULT 0,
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
  watermarked_video_url TEXT,
  originator_partner_uid TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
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
  customer_uid TEXT,
  assigned_admin_uid TEXT,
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
  caution_deduction_kobo BIGINT CHECK (caution_deduction_kobo IS NULL OR caution_deduction_kobo >= 0),
  caution_refund_ref TEXT,
  caution_approver_uid TEXT REFERENCES users(uid),
  status_history JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_at > start_at)
);

-- 10. Atomic Double-Booking Prevention (Half-Open TSTZRANGE EXCLUDE USING gist)
CREATE TABLE IF NOT EXISTS availability_reservations (
  id BIGSERIAL PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES private_listings(listing_id),
  -- The API acquires the hold before persisting its booking row.
  booking_ref TEXT NOT NULL,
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
  paid_amount_kobo BIGINT CHECK (paid_amount_kobo IS NULL OR paid_amount_kobo >= 0),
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
  assigned_admin_name TEXT,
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
  listing_id TEXT NOT NULL REFERENCES private_listings(listing_id),
  reported_by_uid TEXT,
  reported_by_role TEXT,
  assigned_admin_uid TEXT REFERENCES users(uid),
  severity TEXT NOT NULL DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high', 'escalated_super_admin')),
  escalated_to_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL,
  summary TEXT NOT NULL,
  resolution_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. Partner Violations
CREATE TABLE IF NOT EXISTS partner_violations (
  violation_id TEXT PRIMARY KEY,
  partner_uid TEXT NOT NULL REFERENCES users(uid),
  partner_display_name TEXT NOT NULL,
  violation_type TEXT NOT NULL CHECK (violation_type IN (
    'double_booking_breach', 'fake_listing', 'misrepresentation', 'no_show',
    'property_damage_dispute', 'harassment', 'payment_fraud', 'policy_violation'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('minor', 'major', 'critical')),
  booking_ref TEXT REFERENCES bookings(booking_ref),
  listing_id TEXT REFERENCES private_listings(listing_id),
  description TEXT NOT NULL,
  evidence TEXT[] NOT NULL DEFAULT '{}',
  reported_by TEXT NOT NULL,
  reported_by_role TEXT NOT NULL CHECK (reported_by_role IN (
    'guest', 'customer', 'partner', 'operational_admin', 'super_admin', 'system'
  )),
  status TEXT NOT NULL CHECK (status IN (
    'pending', 'under_investigation', 'confirmed', 'dismissed', 'appealed'
  )),
  investigation_notes TEXT,
  investigated_by TEXT,
  consequence_applied TEXT NOT NULL CHECK (consequence_applied IN (
    'warning', 'listing_removal', '14_day_suspension', '30_day_suspension',
    '90_day_suspension', 'permanent_ban', 'police_referral', 'none'
  )),
  consequence_reason TEXT,
  suspension_start TIMESTAMPTZ,
  suspension_end TIMESTAMPTZ,
  appeal_submitted_at TIMESTAMPTZ,
  appeal_reason TEXT,
  appeal_decision TEXT CHECK (appeal_decision IS NULL OR appeal_decision IN ('upheld', 'overturned', 'reduced')),
  appeal_resolved_at TIMESTAMPTZ,
  appeal_resolved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  resolved_by TEXT,
  CHECK (suspension_end IS NULL OR suspension_start IS NULL OR suspension_end > suspension_start)
);

-- 19. Compensation Records (integer kobo only)
CREATE TABLE IF NOT EXISTS compensation_records (
  compensation_id TEXT PRIMARY KEY,
  booking_ref TEXT NOT NULL REFERENCES bookings(booking_ref),
  reason TEXT NOT NULL CHECK (reason IN (
    'owner_double_booking', 'fake_listing', 'major_misrepresentation', 'no_show',
    'platform_failure', 'property_damage_refund', 'service_failure'
  )),
  affected_party TEXT NOT NULL CHECK (affected_party IN ('guest', 'agent', 'both')),
  guest_uid TEXT,
  agent_uid TEXT,
  owner_uid TEXT,
  guest_refund_kobo BIGINT NOT NULL CHECK (guest_refund_kobo >= 0),
  guest_inconvenience_kobo BIGINT NOT NULL DEFAULT 0 CHECK (guest_inconvenience_kobo >= 0),
  agent_compensation_kobo BIGINT NOT NULL CHECK (agent_compensation_kobo >= 0),
  agent_inconvenience_kobo BIGINT NOT NULL DEFAULT 0 CHECK (agent_inconvenience_kobo >= 0),
  total_compensation_kobo BIGINT NOT NULL,
  CONSTRAINT compensation_records_total_matches_components CHECK (
    total_compensation_kobo > 0
    AND total_compensation_kobo = guest_refund_kobo + guest_inconvenience_kobo
      + agent_compensation_kobo + agent_inconvenience_kobo
  ),
  currency CHAR(3) NOT NULL DEFAULT 'NGN' CHECK (currency = 'NGN'),
  status TEXT NOT NULL CHECK (status IN ('proposed', 'approved', 'executed', 'rejected')),
  proposed_by TEXT NOT NULL,
  proposed_at TIMESTAMPTZ NOT NULL,
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  executed_at TIMESTAMPTZ,
  paystack_transfer_ref TEXT,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. Dispute Cases
CREATE TABLE IF NOT EXISTS disputes (
  dispute_id TEXT PRIMARY KEY,
  booking_ref TEXT NOT NULL REFERENCES bookings(booking_ref),
  listing_id TEXT NOT NULL REFERENCES private_listings(listing_id),
  dispute_type TEXT NOT NULL CHECK (dispute_type IN (
    'booking_cancellation', 'property_condition', 'amenity_mismatch',
    'pricing_dispute', 'damage_claim', 'access_denied', 'refund_request', 'service_quality'
  )),
  initiated_by TEXT NOT NULL,
  initiated_by_role TEXT NOT NULL CHECK (initiated_by_role IN ('customer', 'partner')),
  respondent_uid TEXT NOT NULL,
  respondent_role TEXT NOT NULL CHECK (respondent_role IN ('partner', 'customer')),
  summary TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN (
    'submitted', 'evidence_collection', 'under_investigation', 'awaiting_decision',
    'resolved', 'escalated', 'closed'
  )),
  priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  assigned_investigator_uid TEXT,
  evidence JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(evidence) = 'array'),
  evidence_deadline TIMESTAMPTZ,
  resolution_deadline TIMESTAMPTZ,
  investigation_notes TEXT,
  recommended_resolution TEXT CHECK (recommended_resolution IS NULL OR recommended_resolution IN (
    'guest_favor_full_refund', 'guest_favor_partial_refund', 'owner_favor_no_refund',
    'owner_favor_damage_compensation', 'mutual_settlement', 'no_fault_found'
  )),
  final_resolution TEXT CHECK (final_resolution IS NULL OR final_resolution IN (
    'guest_favor_full_refund', 'guest_favor_partial_refund', 'owner_favor_no_refund',
    'owner_favor_damage_compensation', 'mutual_settlement', 'no_fault_found'
  )),
  resolution_reason TEXT,
  compensation_id TEXT REFERENCES compensation_records(compensation_id),
  escalated_to_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  escalation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  resolved_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_partner_violations_partner_created
  ON partner_violations (partner_uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_compensation_records_booking_created
  ON compensation_records (booking_ref, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_disputes_booking_created
  ON disputes (booking_ref, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_disputes_status_created
  ON disputes (status, created_at DESC);

-- 21. Append-Only Immutable Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  log_id TEXT PRIMARY KEY,
  actor_uid TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  before_summary TEXT,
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
  round_robin_enabled BOOLEAN NOT NULL DEFAULT TRUE,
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
ALTER TABLE partner_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE compensation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_listings_read ON public_listings;
CREATE POLICY public_listings_read ON public_listings
  FOR SELECT USING (status = 'approved');

DROP POLICY IF EXISTS published_reviews_read ON apartment_reviews;
CREATE POLICY published_reviews_read ON apartment_reviews
  FOR SELECT USING (moderation_status = 'published');

-- Transactional repository operations. The Supabase service-role key is used
-- only by the Next.js server; clients must never receive it.
CREATE OR REPLACE FUNCTION shortlet_acquire_booking_slots(
  p_listing_id TEXT,
  p_booking_ref TEXT,
  p_hold_type TEXT,
  p_range_start TIMESTAMPTZ,
  p_range_end TIMESTAMPTZ,
  p_expires_at TIMESTAMPTZ,
  p_now TIMESTAMPTZ,
  p_conflicting_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  requested_range TSTZRANGE := tstzrange(p_range_start, p_range_end, '[)');
BEGIN
  UPDATE availability_reservations
  SET active = FALSE
  WHERE listing_id = p_listing_id
    AND active
    AND hold_type = 'hold'
    AND expires_at <= p_now
    AND reserved_range && requested_range;

  UPDATE availability_reservations
  SET active = FALSE
  WHERE listing_id = p_listing_id
    AND booking_ref = p_booking_ref
    AND active
    AND reserved_range && requested_range;

  BEGIN
    INSERT INTO availability_reservations (
      listing_id, booking_ref, hold_type, reserved_range, expires_at, active, created_at
    )
    VALUES (
      p_listing_id, p_booking_ref, p_hold_type, requested_range,
      CASE WHEN p_hold_type = 'hold' THEN p_expires_at ELSE NULL END,
      TRUE, p_now
    );
  EXCEPTION WHEN exclusion_violation THEN
    RETURN jsonb_build_object(
      'ok', FALSE,
      'conflictingKey', p_conflicting_key,
      'reason', 'Inventory range is already held or confirmed.'
    );
  END;

  RETURN jsonb_build_object('ok', TRUE);
END;
$$;

CREATE OR REPLACE FUNCTION shortlet_confirm_booking_after_payment(
  p_booking_ref TEXT,
  p_listing_id TEXT,
  p_range_start TIMESTAMPTZ,
  p_range_end TIMESTAMPTZ,
  p_payment_reference TEXT,
  p_now TIMESTAMPTZ,
  p_audit_log_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  requested_range TSTZRANGE := tstzrange(p_range_start, p_range_end, '[)');
  reservation availability_reservations%ROWTYPE;
  failure_reason TEXT;
BEGIN
  SELECT * INTO reservation
  FROM availability_reservations
  WHERE booking_ref = p_booking_ref
    AND listing_id = p_listing_id
    AND reserved_range = requested_range
    AND active
  FOR UPDATE;

  IF FOUND AND reservation.hold_type = 'confirmed' THEN
    RETURN jsonb_build_object(
      'outcome', 'already_confirmed',
      'reason', 'Booking already confirmed.'
    );
  END IF;

  IF NOT FOUND THEN
    failure_reason := 'Hold expired, was released, or no longer matches the booking range.';
  ELSIF reservation.expires_at IS NOT NULL AND reservation.expires_at <= p_now THEN
    failure_reason := format('Hold expired at %s before payment arrived.', reservation.expires_at);
  ELSE
    UPDATE availability_reservations
    SET hold_type = 'confirmed', expires_at = NULL
    WHERE id = reservation.id;

    UPDATE bookings
    SET status = 'confirmed',
        paystack_reference = p_payment_reference,
        payment_verified = TRUE,
        updated_at = p_now
    WHERE booking_ref = p_booking_ref;

    RETURN jsonb_build_object(
      'outcome', 'confirmed',
      'reason', 'Active hold upgraded to confirmed.'
    );
  END IF;

  UPDATE bookings
  SET status = 'refunded_disputed',
      paystack_reference = p_payment_reference,
      payment_verified = TRUE,
      updated_at = p_now
  WHERE booking_ref = p_booking_ref;

  INSERT INTO audit_logs (
    log_id, actor_uid, actor_role, action, target_type, target_id,
    reason, after_summary, created_at
  )
  VALUES (
    p_audit_log_id, 'system_paystack', 'system',
    'LATE_PAYMENT_MANUAL_REVIEW_REQUIRED', 'booking', p_booking_ref,
    failure_reason || ' Payment ' || p_payment_reference ||
      ' routed to manual review/refund to prevent double sale.',
    'status=refunded_disputed, paymentReference=' || p_payment_reference,
    p_now
  );

  RETURN jsonb_build_object(
    'outcome', 'late_payment_manual_review',
    'auditLogId', p_audit_log_id,
    'reason', failure_reason
  );
END;
$$;

CREATE OR REPLACE FUNCTION shortlet_cancel_booking_and_release_slots(
  p_booking_ref TEXT,
  p_listing_id TEXT,
  p_range_start TIMESTAMPTZ,
  p_range_end TIMESTAMPTZ,
  p_reason TEXT,
  p_actor_uid TEXT,
  p_actor_role TEXT,
  p_now TIMESTAMPTZ,
  p_audit_log_id TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  released_count INTEGER;
BEGIN
  UPDATE availability_reservations
  SET active = FALSE
  WHERE booking_ref = p_booking_ref
    AND listing_id = p_listing_id
    AND reserved_range && tstzrange(p_range_start, p_range_end, '[)')
    AND active;
  GET DIAGNOSTICS released_count = ROW_COUNT;

  UPDATE bookings
  SET status = 'cancelled', updated_at = p_now
  WHERE booking_ref = p_booking_ref;

  INSERT INTO audit_logs (
    log_id, actor_uid, actor_role, action, target_type, target_id,
    reason, after_summary, created_at
  )
  VALUES (
    p_audit_log_id, p_actor_uid, p_actor_role,
    'BOOKING_CANCELLED_SLOTS_RELEASED', 'booking', p_booking_ref,
    p_reason, 'releasedSlots=' || released_count, p_now
  );

  RETURN released_count;
END;
$$;

REVOKE ALL ON FUNCTION shortlet_acquire_booking_slots(TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION shortlet_confirm_booking_after_payment(TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION shortlet_cancel_booking_and_release_slots(TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION shortlet_acquire_booking_slots(TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION shortlet_confirm_booking_after_payment(TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TIMESTAMPTZ, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION shortlet_cancel_booking_and_release_slots(TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT) TO service_role;
