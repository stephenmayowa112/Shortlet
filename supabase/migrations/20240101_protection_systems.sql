-- ============================================================================
-- SHORTLET CONNECT PROTECTION SYSTEMS DATABASE SCHEMA
-- ============================================================================
-- DEPRECATED: This is an older, incompatible data model. Do not run it against
-- the current Shortlet Connect schema. Use docs/schema.sql for new projects or
-- docs/migrations/20261220_add_protection_record_tables.sql for existing ones.
-- Purpose: Partner Violation & Suspension, Compensation Policy, Dispute Resolution
-- Created: 2024-01-01
-- Author: Shortlet Connect Development Team
-- ============================================================================

-- ============================================================================
-- TABLE 1: partner_violations
-- Purpose: Track partner violations, warnings, and suspension history
-- ============================================================================
CREATE TABLE IF NOT EXISTS partner_violations (
  -- Primary Key
  violation_id TEXT PRIMARY KEY,
  
  -- Partner Information
  partner_uid TEXT NOT NULL,
  partner_name TEXT NOT NULL,
  partner_type TEXT NOT NULL CHECK (partner_type IN ('property_owner', 'car_owner', 'boat_owner', 'agent')),
  
  -- Violation Details
  violation_type TEXT NOT NULL CHECK (violation_type IN (
    'fake_listing',
    'double_booking',
    'property_mismatch',
    'safety_violation',
    'unprofessional_conduct',
    'contract_breach',
    'payment_fraud',
    'identity_fraud',
    'harassment',
    'other'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('minor', 'moderate', 'major', 'critical')),
  
  -- Context
  booking_ref TEXT,
  listing_id TEXT,
  reported_by_uid TEXT,
  reported_by_role TEXT CHECK (reported_by_role IN ('guest', 'admin', 'system')),
  
  -- Violation Evidence
  description TEXT NOT NULL,
  evidence_urls TEXT[], -- Array of image/video URLs
  witness_statements JSONB, -- Array of {name, contact, statement}
  
  -- Investigation
  investigation_status TEXT NOT NULL DEFAULT 'pending' CHECK (investigation_status IN (
    'pending',
    'under_review',
    'evidence_requested',
    'completed',
    'dismissed'
  )),
  investigated_by_uid TEXT,
  investigation_notes TEXT,
  investigation_completed_at TIMESTAMPTZ,
  
  -- Enforcement Action
  action_taken TEXT CHECK (action_taken IN (
    'warning',
    'temporary_suspension',
    'permanent_ban',
    'financial_penalty',
    'listing_removal',
    'no_action'
  )),
  suspension_start_date TIMESTAMPTZ,
  suspension_end_date TIMESTAMPTZ,
  suspension_days INTEGER,
  financial_penalty_kobo INTEGER DEFAULT 0,
  
  -- Recurrence Tracking
  is_repeat_offense BOOLEAN DEFAULT FALSE,
  previous_violation_count INTEGER DEFAULT 0,
  escalation_level INTEGER DEFAULT 1, -- 1st offense, 2nd offense, etc.
  
  -- Appeal Process
  appeal_status TEXT DEFAULT 'not_appealed' CHECK (appeal_status IN (
    'not_appealed',
    'appeal_pending',
    'appeal_under_review',
    'appeal_approved',
    'appeal_denied'
  )),
  appeal_submitted_at TIMESTAMPTZ,
  appeal_reason TEXT,
  appeal_reviewed_by_uid TEXT,
  appeal_decision_notes TEXT,
  appeal_decided_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes for partner_violations
CREATE INDEX idx_partner_violations_partner_uid ON partner_violations(partner_uid);
CREATE INDEX idx_partner_violations_booking_ref ON partner_violations(booking_ref);
CREATE INDEX idx_partner_violations_listing_id ON partner_violations(listing_id);
CREATE INDEX idx_partner_violations_violation_type ON partner_violations(violation_type);
CREATE INDEX idx_partner_violations_severity ON partner_violations(severity);
CREATE INDEX idx_partner_violations_investigation_status ON partner_violations(investigation_status);
CREATE INDEX idx_partner_violations_created_at ON partner_violations(created_at DESC);
CREATE INDEX idx_partner_violations_partner_status ON partner_violations(partner_uid, investigation_status);

-- Updated timestamp trigger for partner_violations
CREATE OR REPLACE FUNCTION update_partner_violations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_partner_violations_updated_at
  BEFORE UPDATE ON partner_violations
  FOR EACH ROW
  EXECUTE FUNCTION update_partner_violations_updated_at();


-- ============================================================================
-- TABLE 2: compensation_records
-- Purpose: Track compensation requests, approvals, and payments
-- ============================================================================
CREATE TABLE IF NOT EXISTS compensation_records (
  -- Primary Key
  compensation_id TEXT PRIMARY KEY,
  
  -- Claimant Information
  claimant_uid TEXT NOT NULL,
  claimant_name TEXT NOT NULL,
  claimant_role TEXT NOT NULL CHECK (claimant_role IN ('guest', 'property_owner', 'car_owner', 'boat_owner', 'agent')),
  claimant_email TEXT NOT NULL,
  claimant_phone TEXT NOT NULL,
  
  -- Incident Context
  booking_ref TEXT NOT NULL,
  listing_id TEXT,
  listing_title TEXT,
  partner_uid TEXT, -- The at-fault partner
  partner_name TEXT,
  
  -- Compensation Type
  compensation_type TEXT NOT NULL CHECK (compensation_type IN (
    'booking_cancellation',
    'property_unavailable',
    'double_booking_guest',
    'double_booking_owner',
    'property_mismatch',
    'safety_incident',
    'damage_by_guest',
    'damage_by_partner',
    'service_failure',
    'payment_issue',
    'emergency_relocation',
    'other'
  )),
  incident_category TEXT NOT NULL CHECK (incident_category IN (
    'partner_fault',
    'guest_fault',
    'force_majeure',
    'mutual_agreement',
    'system_error'
  )),
  
  -- Claim Details
  incident_date TIMESTAMPTZ NOT NULL,
  incident_description TEXT NOT NULL,
  supporting_documents TEXT[], -- Array of URLs
  witness_contacts JSONB, -- Array of {name, phone, email}
  
  -- Financial Details
  original_booking_amount_kobo INTEGER NOT NULL,
  claimed_amount_kobo INTEGER NOT NULL,
  approved_amount_kobo INTEGER DEFAULT 0,
  actual_paid_amount_kobo INTEGER DEFAULT 0,
  
  -- Breakdown
  compensation_breakdown JSONB, -- {refund: 50000, relocation: 30000, damages: 20000}
  
  -- Processing Status
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN (
    'submitted',
    'under_review',
    'evidence_requested',
    'approved',
    'partially_approved',
    'rejected',
    'paid',
    'appealed'
  )),
  
  -- Review Process
  reviewed_by_uid TEXT,
  review_notes TEXT,
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  
  -- Payment Processing
  payment_method TEXT CHECK (payment_method IN ('bank_transfer', 'paystack_refund', 'manual_cash', 'platform_credit')),
  payment_reference TEXT,
  payment_scheduled_date TIMESTAMPTZ,
  payment_completed_at TIMESTAMPTZ,
  payment_proof_url TEXT,
  
  -- Recovery from At-Fault Party
  recovery_required BOOLEAN DEFAULT FALSE,
  recovery_from_uid TEXT,
  recovery_amount_kobo INTEGER DEFAULT 0,
  recovery_status TEXT DEFAULT 'not_applicable' CHECK (recovery_status IN (
    'not_applicable',
    'pending',
    'in_progress',
    'partial',
    'completed',
    'disputed',
    'written_off'
  )),
  recovery_reference TEXT,
  
  -- Appeal
  appeal_status TEXT DEFAULT 'not_appealed' CHECK (appeal_status IN (
    'not_appealed',
    'appeal_pending',
    'appeal_approved',
    'appeal_denied'
  )),
  appeal_submitted_at TIMESTAMPTZ,
  appeal_reason TEXT,
  appeal_decided_at TIMESTAMPTZ,
  
  -- Related Records
  violation_id TEXT, -- Link to partner_violations if applicable
  dispute_id TEXT, -- Link to dispute_records if applicable
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes for compensation_records
CREATE INDEX idx_compensation_claimant_uid ON compensation_records(claimant_uid);
CREATE INDEX idx_compensation_booking_ref ON compensation_records(booking_ref);
CREATE INDEX idx_compensation_partner_uid ON compensation_records(partner_uid);
CREATE INDEX idx_compensation_status ON compensation_records(status);
CREATE INDEX idx_compensation_type ON compensation_records(compensation_type);
CREATE INDEX idx_compensation_incident_date ON compensation_records(incident_date DESC);
CREATE INDEX idx_compensation_created_at ON compensation_records(created_at DESC);
CREATE INDEX idx_compensation_payment_status ON compensation_records(status, payment_completed_at);

-- Updated timestamp trigger for compensation_records
CREATE OR REPLACE FUNCTION update_compensation_records_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_compensation_records_updated_at
  BEFORE UPDATE ON compensation_records
  FOR EACH ROW
  EXECUTE FUNCTION update_compensation_records_updated_at();


-- ============================================================================
-- TABLE 3: dispute_records
-- Purpose: Track dispute cases between parties
-- ============================================================================
CREATE TABLE IF NOT EXISTS dispute_records (
  -- Primary Key
  dispute_id TEXT PRIMARY KEY,
  
  -- Dispute Parties
  initiator_uid TEXT NOT NULL,
  initiator_name TEXT NOT NULL,
  initiator_role TEXT NOT NULL CHECK (initiator_role IN ('guest', 'property_owner', 'car_owner', 'boat_owner', 'agent', 'admin')),
  
  respondent_uid TEXT NOT NULL,
  respondent_name TEXT NOT NULL,
  respondent_role TEXT NOT NULL CHECK (respondent_role IN ('guest', 'property_owner', 'car_owner', 'boat_owner', 'agent', 'platform')),
  
  -- Booking Context
  booking_ref TEXT NOT NULL,
  listing_id TEXT,
  listing_title TEXT,
  
  -- Dispute Details
  dispute_type TEXT NOT NULL CHECK (dispute_type IN (
    'payment_dispute',
    'property_condition',
    'service_quality',
    'cancellation_dispute',
    'damage_claim',
    'refund_request',
    'contract_breach',
    'safety_concern',
    'fraudulent_activity',
    'other'
  )),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  
  -- Claim
  dispute_description TEXT NOT NULL,
  desired_resolution TEXT NOT NULL,
  claimed_amount_kobo INTEGER DEFAULT 0,
  
  -- Status & Progress
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN (
    'submitted',
    'under_review',
    'evidence_collection',
    'mediation',
    'arbitration',
    'resolved',
    'rejected',
    'escalated',
    'withdrawn'
  )),
  
  -- Assignment
  assigned_mediator_uid TEXT,
  assigned_at TIMESTAMPTZ,
  
  -- Resolution
  resolution_method TEXT CHECK (resolution_method IN ('mediation', 'arbitration', 'mutual_agreement', 'admin_decision', 'legal')),
  resolution_outcome TEXT,
  resolution_details TEXT,
  resolution_date TIMESTAMPTZ,
  
  -- Financial Settlement
  settlement_amount_kobo INTEGER DEFAULT 0,
  settlement_paid_to_uid TEXT,
  settlement_paid_by_uid TEXT,
  settlement_payment_reference TEXT,
  settlement_paid_at TIMESTAMPTZ,
  
  -- Escrow Hold
  escrow_amount_held_kobo INTEGER DEFAULT 0,
  escrow_hold_start_date TIMESTAMPTZ,
  escrow_released_at TIMESTAMPTZ,
  escrow_release_decision TEXT,
  
  -- Communication
  last_response_at TIMESTAMPTZ,
  response_due_at TIMESTAMPTZ,
  total_messages INTEGER DEFAULT 0,
  
  -- Related Records
  violation_id TEXT,
  compensation_id TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes for dispute_records
CREATE INDEX idx_dispute_initiator_uid ON dispute_records(initiator_uid);
CREATE INDEX idx_dispute_respondent_uid ON dispute_records(respondent_uid);
CREATE INDEX idx_dispute_booking_ref ON dispute_records(booking_ref);
CREATE INDEX idx_dispute_status ON dispute_records(status);
CREATE INDEX idx_dispute_type ON dispute_records(dispute_type);
CREATE INDEX idx_dispute_priority ON dispute_records(priority);
CREATE INDEX idx_dispute_assigned_mediator ON dispute_records(assigned_mediator_uid);
CREATE INDEX idx_dispute_created_at ON dispute_records(created_at DESC);
CREATE INDEX idx_dispute_response_due ON dispute_records(response_due_at) WHERE status NOT IN ('resolved', 'rejected', 'withdrawn');

-- Updated timestamp trigger for dispute_records
CREATE OR REPLACE FUNCTION update_dispute_records_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_dispute_records_updated_at
  BEFORE UPDATE ON dispute_records
  FOR EACH ROW
  EXECUTE FUNCTION update_dispute_records_updated_at();


-- ============================================================================
-- TABLE 4: dispute_evidence
-- Purpose: Store evidence submitted for disputes
-- ============================================================================
CREATE TABLE IF NOT EXISTS dispute_evidence (
  -- Primary Key
  evidence_id TEXT PRIMARY KEY,
  
  -- Dispute Reference
  dispute_id TEXT NOT NULL REFERENCES dispute_records(dispute_id) ON DELETE CASCADE,
  
  -- Submitter
  submitted_by_uid TEXT NOT NULL,
  submitted_by_name TEXT NOT NULL,
  submitted_by_role TEXT NOT NULL CHECK (submitted_by_role IN ('initiator', 'respondent', 'witness', 'mediator', 'admin')),
  
  -- Evidence Details
  evidence_type TEXT NOT NULL CHECK (evidence_type IN (
    'photo',
    'video',
    'document',
    'screenshot',
    'chat_log',
    'receipt',
    'contract',
    'witness_statement',
    'expert_report',
    'other'
  )),
  
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_size_bytes INTEGER,
  file_mime_type TEXT,
  
  -- Verification
  verified_by_admin BOOLEAN DEFAULT FALSE,
  verified_by_uid TEXT,
  verified_at TIMESTAMPTZ,
  verification_notes TEXT,
  
  -- Timestamps
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes for dispute_evidence
CREATE INDEX idx_dispute_evidence_dispute_id ON dispute_evidence(dispute_id);
CREATE INDEX idx_dispute_evidence_submitted_by ON dispute_evidence(submitted_by_uid);
CREATE INDEX idx_dispute_evidence_type ON dispute_evidence(evidence_type);
CREATE INDEX idx_dispute_evidence_submitted_at ON dispute_evidence(submitted_at DESC);


-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE partner_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE compensation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispute_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispute_evidence ENABLE ROW LEVEL SECURITY;

-- Partner Violations Policies
-- Super Admin can view all violations
CREATE POLICY "super_admin_full_access_violations" ON partner_violations
  FOR ALL
  USING (auth.jwt() ->> 'role' = 'super_admin');

-- Partners can view their own violations
CREATE POLICY "partners_view_own_violations" ON partner_violations
  FOR SELECT
  USING (partner_uid = auth.uid());

-- Operational Admins can view and update violations
CREATE POLICY "operational_admin_manage_violations" ON partner_violations
  FOR ALL
  USING (auth.jwt() ->> 'role' IN ('operational_admin', 'super_admin'));


-- Compensation Records Policies
-- Super Admin full access
CREATE POLICY "super_admin_full_access_compensation" ON compensation_records
  FOR ALL
  USING (auth.jwt() ->> 'role' = 'super_admin');

-- Claimants can view their own claims
CREATE POLICY "claimants_view_own_compensation" ON compensation_records
  FOR SELECT
  USING (claimant_uid = auth.uid());

-- Partners can view compensation records where they are respondent
CREATE POLICY "partners_view_related_compensation" ON compensation_records
  FOR SELECT
  USING (partner_uid = auth.uid());

-- Operational Admins can manage compensation
CREATE POLICY "operational_admin_manage_compensation" ON compensation_records
  FOR ALL
  USING (auth.jwt() ->> 'role' IN ('operational_admin', 'super_admin'));


-- Dispute Records Policies
-- Super Admin full access
CREATE POLICY "super_admin_full_access_disputes" ON dispute_records
  FOR ALL
  USING (auth.jwt() ->> 'role' = 'super_admin');

-- Parties can view disputes they're involved in
CREATE POLICY "parties_view_own_disputes" ON dispute_records
  FOR SELECT
  USING (initiator_uid = auth.uid() OR respondent_uid = auth.uid());

-- Assigned mediators can manage their disputes
CREATE POLICY "mediators_manage_assigned_disputes" ON dispute_records
  FOR ALL
  USING (assigned_mediator_uid = auth.uid() OR auth.jwt() ->> 'role' IN ('operational_admin', 'super_admin'));


-- Dispute Evidence Policies
-- Super Admin full access
CREATE POLICY "super_admin_full_access_evidence" ON dispute_evidence
  FOR ALL
  USING (auth.jwt() ->> 'role' = 'super_admin');

-- Users can view evidence for disputes they're part of
CREATE POLICY "parties_view_dispute_evidence" ON dispute_evidence
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM dispute_records
      WHERE dispute_records.dispute_id = dispute_evidence.dispute_id
      AND (dispute_records.initiator_uid = auth.uid() OR dispute_records.respondent_uid = auth.uid())
    )
  );

-- Users can submit evidence to disputes they're part of
CREATE POLICY "parties_submit_evidence" ON dispute_evidence
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM dispute_records
      WHERE dispute_records.dispute_id = dispute_evidence.dispute_id
      AND (dispute_records.initiator_uid = auth.uid() OR dispute_records.respondent_uid = auth.uid())
    )
  );

-- Admins can manage all evidence
CREATE POLICY "admins_manage_all_evidence" ON dispute_evidence
  FOR ALL
  USING (auth.jwt() ->> 'role' IN ('operational_admin', 'super_admin'));


-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to calculate total violations for a partner
CREATE OR REPLACE FUNCTION get_partner_violation_count(p_partner_uid TEXT)
RETURNS INTEGER AS $$
  SELECT COUNT(*)::INTEGER
  FROM partner_violations
  WHERE partner_uid = p_partner_uid
  AND investigation_status = 'completed'
  AND action_taken != 'no_action';
$$ LANGUAGE SQL STABLE;

-- Function to check if partner is currently suspended
CREATE OR REPLACE FUNCTION is_partner_suspended(p_partner_uid TEXT)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM partner_violations
    WHERE partner_uid = p_partner_uid
    AND action_taken = 'temporary_suspension'
    AND suspension_start_date <= NOW()
    AND (suspension_end_date IS NULL OR suspension_end_date > NOW())
  ) OR EXISTS (
    SELECT 1
    FROM partner_violations
    WHERE partner_uid = p_partner_uid
    AND action_taken = 'permanent_ban'
  );
$$ LANGUAGE SQL STABLE;

-- Function to calculate total compensation paid to a user
CREATE OR REPLACE FUNCTION get_total_compensation_received(p_claimant_uid TEXT)
RETURNS INTEGER AS $$
  SELECT COALESCE(SUM(actual_paid_amount_kobo), 0)::INTEGER
  FROM compensation_records
  WHERE claimant_uid = p_claimant_uid
  AND status = 'paid';
$$ LANGUAGE SQL STABLE;

-- Function to get active disputes count for a user
CREATE OR REPLACE FUNCTION get_active_disputes_count(p_user_uid TEXT)
RETURNS INTEGER AS $$
  SELECT COUNT(*)::INTEGER
  FROM dispute_records
  WHERE (initiator_uid = p_user_uid OR respondent_uid = p_user_uid)
  AND status NOT IN ('resolved', 'rejected', 'withdrawn');
$$ LANGUAGE SQL STABLE;


-- ============================================================================
-- VIEWS FOR REPORTING
-- ============================================================================

-- View: Partner Violation Summary
CREATE OR REPLACE VIEW partner_violation_summary AS
SELECT 
  partner_uid,
  partner_name,
  partner_type,
  COUNT(*) AS total_violations,
  COUNT(*) FILTER (WHERE severity = 'critical') AS critical_violations,
  COUNT(*) FILTER (WHERE severity = 'major') AS major_violations,
  COUNT(*) FILTER (WHERE action_taken = 'temporary_suspension') AS suspensions,
  COUNT(*) FILTER (WHERE action_taken = 'permanent_ban') AS permanent_bans,
  SUM(financial_penalty_kobo) AS total_penalties_kobo,
  MAX(created_at) AS last_violation_date,
  BOOL_OR(action_taken = 'permanent_ban') AS is_permanently_banned,
  BOOL_OR(
    action_taken = 'temporary_suspension' 
    AND suspension_start_date <= NOW() 
    AND (suspension_end_date IS NULL OR suspension_end_date > NOW())
  ) AS is_currently_suspended
FROM partner_violations
WHERE investigation_status = 'completed'
GROUP BY partner_uid, partner_name, partner_type;

-- View: Compensation Statistics
CREATE OR REPLACE VIEW compensation_statistics AS
SELECT 
  compensation_type,
  incident_category,
  COUNT(*) AS total_claims,
  COUNT(*) FILTER (WHERE status = 'approved' OR status = 'paid') AS approved_claims,
  COUNT(*) FILTER (WHERE status = 'rejected') AS rejected_claims,
  SUM(claimed_amount_kobo) AS total_claimed_kobo,
  SUM(approved_amount_kobo) AS total_approved_kobo,
  SUM(actual_paid_amount_kobo) AS total_paid_kobo,
  AVG(approved_amount_kobo) FILTER (WHERE status = 'approved' OR status = 'paid') AS avg_approved_amount_kobo
FROM compensation_records
GROUP BY compensation_type, incident_category;

-- View: Dispute Resolution Metrics
CREATE OR REPLACE VIEW dispute_resolution_metrics AS
SELECT 
  dispute_type,
  resolution_method,
  COUNT(*) AS total_disputes,
  COUNT(*) FILTER (WHERE status = 'resolved') AS resolved_disputes,
  AVG(EXTRACT(EPOCH FROM (resolution_date - created_at))/86400) FILTER (WHERE status = 'resolved') AS avg_resolution_days,
  SUM(settlement_amount_kobo) AS total_settlements_kobo,
  AVG(settlement_amount_kobo) FILTER (WHERE settlement_amount_kobo > 0) AS avg_settlement_kobo
FROM dispute_records
GROUP BY dispute_type, resolution_method;


-- ============================================================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE partner_violations IS 'Tracks partner violations, enforcement actions, suspensions, and appeals';
COMMENT ON TABLE compensation_records IS 'Manages compensation claims, approvals, payments, and recovery from at-fault parties';
COMMENT ON TABLE dispute_records IS 'Handles dispute cases between platform users with mediation and arbitration tracking';
COMMENT ON TABLE dispute_evidence IS 'Stores evidence files submitted during dispute resolution process';

COMMENT ON FUNCTION get_partner_violation_count IS 'Returns count of completed violations with enforcement action for a partner';
COMMENT ON FUNCTION is_partner_suspended IS 'Checks if partner is currently under temporary or permanent suspension';
COMMENT ON FUNCTION get_total_compensation_received IS 'Calculates total compensation amount paid to a claimant';
COMMENT ON FUNCTION get_active_disputes_count IS 'Returns count of active disputes for a user (initiator or respondent)';

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
