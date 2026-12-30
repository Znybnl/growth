import assert from 'node:assert/strict';
import test from 'node:test';
import config from '../../next.config.ts';

test('Contacts pages and exports prohibit caching and referrer disclosure', async () => {
  const headers = await config.headers();
  const policy = headers.find(row => row.source === '/contacts/:path*');
  assert.ok(policy);
  const fields = Object.fromEntries(policy.headers.map(({key,value}) => [key.toLowerCase(),value]));
  assert.equal(fields['referrer-policy'], 'no-referrer');
  assert.equal(fields['cache-control'], 'private, no-store');
});
