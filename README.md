# Temple Garden · Gruhapravesham

## Run locally

Use Node.js 20.19.5 or later. The project has no npm dependencies to install.

```sh
npm run dev
```

Open http://127.0.0.1:4173/ and press Ctrl+C in the terminal to stop the preview.
Run `npm test` for the routing checks.

## Configuration and hosting

Edit [data.json](data.json) for the invitation copy, host and family names, ceremony schedule, venue, Maps pin, and share artwork. Times use 24-hour India Standard Time. Refresh the local preview after editing. The build renders the bilingual HTML, countdown, share metadata, and prefilled Google Calendar link from the same file.

Run `npm run build` and publish `dist/client/` to a static host. The build also includes a Cloudflare Worker entry point at `dist/server/index.js` for hosting with the `ASSETS` binding. The included audio is the track supplied for this invitation. Confirm usage rights before republishing it elsewhere.

Set `event.publicUrl` in `data.json` to the canonical share domain. Set `event.siteUrl` to also include an invitation link in Google Calendar. The `SITE_URL` environment variable overrides both URLs when set.
