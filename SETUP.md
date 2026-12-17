# Household responses setup

D1 database and schema were created by the owner. The Access team and application audience are configured in `wrangler.jsonc`. Production verification is required after the Git deployment.

1. Create a Cloudflare D1 database named `wedding-households`. Add its binding to `wrangler.jsonc` under `d1_databases` with `binding: "DB"`, `database_name: "wedding-households"`, its real `database_id`, and `migrations_dir: "migrations"`.
2. Back up existing records and check the applied migrations before a production release. Apply any outstanding migrations in order through `0008_response_archive.sql` before deploying the Worker. Never run remote migrations during local review.
3. Create a Cloudflare Access self-hosted application for the site's `/admin` and `/admin/*` paths. Include the custom hostname and workers.dev hostname if both are used for the dashboard. Use Passkeys with email one-time PIN as a backup. Limit the Wedding Organizers Allow policy to the two organizers' exact email addresses.
4. Set `ACCESS_ISSUER` in Wrangler vars to the exact team URL, e.g. `https://TEAM.cloudflareaccess.com` (no trailing slash), and `ACCESS_AUD` to the application's Audience tag. The Worker independently verifies the signed token and checks the email against `organizerEmails` in `src/worker.js`. Keep these entries in sync with the Cloudflare policy. Each entry is a base64-encoded SHA-256 digest of the lowercase email address.
5. Install dependencies and generate a package lock with npm; run `npm test`, then `npm run dev` for local Worker testing. Plain static preview does not support submissions or authentication.
6. Publish through the connected GitHub branch after the configuration is ready. The deployment must run Wrangler, not static folder upload, now that there is a Worker and D1 binding.
7. Verify unauthenticated `/admin/guests/`, `/admin/api/guests`, and `/admin/api/export` never expose data on either hostname. Verify sign-in using the allowed email. Submit a clearly labeled sample household, confirm storage, view it in the dashboard, and check CSV output. Do not claim setup complete until these live checks pass.

View responses at `/admin/guests/`. Each invitation can submit once. A retry or another session cannot overwrite an earlier submission. Guests should contact the organizers for corrections. Existing responses keep their original IDs.

The database is the source of truth. CSV downloads contain private contact details and should be stored accordingly. `/household-draft/` remains a clearly labeled non-saving design preview.

## Local invitation dashboard and guest links

From the repository root with the locked development dependencies installed, run
`node tools/local-invitations.mjs` and visit
[the organizer preview](http://127.0.0.1:4205/admin/invitations/).
The loopback server supplies a locally signed organizer identity, simulates the
Access certificate endpoint and stores sample D1 data under
`.wrangler/invitation-dashboard-review`. Keep the server local and use fictional data.
Stop with Ctrl+C. Cloudflare login and logout are outside this simulation.

Run `npm test` for unit tests and `node tools/check-invitations.mjs` for an
independent temporary D1 migration and API test. Neither needs a live account.

The guest limit includes the recipient. Use a distinct household label for
each row. CSV import adds new households only, previews skipped rows and
issues fresh IDs regardless of any links in the input. Edit a household in
the dashboard to preserve its link. Links and exports are private. Use Copy link to open a personalized envelope locally. The public root has
no submission form. An invitation allows one primary guest and up to the
remaining number of names. Access is by possession of the link. Guests do
not need accounts. Reopening a submitted link shows confirmation only.
Disabling a link blocks new submissions without deleting any saved response.
All eight migrations are required before deploying the new Worker.

Side is visible only to organizers. Choose Bride, Groom, Both or Unassigned
when adding or editing a household. Older spreadsheets and blank side cells
default to Unassigned. The side filters update status totals and capacity.
Both is a separate group so shared households count only once. Export matches
includes only the visible invitations, including any search and status filters.

Use Mark sent after sharing a link. Undo sent clears that timestamp. The first
interaction with the seal, skip control or opened letter records an opening
even if the link was never marked sent. A page load, automatic animation or
dashboard preview alone does not count. Use Refresh to see changes.
Anyone using the real link can trigger tracking. The timestamps do not prove
identity, delivery or attendance. Disabling a link preserves its history.
CSV exports include current status. New imports start with fresh activity.

Use the status totals to filter the list. Copy message uses the household's
language and copies a private URL without sending anything or marking it sent.
Regenerate link invalidates the old URL immediately, including forms already
open. The new URL keeps the same response, timestamps and disabled status.
Activity describes the household across link replacements.

The invitation export includes UTC sent, opened and submitted timestamps.
The response export includes the household label at submission. For earlier
personalized responses, the migration uses the label available at migration
time. Legacy responses without an invitation have a blank label. Importing
a CSV never restores link tokens, timestamps or guest responses.

Archive hides an invitation and its response from the current lists, capacity
and exports. It blocks the guest link, tracking and submissions. The Archived
filter keeps the response accessible to organizers. Restore brings back the
prior link and disabled setting. Archived labels remain reserved to avoid
duplicates on import. No records are deleted.

## Organizer corrections and follow-up

Use Archive response to hide a submission from Current and the response CSV.
The invitation keeps its link and Submitted status. The guest form stays closed.
Choose Archived under Show responses, then Restore response to bring it back.
If the invitation is also archived, restore the household in Manage invitations
first. Restoring a household preserves any separate response archive.

Open View response on a submitted invitation, or use View responses, then
Edit response. Enter one additional guest per line. The original submission
time, invitation label, limit and link are preserved. The editor records
the latest change time and rejects stale edits. Archived responses are
read-only until restored. Guest confirmation pages never show saved answers.

Follow-up shows enabled households still awaiting details after at least 7
or 14 elapsed days. The clock starts at Mark sent, falling back to the first
recorded open if the invitation has no sent date. The oldest appear first.
Use search or Sent / Opened to narrow the list. Export matches downloads
that subset. The filter does not send reminders.
