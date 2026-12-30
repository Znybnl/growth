import assert from 'node:assert/strict';
import test from 'node:test';
import { parseContactsQuery } from './contacts-query.mjs';

test('contact list parameters are bounded and default to the first page', () => {
  assert.deepEqual(parseContactsQuery(new URLSearchParams()), {q:'', source:'all', marketing:'all', sort:'recent', page:1, perPage:25});
  assert.deepEqual(parseContactsQuery(new URLSearchParams('q=+Alice+&source=game&marketing=opposed&page=2&per_page=50')), {q:'Alice', source:'game', marketing:'opposed', sort:'recent', page:2, perPage:50});
});

test('rejects duplicate, invalid and tenant selection parameters', () => {
  for (const value of ['page=0', 'page=1&page=2', 'page=100000', 'per_page=1000', 'source=other', 'marketing=consented', 'sort=other', 'workspace_id=other', 'scope_id=other', 'q=%00', `q=${'a'.repeat(101)}`]) {
    assert.throws(() => parseContactsQuery(new URLSearchParams(value)), TypeError);
  }
});
