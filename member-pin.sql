BEGIN;
ALTER TABLE asala.customers ADD COLUMN IF NOT EXISTS pin_cipher text;
CREATE TABLE IF NOT EXISTS asala.member_attempts(bucket text PRIMARY KEY,attempts integer NOT NULL,until timestamptz NOT NULL);
ALTER TABLE asala.member_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON asala.member_attempts FROM PUBLIC,anon,authenticated;
COMMIT;
