# Temple Garden · Gruhapravesham

## Run locally

Use Node.js 20.19.5 or later. The project has no npm dependencies to install.

```sh
npm run dev
```

Open http://127.0.0.1:4173/ and press Ctrl+C in the terminal to stop the preview.
Run `npm test` for the RSVP and routing checks.

## Guest responses

The bilingual RSVP form prepares a WhatsApp message. Guests select the hosts’ chat and send it themselves. The invitation stores no guest list and requires no database or account credentials.

## Configuration and hosting

Edit `event-config.js` for ceremony times, the calendar end time, and the RSVP deadline. Set `siteUrl` there when the public invitation URL is confirmed. Keep the event UID stable for calendar imports. Edit `public/location-config.js` for the venue. Charminar is currently labeled as a sample. The preview and build refresh the bilingual HTML and calendar from these settings.

Run `npm run build` and publish `dist/client/` to a static host. The build also includes a Cloudflare Worker entry point at `dist/server/index.js` for hosting with the `ASSETS` binding. The included audio is the track supplied for this invitation. Confirm usage rights before republishing it elsewhere.
