import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rsvpLink} from '../public/rsvp-link.js';
import worker from '../worker/index.js';

const guest = {name:'  మానస ', attendance:'yes', partySize:2, message:' Best wishes & love! '};
test('WhatsApp RSVP preserves the name, count and optional note', () => {
  const link = rsvpLink(guest, false);
  assert.equal(link.origin, 'https://wa.me');
  assert.equal(link.searchParams.get('text'), 'Housewarming RSVP\nName: మానస\nAttending: Yes\nGuests (including me): 2\nBest wishes & love!');
  const decline = rsvpLink({...guest, attendance:'no', message:''}, true);
  assert.equal(decline.searchParams.get('text'), 'గృహప్రవేశ ఆహ్వానానికి సమాధానం\nపేరు: మానస\nరాలేకపోతున్నాను');
  assert.equal(rsvpLink({...guest, name:'  '}, false), null);
  assert.equal(rsvpLink({...guest, partySize:21}, false), null);
});
test('Worker serves the invitation and closes the old collection endpoint', async () => {
  const env = {ASSETS:{fetch:() => new Response('invitation')}};
  assert.equal(await (await worker.fetch(new Request('https://example.test'), env)).text(), 'invitation');
  assert.equal((await worker.fetch(new Request('https://example.test/api/rsvp', {method:'POST'}), env)).status, 404);
});
