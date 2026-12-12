import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadInvitationData, renderEventPage } from './render-event.mjs';
import worker from '../worker/index.js';

const template = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const data = await loadInvitationData();

test('Worker serves the invitation', async () => {
  const env = { ASSETS: { fetch: () => new Response('invitation') } };
  const response = await worker.fetch(new Request('https://example.test'), env);
  assert.equal(await response.text(), 'invitation');
});

test('Worker rejects requests to the retired RSVP endpoint', async () => {
  const request = new Request('https://example.test/api/rsvp', { method: 'POST' });
  assert.equal((await worker.fetch(request, {})).status, 404);
});

test('The initial invitation HTML contains Telugu before any JavaScript runs', () => {
  const html = renderEventPage(template, data);
  assert.match(html, /<html lang="te"/);
  assert.match(html, /class="welcome-line" lang="te">[^<]*\p{Script=Telugu}/u);
  assert.match(html, /id="schedule-title"[^>]*data-en="Event Timeline">కార్యక్రమ వివరాలు<\/h2>/);
  assert.match(html, /id="count-text"[^>]*data-en="[^"]+">[^<]*\p{Script=Telugu}/u);
});

test('Save the Date links to Google Calendar with the event prefilled', () => {
  const { event, ceremonies, hosts, venue } = data;
  const html = renderEventPage(template, data);
  const [, href] = html.match(/class="muhurtham-calendar" href="([^"]+)"/);
  const link = new URL(href.replaceAll('&amp;', '&'));
  const fields = link.searchParams;
  const times = [ceremonies.housewarming.time, event.calendarEndsAt].map(time =>
    new Date(`${event.date}T${time}:00+05:30`).toISOString().replace(/[-:]/g, '').replace('.000', ''));

  assert.equal(link.origin + link.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(fields.get('action'), 'TEMPLATE');
  assert.equal(fields.get('text'), `${hosts.en}'s ${ceremonies.housewarming.title.en}`);
  assert.equal(fields.get('dates'), times.join('/'));
  assert.equal(fields.get('stz'), 'Asia/Kolkata');
  assert.equal(fields.get('etz'), 'Asia/Kolkata');
  assert.equal(fields.get('location'), venue.address.en);
  assert.ok(fields.get('details').split('\n').includes(venue.mapsUrl));
});

test('One data change reaches the invitation, share card, calendar, countdown and venue', () => {
  const custom = structuredClone(data);
  custom.hosts = { en:'Tara & Dev', te:'తార – దేవ్' };
  custom.home = { en:'Test <House>', te:'పరీక్షా నిలయం' };
  custom.hero.titleEn = 'Gruhapravesham';
  custom.hero.titleTe = 'గృహప్రవేశ ఆహ్వానం';
  custom.event.date = '2026-12-25';
  custom.event.calendarEndsAt = '15:00';
  custom.ceremonies.housewarming.time = '04:10';
  custom.ceremonies.housewarming.title.en = 'Gruhapravesham';
  custom.ceremonies.lunch.time = '12:00';
  custom.venue.address = { en:'Test address', te:'పరీక్షా చిరునామా' };
  custom.venue.mapsUrl = 'https://maps.app.goo.gl/TestPin?g_st=aw&test=1';
  custom.venue.sample = false;
  const html = renderEventPage(template, custom, { share:true });
  assert.doesNotMatch(html, /\{\{[\w.]+\}\}/);
  assert.match(html, /<title data-en="Tara &amp; Dev · Gruhapravesham">తార – దేవ్ · గృహప్రవేశ ఆహ్వానం<\/title>/);
  assert.match(html, /<meta property="og:title" content="తార – దేవ్ · గృహప్రవేశ ఆహ్వానం">/);
  assert.match(html, /og:description[^>]*25 డిసెంబర్ 2026 · పరీక్షా నిలయం/);
  assert.match(html, /og:url[^>]*\/invite\.html"/);
  assert.match(html, /data-en="Test &lt;House&gt;">పరీక్షా నిలయం/);
  assert.match(html, /data-event="housewarming" datetime="2026-12-25T04:10:00\+05:30"/);
  assert.match(html, /data-event-end="2026-12-25T15:00:00\+05:30"/);
  assert.match(html, /id="venue-address" data-en="Test address">పరీక్షా చిరునామా/);
  assert.match(html, /class="venue-maps-button" href="https:\/\/maps\.app\.goo\.gl\/TestPin\?g_st=aw&amp;test=1"/);
  const [, href] = html.match(/class="muhurtham-calendar" href="([^"]+)"/);
  const fields = new URL(href.replaceAll('&amp;', '&')).searchParams;
  assert.equal(fields.get('text'), "Tara & Dev's Gruhapravesham");
  assert.equal(fields.get('dates'), '20261224T224000Z/20261225T093000Z');
  assert.equal(fields.get('location'), 'Test address');
});
