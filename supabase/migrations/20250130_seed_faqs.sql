-- Seed initial FAQs for Shortlet Connect
-- These will appear on the homepage and FAQ page

-- Clear any existing FAQs first (optional, remove if you want to keep existing)
-- DELETE FROM faqs;

-- FAQs for Clients
INSERT INTO faqs (question, answer, category, active, sort_order, created_at, updated_at)
VALUES
  (
    'How do I book?',
    'Pick an apartment, choose your dates, and pay to confirm.',
    'clients',
    true,
    1,
    NOW(),
    NOW()
  ),
  (
    'When do I get the exact address?',
    'After payment and booking confirmation.',
    'clients',
    true,
    2,
    NOW(),
    NOW()
  ),
  (
    'Can I inspect before paying?',
    'Yes, video inspection is available on request.',
    'clients',
    true,
    3,
    NOW(),
    NOW()
  ),
  (
    'Check-in and check-out time?',
    'Check-in from 2pm. Check-out by 12pm.',
    'clients',
    true,
    4,
    NOW(),
    NOW()
  ),
  (
    'Is caution fee refundable?',
    'Yes, after check-out if nothing is damaged or missing.',
    'clients',
    true,
    5,
    NOW(),
    NOW()
  ),
  (
    'What if the apartment is different from pictures?',
    'Contact support immediately with pictures or video.',
    'clients',
    true,
    6,
    NOW(),
    NOW()
  );

-- FAQs for Agents / Hosts
INSERT INTO faqs (question, answer, category, active, sort_order, created_at, updated_at)
VALUES
  (
    'How do I list an apartment?',
    'Upload clear, recent pictures, price, location, amenities, and power details. Listing goes live after approval.',
    'agents_hosts',
    true,
    7,
    NOW(),
    NOW()
  ),
  (
    'Can I post one apartment twice?',
    'No. Duplicate listings will be removed.',
    'agents_hosts',
    true,
    8,
    NOW(),
    NOW()
  ),
  (
    'How do I get paid?',
    'We transfer to your bank account after booking confirmation, minus our agreed fee.',
    'agents_hosts',
    true,
    9,
    NOW(),
    NOW()
  ),
  (
    'Can I collect payment directly from clients?',
    'No. That will lead to permanent ban.',
    'agents_hosts',
    true,
    10,
    NOW(),
    NOW()
  ),
  (
    'What if my apartment becomes unavailable?',
    'Update your calendar or inform support immediately.',
    'agents_hosts',
    true,
    11,
    NOW(),
    NOW()
  ),
  (
    'What can get me banned?',
    'Fake pictures, fake listings, cancelling confirmed bookings, or bypassing Shortlet Connect.',
    'agents_hosts',
    true,
    12,
    NOW(),
    NOW()
  );
