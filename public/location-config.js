export const venue = {
  address: 'Flat No. 5011, Al Raheem Square, Sector 4, Burma Colony, Near Masjid Junction, Murali Nagar, Visakhapatnam 530007',
  addressTe: 'ఫ్లాట్ నం. 5011, అల్ రహీమ్ స్క్వేర్, సెక్టార్ 4, బర్మా కాలనీ, మసీదు జంక్షన్ దగ్గర, మురళీ నగర్, విశాఖపట్నం 530007',
  mapsUrl: 'https://maps.app.goo.gl/TgMaNm4RLtqPMRBf6?g_st=aw',
  sample: false,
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
