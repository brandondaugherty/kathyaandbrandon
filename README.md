# Kathya & Brandon

Public bilingual wedding website. Static files live in `public/`.

- `/` shows the public wedding announcement.
- `/i/<token>` shows a personalized Save the Date.
- `/admin/details/` holds the original wedding details page for organizers. The previous `/details/` address returns 404.

Deploy with the Cloudflare Worker and Cloudflare Access covering `/admin` and `/admin/*`. Serving the static folder alone skips the organizer sign-in and personalized links.

For a local preview with simulated organizer access, run `node tools/local-invitations.mjs`.

Push updates to this repository’s `main` branch for the connected Cloudflare deployment.
