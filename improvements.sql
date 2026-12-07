BEGIN;
ALTER TABLE asala.customers ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;
ALTER TABLE asala.settings ADD COLUMN IF NOT EXISTS reminder_days integer NOT NULL DEFAULT 30 CHECK(reminder_days BETWEEN 7 AND 365);
ALTER TABLE asala.settings ADD COLUMN IF NOT EXISTS reminder_gap integer NOT NULL DEFAULT 7 CHECK(reminder_gap BETWEEN 7 AND 90);
ALTER TABLE asala.settings ADD COLUMN IF NOT EXISTS whatsapp text NOT NULL DEFAULT '';
COMMIT;
