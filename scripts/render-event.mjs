import { readFile, writeFile } from 'node:fs/promises';
import { event } from '../event-config.js';
import { venue, googleMapsLink } from '../public/location-config.js';

const localStart = time => event.date + 'T' + time + ':00+05:30';
const start = new Date(localStart(event.ceremonies.housewarming));
const calendarTimestamp = date => date.toISOString().replace(/[-:]/g, '').replace('.000', '');
const timeZone = 'Asia/Kolkata';
const publicInvitationUrl = 'https://yagna-manasa-housewarming-invitation.luxelancer.com/';
const escapeAttribute = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
function format(locale, options, date = start) {
  return date.toLocaleString(locale, { timeZone, ...options });
}
function times(time) {
  const date = new Date(localStart(time));
  const [hour, minute] = time.split(':').map(Number);
  const period = hour < 5 ? 'తెల్లవారుజామున' : hour < 12 ? 'ఉదయం' : hour < 16 ? 'మధ్యాహ్నం' : hour < 20 ? 'సాయంత్రం' : 'రాత్రి';
  return {
    en: format('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }, date),
    te: period + ' ' + (hour % 12 || 12) + ':' + String(minute).padStart(2, '0'),
  };
}

export function renderEventPage(html) {
  const configured = process.env.SITE_URL?.trim() || event.siteUrl;
  const siteUrl = configured ? new URL(configured) : null;
  if (siteUrl && (!['http:', 'https:'].includes(siteUrl.protocol) || siteUrl.username || siteUrl.password)) {
    throw new Error('SITE_URL must be a public HTTP or HTTPS address.');
  }
  const calendarDate = { day: 'numeric', month: 'long', year: 'numeric' };
  const weekday = { weekday: 'long' };
  const longDate = { ...weekday, ...calendarDate };
  const shortDate = { day: 'numeric', month: 'long' };
  const enDate = format('en-GB', longDate);
  const teDate = format('te-IN', longDate);
  const ceremony = times(event.ceremonies.housewarming);
  const previewDate = format('te-IN', weekday) + ', ' + format('te-IN', calendarDate).replace(',', '');
  const description = previewDate + ' · మాయా నిలయం, విశాఖపట్నం. ఆహ్వానం తెరవండి.';
  const previewUrl = new URL(siteUrl || publicInvitationUrl);
  previewUrl.search = '';
  previewUrl.hash = '';
  if (!previewUrl.pathname.endsWith('/') && !/\.html?$/i.test(previewUrl.pathname)) previewUrl.pathname += '/';
  const imageUrl = new URL('art/maya-nilayam-wide.jpg', previewUrl).href;
  const preview = {
    description,
    'og:description': description,
    'og:url': previewUrl.href,
    'og:image': imageUrl,
    'og:image:secure_url': imageUrl,
  };
  return html
    .replace(/(<meta (?:name|property)="(description|og:description|og:url|og:image|og:image:secure_url)" content=")[^"]*/g,
      (_, prefix, key) => prefix + escapeAttribute(preview[key]))
    .replace(/<time data-event="([\w-]+)"[^>]*>[\s\S]*?<\/time>/g, (_, key) => {
      if (key === 'hero-date') {
        const label = options => `<span data-en="${format('en-GB', options)}">${format('te-IN', options)}</span>`;
        return `<time data-event="${key}" datetime="${event.date}">${label(weekday)} ${label(calendarDate)}</time>`;
      }
      const time = event.ceremonies[key];
      const isDate = key === 'date';
      if (!isDate && !time) throw new Error('Unknown ceremony ' + key);
      const { en, te } = isDate ? { en: enDate, te: teDate } : times(time);
      return `<time data-event="${key}" datetime="${isDate ? event.date : localStart(time)}" data-en="${en}">${te}${isDate ? '' : ' గంటలకు'}</time>`;
    })
    .replace(/(<a class="muhurtham-calendar" href=")[^"]+/, (_, prefix) =>
      prefix + calendarUrl(siteUrl).replaceAll('&', '&amp;'))
    .replace(/(<section class="countdown"[^>]*data-event-end=")[^"]+/, (_, prefix) =>
      prefix + localStart(event.calendarEndsAt))
    .replace(/<p id="count-text"[^>]*>[^<]*<\/p>/,
      `<p id="count-text" class="count-caption" data-count-state="counting" data-en="${format('en-GB', shortDate)} · ${ceremony.en} IST">${format('te-IN', shortDate)} · ${ceremony.te}</p>`);
}

function calendarUrl(siteUrl) {
  const location = (venue.sample ? 'Sample location: ' : '') + venue.address;
  const maps = googleMapsLink(venue.mapsUrl);
  const note = venue.sample ? 'Sample pin only. Check the invitation for confirmed directions.' : 'Directions';
  const { housewarming, pooja, lunch } = event.ceremonies;
  const end = new Date(localStart(event.calendarEndsAt));
  if (!(end > new Date(localStart(lunch)))) throw new Error('The calendar end must be after lunch.');
  const details = [
    'Schedule (India Standard Time)',
    times(housewarming).en + ' — Gruhapravesham',
    times(pooja).en + ' — Satyanarayana Swamy Pooja',
    times(lunch).en + ' — Lunch',
    note, maps, siteUrl?.href,
  ].filter(Boolean).join('\n');
  // The render entry point preserves template fields when opened from mobile.
  const url = new URL('https://calendar.google.com/calendar/render');
  url.search = new URLSearchParams({
    action: 'TEMPLATE',
    text: "Yagna & Manasa's Gruhapravesham",
    dates: `${calendarTimestamp(start)}/${calendarTimestamp(end)}`,
    stz: timeZone,
    etz: timeZone,
    details,
    location,
  });
  return url.href;
}
export async function renderEventFiles() {
  const page = 'public/index.html';
  const original = await readFile(page, 'utf8');
  const html = renderEventPage(original);
  if (html !== original) await writeFile(page, html);
}
