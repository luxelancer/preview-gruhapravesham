// Demo only. Replace with the host-confirmed address and pin before guest distribution.
export const venue = {
  address: 'Charminar, Hyderabad',
  addressTe: 'చార్మినార్, హైదరాబాద్',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Charminar%2C%20Hyderabad',
  sample: true,
};

export function googleMapsLink(input) {
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return '';
    if (url.hostname === 'maps.app.goo.gl' && /^\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) return url.href;
    if (url.hostname === 'goo.gl' && /^\/maps\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) return url.href;
    if (/^(?:(?:www|maps)\.)?google\.(?:com|co\.in)$/.test(url.hostname) && /^\/maps(?:\/|$)/.test(url.pathname)) return url.href;
  } catch {}
  return '';
}
