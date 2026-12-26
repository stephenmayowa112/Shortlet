ALTER TABLE system_config
  ALTER COLUMN official_whatsapp_number SET DEFAULT '2347078514349';

UPDATE system_config
SET official_whatsapp_number = '2347078514349',
    updated_at = NOW();
