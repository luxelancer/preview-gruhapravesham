# Temple Garden · Gruhapravesham

## Run locally

Use Node.js 20.19.5 or later. The project has no npm dependencies to install.

```sh
npm run dev
```

Open http://127.0.0.1:4173/ and press Ctrl+C in the terminal to stop the preview.
Run `npm test` for the routing checks.

## Configuration and hosting

Edit `event-config.js` for ceremony times and the calendar end time. Set `siteUrl` there when the public invitation URL is confirmed. Edit `public/location-config.js` for the venue address and Google Maps link. The preview and build refresh the bilingual HTML and prefilled Google Calendar link from these settings.

Run `npm run build` and publish `dist/client/` to a static host. The build also includes a Cloudflare Worker entry point at `dist/server/index.js` for hosting with the `ASSETS` binding. The included audio is the track supplied for this invitation. Confirm usage rights before republishing it elsewhere.

Set `SITE_URL` in the build environment to override `siteUrl` in the prefilled calendar details and link preview. The preview defaults to the live Hostinger invitation address.
