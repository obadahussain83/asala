BEGIN;
ALTER TABLE asala.transactions DROP CONSTRAINT IF EXISTS transactions_kind_check;
ALTER TABLE asala.transactions ADD CONSTRAINT transactions_kind_check CHECK(kind IN ('visit','redeem','referral','reset'));
COMMIT;
