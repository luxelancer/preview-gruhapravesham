import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { event } from '../event-config.js';
import { venue } from '../public/location-config.js';
import worker from '../worker/index.js';

test('Worker serves the invitation', async () => {
  const env = { ASSETS: { fetch: () => new Response('invitation') } };
  const response = await worker.fetch(new Request('https://example.test'), env);
  assert.equal(await response.text(), 'invitation');
});

test('Worker rejects requests to the retired RSVP endpoint', async () => {
  const request = new Request('https://example.test/api/rsvp', { method: 'POST' });
  assert.equal((await worker.fetch(request, {})).status, 404);
});

test('The initial invitation HTML contains Telugu before any JavaScript runs', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /<html lang="te"/);
  assert.match(html, /class="welcome-line" data-en="Please join us for our Gruhapravesham\.">మా నూతన గృహప్రవేశానికి/);
  assert.match(html, /id="schedule-title"[^>]*data-en="Event Timeline">కార్యక్రమ వివరాలు<\/h2>/);
  assert.match(html, /id="count-text"[^>]*data-en="[^"]+">[^<]*డిసెంబర్/);
});

test('Save the Date links to Google Calendar with the event prefilled', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const [, href] = html.match(/class="muhurtham-calendar" href="([^"]+)"/);
  const link = new URL(href.replaceAll('&amp;', '&'));
  const fields = link.searchParams;
  const times = [event.ceremonies.housewarming, event.calendarEndsAt].map(time =>
    new Date(`${event.date}T${time}:00+05:30`).toISOString().replace(/[-:]/g, '').replace('.000', ''));

  assert.equal(link.origin + link.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(fields.get('action'), 'TEMPLATE');
  assert.equal(fields.get('text'), "Yagna & Manasa's Gruhapravesham");
  assert.equal(fields.get('dates'), times.join('/'));
  assert.equal(fields.get('stz'), 'Asia/Kolkata');
  assert.equal(fields.get('etz'), 'Asia/Kolkata');
  assert.equal(fields.get('location'), venue.address);
  assert.ok(fields.get('details').split('\n').includes(venue.mapsUrl));
});
