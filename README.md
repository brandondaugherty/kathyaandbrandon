# Kathya & Brandon

Public bilingual wedding website. Static files live in `public/`.

- `/`: save-the-date landing page
- `/details/`: original wedding details page, unlinked while being prepared (public, not password-protected)

Cloudflare Workers: deploy with `npx wrangler deploy`. No build step is needed. Cloudflare Pages: use `public` as the output directory with no build command.

Preview: `python3 -m http.server 4174 --directory public`

Push updates to this repository’s `main` branch for the connected Cloudflare deployment.
