-- Update connectshortlet@gmail.com to super_admin role
-- This grants full access to all dashboards

UPDATE users 
SET 
  role = 'super_admin',
  updated_at = NOW()
WHERE email = 'connectshortlet@gmail.com';

-- Verify the update
SELECT uid, role, status, display_name, email, created_at, updated_at
FROM users
WHERE email = 'connectshortlet@gmail.com';
