-- ============================================================================
-- Migration: FAQ System with Super Admin Editing
-- Date: 2025-01-28
-- Purpose: Create FAQ database table with CRUD operations for super admin
-- ============================================================================

-- Create FAQ table
CREATE TABLE IF NOT EXISTS faqs (
  faq_id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  category TEXT NOT NULL CHECK (category IN ('clients', 'agents_hosts', 'general')),
  question TEXT NOT NULL CHECK (char_length(question) >= 5 AND char_length(question) <= 500),
  answer TEXT NOT NULL CHECK (char_length(answer) >= 5 AND char_length(answer) <= 2000),
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT REFERENCES users(uid),
  updated_by TEXT REFERENCES users(uid),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add comments
COMMENT ON TABLE faqs IS 'Frequently Asked Questions - editable by super admin';
COMMENT ON COLUMN faqs.category IS 'Category: clients, agents_hosts, or general';
COMMENT ON COLUMN faqs.question IS 'The FAQ question (5-500 characters)';
COMMENT ON COLUMN faqs.answer IS 'The FAQ answer (5-2000 characters)';
COMMENT ON COLUMN faqs.sort_order IS 'Display order within category (lower numbers first)';
COMMENT ON COLUMN faqs.active IS 'Whether this FAQ is visible on the website';

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_faqs_category ON faqs(category);
CREATE INDEX IF NOT EXISTS idx_faqs_active ON faqs(active);
CREATE INDEX IF NOT EXISTS idx_faqs_sort_order ON faqs(sort_order);
CREATE INDEX IF NOT EXISTS idx_faqs_category_sort ON faqs(category, sort_order) WHERE active = TRUE;

-- Seed initial FAQ data
INSERT INTO faqs (faq_id, category, question, answer, sort_order, active, created_at) VALUES
-- For Clients
('faq-client-01', 'clients', 'How do I book?', 'Pick an apartment, choose your dates, and pay to confirm.', 1, TRUE, NOW()),
('faq-client-02', 'clients', 'When do I get the exact address?', 'After payment and booking confirmation.', 2, TRUE, NOW()),
('faq-client-03', 'clients', 'Can I inspect before paying?', 'Yes, video inspection is available on request.', 3, TRUE, NOW()),
('faq-client-04', 'clients', 'Check-in and check-out time?', 'Check-in from 2pm. Check-out by 12pm.', 4, TRUE, NOW()),
('faq-client-05', 'clients', 'Is caution fee refundable?', 'Yes, after check-out if nothing is damaged or missing.', 5, TRUE, NOW()),
('faq-client-06', 'clients', 'What if the apartment is different from pictures?', 'Contact support immediately with pictures or video.', 6, TRUE, NOW()),

-- For Agents / Hosts
('faq-agent-01', 'agents_hosts', 'How do I list an apartment?', 'Upload clear, recent pictures, price, location, amenities, and power details. Listing goes live after approval.', 1, TRUE, NOW()),
('faq-agent-02', 'agents_hosts', 'Can I post one apartment twice?', 'No. Duplicate listings will be removed.', 2, TRUE, NOW()),
('faq-agent-03', 'agents_hosts', 'How do I get paid?', 'We transfer to your bank account after booking confirmation, minus our agreed fee.', 3, TRUE, NOW()),
('faq-agent-04', 'agents_hosts', 'Can I collect payment directly from clients?', 'No. That will lead to permanent ban.', 4, TRUE, NOW()),
('faq-agent-05', 'agents_hosts', 'What if my apartment becomes unavailable?', 'Update your calendar or inform support immediately.', 5, TRUE, NOW()),
('faq-agent-06', 'agents_hosts', 'What can get me banned?', 'Fake pictures, fake listings, cancelling confirmed bookings, or bypassing Shortlet Connect.', 6, TRUE, NOW())
ON CONFLICT (faq_id) DO NOTHING;

-- Enable Row Level Security
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read active FAQs
CREATE POLICY "Anyone can view active FAQs"
  ON faqs FOR SELECT
  USING (active = TRUE);

-- Policy: Super admins can do everything
CREATE POLICY "Super admins can manage all FAQs"
  ON faqs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.uid = auth.uid() 
      AND users.role = 'super_admin'
      AND users.status = 'active'
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_faqs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_faqs_updated_at
  BEFORE UPDATE ON faqs
  FOR EACH ROW
  EXECUTE FUNCTION update_faqs_updated_at();

-- ============================================================================
-- Migration Complete
-- ============================================================================

-- Summary:
-- - Created faqs table with category, question, answer, sort_order
-- - Seeded 12 initial FAQs (6 for clients, 6 for agents/hosts)
-- - Added RLS policies (public read active, super admin full control)
-- - Added indexes for performance
-- - Added automatic updated_at trigger
