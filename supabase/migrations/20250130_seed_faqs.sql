-- Seed initial FAQs for Shortlet Connect
-- These will appear on the homepage and FAQ page

-- Clear any existing FAQs first (optional, remove if you want to keep existing)
-- DELETE FROM faqs;

-- FAQs for Clients
INSERT INTO faqs (question, answer, category, is_active, display_order, created_at, updated_at)
VALUES
  (
    'How do I book?',
    'Pick an apartment, choose your dates, and pay to confirm.',
    'For Clients',
    true,
    1,
    NOW(),
    NOW()
  ),
  (
    'When do I get the exact address?',
    'After payment and booking confirmation.',
    'For Clients',
    true,
    2,
    NOW(),
    NOW()
  ),
  (
    'Can I inspect before paying?',
    'Yes, video inspection is available on request.',
    'For Clients',
    true,
    3,
    NOW(),
    NOW()
  ),
  (
    'Check-in and check-out time?',
    'Check-in from 2pm. Check-out by 12pm.',
    'For Clients',
    true,
    4,
    NOW(),
    NOW()
  ),
  (
    'Is caution fee refundable?',
    'Yes, after check-out if nothing is damaged or missing.',
    'For Clients',
    true,
    5,
    NOW(),
    NOW()
  ),
  (
    'What if the apartment is different from pictures?',
    'Contact support immediately with pictures or video.',
    'For Clients',
    true,
    6,
    NOW(),
    NOW()
  );

-- FAQs for Agents / Hosts
INSERT INTO faqs (question, answer, category, is_active, display_order, created_at, updated_at)
VALUES
  (
    'How do I list an apartment?',
    'Upload clear, recent pictures, price, location, amenities, and power details. Listing goes live after approval.',
    'For Agents / Hosts',
    true,
    7,
    NOW(),
    NOW()
  ),
  (
    'Can I post one apartment twice?',
    'No. Duplicate listings will be removed.',
    'For Agents / Hosts',
    true,
    8,
    NOW(),
    NOW()
  ),
  (
    'How do I get paid?',
    'We transfer to your bank account after booking confirmation, minus our agreed fee.',
    'For Agents / Hosts',
    true,
    9,
    NOW(),
    NOW()
  ),
  (
    'Can I collect payment directly from clients?',
    'No. That will lead to permanent ban.',
    'For Agents / Hosts',
    true,
    10,
    NOW(),
    NOW()
  ),
  (
    'What if my apartment becomes unavailable?',
    'Update your calendar or inform support immediately.',
    'For Agents / Hosts',
    true,
    11,
    NOW(),
    NOW()
  ),
  (
    'What can get me banned?',
    'Fake pictures, fake listings, cancelling confirmed bookings, or bypassing Shortlet Connect.',
    'For Agents / Hosts',
    true,
    12,
    NOW(),
    NOW()
  );
