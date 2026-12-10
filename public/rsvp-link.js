export function rsvpLink({ name, attendance, partySize, message }, telugu) {
  const attending = attendance === 'yes';
  if (!name.trim() || !['yes', 'no'].includes(attendance)) return null;
  if (attending && (!Number.isInteger(partySize) || partySize < 1 || partySize > 20)) return null;

  const lines = telugu
    ? ['గృహప్రవేశ ఆహ్వానానికి సమాధానం', 'పేరు: ' + name.trim(), attending ? 'వస్తున్నాను' : 'రాలేకపోతున్నాను']
    : ['Housewarming RSVP', 'Name: ' + name.trim(), attending ? 'Attending: Yes' : 'Attending: No'];
  if (attending) lines.push((telugu ? 'అతిథుల సంఖ్య: ' : 'Guests (including me): ') + partySize);
  if (message.trim()) lines.push(message.trim());
  const url = new URL('https://wa.me/');
  url.searchParams.set('text', lines.join('\n'));
  return url;
}
