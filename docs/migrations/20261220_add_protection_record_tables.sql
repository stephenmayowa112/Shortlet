-- Add protection-system persistence to an existing Shortlet Connect database.
-- Safe to apply after the original docs/schema.sql has been run.
BEGIN;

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

ALTER TABLE compensation_records
  ADD COLUMN IF NOT EXISTS guest_inconvenience_kobo BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS agent_inconvenience_kobo BIGINT NOT NULL DEFAULT 0;

ALTER TABLE compensation_records
  DROP CONSTRAINT IF EXISTS compensation_records_total_compensation_kobo_check,
  DROP CONSTRAINT IF EXISTS compensation_records_total_matches_components,
  ADD CONSTRAINT compensation_records_total_matches_components CHECK (
    total_compensation_kobo > 0
    AND total_compensation_kobo = guest_refund_kobo + guest_inconvenience_kobo
      + agent_compensation_kobo + agent_inconvenience_kobo
  );

ALTER TABLE compensation_records
  DROP CONSTRAINT IF EXISTS compensation_records_guest_inconvenience_kobo_check,
  DROP CONSTRAINT IF EXISTS compensation_records_agent_inconvenience_kobo_check,
  ADD CONSTRAINT compensation_records_guest_inconvenience_kobo_check
    CHECK (guest_inconvenience_kobo >= 0),
  ADD CONSTRAINT compensation_records_agent_inconvenience_kobo_check
    CHECK (agent_inconvenience_kobo >= 0);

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

ALTER TABLE partner_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE compensation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;

COMMIT;
