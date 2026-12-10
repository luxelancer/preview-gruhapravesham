import { readFile, writeFile } from 'node:fs/promises';
import { event } from '../event-config.js';
import { venue, googleMapsLink } from '../public/location-config.js';

const localStart = time => event.date + 'T' + time + ':00+05:30';
const start = new Date(localStart(event.ceremonies.housewarming));
const calendarTimestamp = date => date.toISOString().replace(/[-:]/g, '').replace('.000', '');
function format(locale, options, date = start) {
  return date.toLocaleString(locale, { timeZone: 'Asia/Kolkata', ...options });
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

function renderPage(html) {
  const calendarDate = { day: 'numeric', month: 'long', year: 'numeric' };
  const weekday = { weekday: 'long' };
  const longDate = { ...weekday, ...calendarDate };
  const shortDate = { day: 'numeric', month: 'long' };
  const enDate = format('en-GB', longDate);
  const teDate = format('te-IN', longDate);
  const ceremony = times(event.ceremonies.housewarming);
  return html
    .replace(/(<meta name="description" content=")[^"]+"/, '$1A housewarming invitation. ' + enDate + '."')
    .replace(/<time data-event="([\w-]+)"[^>]*>[\s\S]*?<\/time>/g, (_, key) => {
      if (key === 'hero-date') {
        const label = options => `<span data-te="${format('te-IN', options)}">${format('en-GB', options)}</span>`;
        return `<time data-event="${key}" datetime="${event.date}">${label(weekday)} ${label(calendarDate)}</time>`;
      }
      const time = event.ceremonies[key];
      const isDate = key === 'date';
      if (!isDate && !time) throw new Error('Unknown ceremony ' + key);
      const { en, te } = isDate ? { en: enDate, te: teDate } : times(time);
      return `<time data-event="${key}" datetime="${isDate ? event.date : localStart(time)}" data-te="${te}${isDate ? '' : ' గంటలకు'}">${en}</time>`;
    })
    .replace(/<p id="count-text"[^>]*>[^<]*<\/p>/,
      `<p id="count-text" data-te="${format('te-IN', shortDate)} · ${ceremony.te} (భారత కాలమానం)">${format('en-GB', shortDate)} · ${ceremony.en} IST</p>`);
}

const calendarText = text => text.replaceAll('\\', '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[,;]/g, '\\$&');
function foldLine(line) {
  let folded = '', bytes = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (bytes + size > 75) { folded += '\r\n '; bytes = 1; }
    folded += character;
    bytes += size;
  }
  return folded;
}
function renderCalendar() {
  const location = (venue.sample ? 'Sample location: ' : '') + venue.address;
  const maps = googleMapsLink(venue.mapsUrl);
  const note = venue.sample ? 'Sample pin only. Check the invitation for confirmed directions.' : 'Directions';
  const { housewarming, pooja, lunch } = event.ceremonies;
  const end = new Date(localStart(event.calendarEndsAt));
  if (!(end > new Date(localStart(lunch)))) throw new Error('The calendar end must be after lunch.');
  const description = [
    'Schedule (India Standard Time)',
    times(housewarming).en + ' — Gruhapravesham',
    times(pooja).en + ' — Satyanarayana Swamy Pooja',
    times(lunch).en + ' — Lunch',
    note, maps,
  ].filter(Boolean).join('\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Luxelancer//Temple Garden Invitation//EN',
    'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + event.uid,
    'DTSTAMP:20261210T080000Z', 'DTSTART:' + calendarTimestamp(start), 'DTEND:' + calendarTimestamp(end),
    "SUMMARY:Yagna & Manasa's Gruhapravesham", 'LOCATION:' + calendarText(location),
    'DESCRIPTION:' + calendarText(description),
    ...(event.siteUrl ? ['URL:' + new URL(event.siteUrl).href] : []),
    'END:VEVENT', 'END:VCALENDAR', ''
  ].map(foldLine).join('\r\n');
}
export async function renderEventFiles() {
  const page = 'public/index.html', calendar = 'public/gruhapravesham.ics';
  const original = await readFile(page, 'utf8');
  const html = renderPage(original);
  if (html !== original) await writeFile(page, html);
  const ics = renderCalendar();
  if (ics !== await readFile(calendar, 'utf8')) await writeFile(calendar, ics);
}
