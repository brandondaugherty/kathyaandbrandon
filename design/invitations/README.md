# Personalized Save the Date preview

From the repository root run `node design/invitations/server.mjs` with Node 20 or later. Open [the preview dashboard](http://127.0.0.1:4201/).

- Open an envelope, switch sample households or jump straight to Form. The envelope waits for a tap and music starts muted for review.
- Try Sofia, Alex & Sam, Familia Morales, and the public version. Maximum guests includes the person submitting. The two-person example accepts any second name. Named invitees are not enforced.
- Use fictional data only. This local mockup has no login. Sample invitation rows, notes and completion flags stay in browser storage. Guest answers are discarded. Reset samples clears the local list.
- Add or edit a household, copy the local preview link, or import the CSV template. Use one row per line, EN or ES, and a whole number from 1 through 99. Duplicate household names are skipped during import.
- This prototype uses the current invitation files at runtime. It serves only on loopback, rejects writes and makes no changes to the deployed site, Cloudflare Access, or D1. Do not distribute demo links to guests.

Before launch, enforce invitation validity, guest limits and a single submission in the Worker. Keep organizer data behind Access. The preview shows a contact note for changes rather than guest access to stored answers.
