BEGIN;
ALTER TABLE asala.transactions ALTER COLUMN customer_id DROP NOT NULL;
COMMIT;
