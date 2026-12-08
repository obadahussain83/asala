BEGIN;
CREATE TABLE IF NOT EXISTS asala.referrals(invitee_id text PRIMARY KEY REFERENCES asala.customers(id), inviter_id text NOT NULL REFERENCES asala.customers(id), created timestamptz NOT NULL DEFAULT now(), rewarded_at timestamptz, CHECK(invitee_id<>inviter_id));
ALTER TABLE asala.referrals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON asala.referrals FROM PUBLIC, anon, authenticated;
ALTER TABLE asala.transactions DROP CONSTRAINT IF EXISTS transactions_kind_check;
ALTER TABLE asala.transactions ADD CONSTRAINT transactions_kind_check CHECK(kind IN ('visit','redeem','referral'));
COMMIT;
