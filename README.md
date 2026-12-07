# Enas Nails — Loyalty

Single-salon loyalty PWA built with Next.js and Supabase PostgreSQL.
## Local setup
1. Use Node.js 22 or a compatible newer supported version. Run `npm ci`.
2. Run `node setup.cjs` to create local environment settings if absent.
3. Set `DATABASE_URL` in `.env.local` using your Supabase connection string. Use `node configure-db.cjs` only for the existing Asala project.
4. Keep the trusted CA certificate at `certs/supabase-ca.crt`; update it from your own Supabase dashboard if it changes.
5. Run `node init-postgres.mjs` for the existing Asala database, or apply `schema.sql` to your authorized database.
6. Run `npm run dev -- --port 3035`. Open / for the website or /admin/login for administration.
7. On a dedicated test database, run `node verify-cloud.mjs` to verify the API (temporarily changes loyalty settings, creates test records, and restores them).

The private asala schema denies anon/authenticated Data API access. All loyalty operations run through the backend using parameterized queries and TLS certificate validation. The former SQLite file is retained locally as a backup and is not used by the live API. Legacy local SQLite test scripts are not intended for the cloud API.
## Deployment
Set DATABASE_URL, ADMIN_PASSWORD, SESSION_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT as private server environment variables. Use a real contact address for VAPID_SUBJECT; HTTPS is required for mobile PWA notifications. Do not commit credentials or local data. Use a transaction pooler for serverless deployment where appropriate. Verify real mobile push delivery, rotate secrets when necessary, configure backups and review access before accepting live customers.
Six stamps earn a 30% discount. Staff scan and confirm a stamp; redeem the discount before a new card starts. Reminders target opted-in customers after 30 days with no visit, at most once per seven days. The administrator can send them manually. Automatic reminders require a deployed daily cron invoking GET /api/loyalty?reminders=1 with Authorization: Bearer CRON_SECRET (set the private environment variable). Google Wallet proximity notifications are not yet enabled.

## Staff login
Run node apply-staff.mjs after init-postgres.mjs. Owner logs in using ADMIN_EMAIL (defaults to admin) and the existing ADMIN_PASSWORD. Owner can create and disable individual staff accounts, and see stamp and redemption audit history. Staff sessions are revocable, and staff passwords are salted scrypt hashes. Customers can open their private links directly, or enter phone and private link/token on the public login form. SMS OTP is not configured. Run node verify-staff.mjs against a dedicated test environment.

## Member PIN
Run node apply-member-pin.mjs before deployment. The existing SESSION_SECRET must be the same in all environments sharing the database (at least 32 characters). PINs are encrypted using AES-256-GCM. Existing customers get a PIN when staff first select Copy card PIN. Five unsuccessful attempts per phone in 15 minutes trigger a temporary lockout, with an additional global limit. Existing private links remain valid. If rotating SESSION_SECRET, reissue member PINs.

## Phone uniqueness
Run node apply-phone-unique.mjs before deploying. The database unique index treats Palestinian/Israeli local mobile notation 05xxxxxxxx and the corresponding +970/+972 or 00 international notation as the same number for this salon. Existing records are preserved; the migration fails without merging if duplicates exist. Login and PIN limits use the same normalized key.

## Salon improvements
Run node apply-improvements.mjs before deployment. The owner can edit customer names/phones, disable or reactivate cards, configure reminder intervals and the salon WhatsApp number. Disabled cards cannot be used to log in, load public card data, receive new stamps or redeem rewards. Historical visits remain intact.

## Local encrypted backups (Windows)
Run node backup-local.mjs manually or run setup-backup-task.ps1 to schedule a daily snapshot at 20:00 local time when the Windows user is signed in. Snapshots are DPAPI-encrypted for the current Windows user, stored in LOCALAPPDATA/EnasNails/backups, outside the Git repository. They contain app business tables, not database schema or sessions. Keep the original Windows user profile and encryption environment for recovery. A full database restore has not been tested. A separate off-device logical backup is recommended for disaster recovery.

## Google Wallet
Set GOOGLE_WALLET_ISSUER_ID and GOOGLE_WALLET_SERVICE_ACCOUNT_JSON as server-side environment variables. The latter is the complete downloaded service-account JSON document (not a filename). Never commit it. Set the same variables in production Vercel Secrets and redeploy. The feature stays hidden until both variables exist. For proximity notifications, optionally set GOOGLE_WALLET_LATITUDE and GOOGLE_WALLET_LONGITUDE to the actual salon coordinates before creating the class; existing classes require a location patch. Wallet objects use a dedicated non-login QR identifier. Wallet creation requires issuer approval for public access; test first with authorized test accounts. Updates after visits, redemption, edits and suspension are best effort; the site remains authoritative. A failed Wallet sync can be retried by saving the card again.
