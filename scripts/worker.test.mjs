import { test } from 'node:test';
import assert from 'node:assert/strict';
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
