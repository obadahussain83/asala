BEGIN;
CREATE TABLE IF NOT EXISTS asala.staff(id text PRIMARY KEY, email text UNIQUE NOT NULL, name text NOT NULL, password_hash text NOT NULL, active boolean NOT NULL DEFAULT true, created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS asala.staff_sessions(token_hash text PRIMARY KEY, staff_id text NOT NULL, expires timestamptz NOT NULL);
ALTER TABLE asala.transactions ADD COLUMN IF NOT EXISTS actor_name text;
ALTER TABLE asala.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE asala.staff_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON asala.staff,asala.staff_sessions FROM PUBLIC,anon,authenticated;
COMMIT;
