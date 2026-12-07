# صالون أصالة — Loyalty
Single salon local MVP. Run npm install and npm run dev. Open http://localhost:3000 and /?admin=1 for management.
The local database is data/loyalty.sqlite; do not deploy this SQLite implementation to ephemeral serverless storage. Before production, migrate to managed PostgreSQL/Supabase, configure HTTPS, authentication/rate limits, backup, and test mobile push.
The initial example rules are 1 point per paid shekel and one reward per 10 visits. Confirm with the salon owner before live use.
ADMIN_PASSWORD, SESSION_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT are local server secrets/configuration. Never commit .env.local. Customer card URLs contain private bearer tokens; share privately. No Apple developer account is needed for the PWA.
