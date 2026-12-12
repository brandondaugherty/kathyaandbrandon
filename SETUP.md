# Household responses setup

D1 database and schema were created by the owner. The Access team and application audience are configured in `wrangler.jsonc`. Production verification is required after the Git deployment.

1. Create a Cloudflare D1 database named `wedding-households`. Add its binding to `wrangler.jsonc` under `d1_databases` with `binding: "DB"`, `database_name: "wedding-households"`, its real `database_id`, and `migrations_dir: "migrations"`.
2. Apply `migrations/0001_households.sql` to that database (Wrangler: `wrangler d1 migrations apply wedding-households --remote`).
3. Create a Cloudflare Access self-hosted application for the site's `/admin` and `/admin/*` paths. Include the custom hostname and workers.dev hostname if both are used for the dashboard. Use Passkeys with email one-time PIN as a backup and an Allow policy with only `signaturre@gmail.com`.
4. Set `ACCESS_ISSUER` in Wrangler vars to the exact team URL, e.g. `https://TEAM.cloudflareaccess.com` (no trailing slash), and `ACCESS_AUD` to the application's Audience tag. These identifiers are not secrets. The Worker independently verifies signed tokens and the allowed email; a missing policy or alternate hostname cannot expose records.
5. Install dependencies and generate a package lock with npm; run `npm test`, then `npm run dev` for local Worker testing. Plain static preview does not support submissions or authentication.
6. Publish through the connected GitHub branch after the configuration is ready. The deployment must run Wrangler, not static folder upload, now that there is a Worker and D1 binding.
7. Verify unauthenticated `/admin/guests/`, `/admin/api/guests`, and `/admin/api/export` never expose data on either hostname. Verify sign-in using the allowed email. Submit a clearly labeled sample household, confirm storage, view it in the dashboard, and check CSV output. Do not claim setup complete until these live checks pass.

Dashboard: `/admin/guests/`. The form accepts one household per submission; repeat clicks/network retries reuse the same random submission ID. A fresh submission from a different session is a separate record; names/email are not used to overwrite existing records without authentication. Dietary needs are optional and collected alongside the person's name in free text. No guest details are stored in browser localStorage or written to application logs.

The database is the source of truth. CSV downloads contain private contact details and should be stored accordingly. `/household-draft/` remains a clearly labeled non-saving design preview.
