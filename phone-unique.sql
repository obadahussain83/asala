BEGIN;
DROP INDEX IF EXISTS asala.customers_phone_key_unique;
CREATE OR REPLACE FUNCTION asala.phone_key(value text) RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path=pg_catalog AS $$
 WITH cleaned AS (SELECT regexp_replace(translate(value,'٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789'),'[[:space:]().-]','','g') AS v),
 digits AS (SELECT regexp_replace(v,'^([+]|00)','','g') AS v FROM cleaned)
 SELECT CASE WHEN v ~ '^(970|972)5[0-9]{8}$' THEN '0'||substring(v from 4) ELSE v END FROM digits
$$;
REVOKE ALL ON FUNCTION asala.phone_key(text) FROM PUBLIC,anon,authenticated;
CREATE UNIQUE INDEX customers_phone_key_unique ON asala.customers (asala.phone_key(phone));
COMMIT;
