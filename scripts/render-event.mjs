import { readFile } from 'node:fs/promises';

const timeZone = 'Asia/Kolkata';
const calendarTimestamp = date => date.toISOString().replace(/[-:]/g, '').replace('.000', '');
const escapeHtml = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function format(date, locale, options) {
  return date.toLocaleString(locale, { timeZone, ...options });
}

function ceremonyTime(date, time) {
  const iso = `${date}T${time}:00+05:30`;
  const [hour, minute] = time.split(':').map(Number);
  const period = hour < 5 ? 'తెల్లవారుజామున' : hour < 12 ? 'ఉదయం' : hour < 16 ? 'మధ్యాహ్నం' : hour < 20 ? 'సాయంత్రం' : 'రాత్రి';
  return {
    iso,
    en: format(new Date(iso), 'en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
    te: period + ' ' + (hour % 12 || 12) + ':' + String(minute).padStart(2, '0'),
  };
}

function googleMapsLink(input) {
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return '';
    if (url.hostname === 'maps.app.goo.gl' && /^\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) return url.href;
    if (url.hostname === 'goo.gl' && /^\/maps\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) return url.href;
    if (/^(?:(?:www|maps)\.)?google\.(?:com|co\.in)$/.test(url.hostname) && /^\/maps(?:\/|$)/.test(url.pathname)) return url.href;
  } catch {}
  return '';
}

function calendarUrl({ ceremonies, hosts, venue }, times, start, end, maps, siteUrl) {
  const location = (venue.sample ? 'Sample location: ' : '') + venue.address.en;
  const note = venue.sample ? 'Sample pin only. Check the invitation for confirmed directions.' : 'Directions';
  const details = [
    'Schedule (India Standard Time)',
    ...['housewarming', 'pooja', 'lunch'].map(key => `${times[key].en} — ${ceremonies[key].title.en}`),
    note, maps, siteUrl?.href,
  ].filter(Boolean).join('\n');
  // The render entry point preserves template fields when opened from mobile.
  const url = new URL('https://calendar.google.com/calendar/render');
  url.search = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${hosts.en}'s ${ceremonies.housewarming.title.en}`,
    dates: `${calendarTimestamp(start)}/${calendarTimestamp(end)}`,
    stz: timeZone,
    etz: timeZone,
    details,
    location,
  });
  return url.href;
}

export function renderEventPage(html, data, { share = false } = {}) {
  const { event, ceremonies, hosts, home, city, hero, venue } = data;
  const configured = process.env.SITE_URL?.trim() || event.siteUrl;
  const siteUrl = configured ? new URL(configured) : null;
  const previewUrl = new URL(siteUrl || event.publicUrl);
  if (!['http:', 'https:'].includes(previewUrl.protocol) || previewUrl.username || previewUrl.password) {
    throw new Error('SITE_URL or event.publicUrl must be a public HTTP or HTTPS address.');
  }
  previewUrl.search = '';
  previewUrl.hash = '';
  if (!previewUrl.pathname.endsWith('/') && !/\.html?$/i.test(previewUrl.pathname)) previewUrl.pathname += '/';

  const times = Object.fromEntries(Object.entries(ceremonies).map(([key, item]) => [key, ceremonyTime(event.date, item.time)]));
  const start = new Date(times.housewarming.iso);
  const end = new Date(`${event.date}T${event.calendarEndsAt}:00+05:30`);
  if (!(end > new Date(times.lunch.iso))) throw new Error('The calendar end must be after lunch.');

  function dateLabels(options) {
    return { en: format(start, 'en-GB', options), te: format(start, 'te-IN', options) };
  }

  const calendarDate = { day: 'numeric', month: 'long', year: 'numeric' };
  const weekday = dateLabels({ weekday: 'long' });
  const date = dateLabels(calendarDate);
  const shortDate = dateLabels({ day: 'numeric', month: 'long' });
  const maps = googleMapsLink(venue.mapsUrl);
  const venueReady = Boolean(venue.address.en.trim() && maps);
  const rendered = {
    date,
    weekday,
    longDate: dateLabels({ ...calendarDate, weekday: 'long' }),
    times: Object.fromEntries(Object.entries(times).map(([key, time]) => [key, { ...time, te: time.te + ' గంటలకు' }])),
    end: `${event.date}T${event.calendarEndsAt}:00+05:30`,
    title: { en: `${hosts.en} · ${hero.titleEn}`, te: `${hosts.te} · ${hero.titleTe}` },
    previewDescription: `${weekday.te}, ${date.te.replace(',', '')} · ${home.te}, ${city.te}. ${data.share.open}`,
    previewUrl: share ? new URL('invite.html', previewUrl).href : previewUrl.href,
    previewImage: new URL(data.share.image, previewUrl).href,
    calendarUrl: calendarUrl(data, times, start, end, maps, siteUrl),
    countdownCaption: {
      en: `${shortDate.en} · ${times.housewarming.en} IST`,
      te: `${shortDate.te} · ${times.housewarming.te}`,
    },
    venueName: venue.sample ? { en: 'Sample location', te: 'నమూనా స్థలం' } : home,
    venueAddress: venueReady ? { en: venue.address.en, te: venue.address.te.trim() ? venue.address.te : venue.address.en } :
      { en: 'Venue address to be confirmed.', te: 'చిరునామా ఇంకా నిర్ధారించబడలేదు.' },
    mapsUrl: venueReady ? maps : '',
  };

  const fields = { ...data, rendered };
  return html.replace(/\{\{([\w.]+)\}\}/g, (_, key) => {
    const value = key.split('.').reduce((object, part) => Object.hasOwn(object ?? {}, part) ? object[part] : undefined, fields);
    if (typeof value !== 'string') throw new Error(`Missing invitation field: ${key}`);
    return escapeHtml(value);
  });
}

export async function loadInvitationData() {
  return JSON.parse(await readFile(new URL('../data.json', import.meta.url), 'utf8'));
}
