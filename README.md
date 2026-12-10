# Temple Garden · Gruhapravesham

Full source snapshot of the live invitation, version 69. The application files are unchanged from the published source.

## Run locally

The preview was verified with Node.js 24 on Linux. On Windows, run these commands in WSL (the preview script uses POSIX paths). This project has no npm dependencies to install.

```sh
npm test
npm run dev
```

Open `http://127.0.0.1:4173/`. This preview runs the RSVP backend with a temporary in-memory SQLite database. It never writes to the live database. Stop it with Ctrl+C.

## Project layout

- `public/`: HTML, CSS, JavaScript, English and Telugu text, fonts, original site artwork, audio, and calendar download.
- `worker/index.js`: RSVP endpoint and static asset serving.
- `drizzle/`: RSVP database schema migrations, without guest records.
- `scripts/`: build, local preview, database fixture, and tests.
- `.openai/hosting.json`: the original Site identifier and RSVP database binding name. It is configuration, not a credential.

## Build and hosting

Run `npm run build` to generate `dist/`. The frontend is in `dist/client/`; the backend entry point is `dist/server/index.js`. Static-only hosting doesn't handle RSVP submissions. To host the full project independently, use a Cloudflare Worker with the `ASSETS` and `RSVP_DB` bindings, provision your own D1 database, and apply the included migrations in order. The build emits a placeholder database ID that you must replace with your own for an independent deployment.

The Maps pin is still the labeled sample location. Confirm and replace it in `public/location-config.js` before sharing the invitation with guests. The included audio is the track supplied for this invitation; confirm usage rights before republishing it elsewhere.
