import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { test } from 'node:test';
import { createSourceRecoveryLeaseReader, lockSourceRecoverySegment } from './crm-source-recovery-lease.mjs';

function fixture() {
  const active = generateKeyPairSync('ed25519');
  const next = generateKeyPairSync('ed25519');
  const target = 'fixture-db';
  const keys = new Map([['active', active.publicKey], ['next', next.publicKey]]);
  let now = 100_000;
  let fence = { target, generation: randomUUID(), revision: '2', receipt: randomUUID(), suspended: false };
  function signed(changes = {}, keyId = 'active') {
    const { generation, revision, receipt, issuedAt, expiresAt, target: audience } = {
      ...fence, issuedAt: now, expiresAt: now + 1000, ...changes,
    };
    const payload = JSON.stringify(['okado:crm:lease:v1', audience, keyId, generation, revision, receipt, issuedAt, expiresAt]);
    const signature = sign(null, Buffer.from(payload), (keyId === 'active' ? active : next).privateKey).toString('base64url');
    return { target: audience, generation, revision, receipt, issuedAt, expiresAt, keyId, signature };
  }

  let head = signed();
  let reads = 0;
  let beforeRead = async () => {};
  const reader = createSourceRecoveryLeaseReader({
    target, keys, maxLeaseMs: 1000, now: () => now,
    readHead: async () => { reads++; await beforeRead(); return head; },
    readFence: async () => fence,
  });
  return {
    reader, keys, signed, reads: () => reads, tick: () => { now += 1000; },
    head: value => { head = value; }, fence: value => { fence = value; },
    pause: fn => { beforeRead = fn; },
  };
}

test('shares the authenticated read and expires without extending a lost or unavailable witness', async () => {
  const f = fixture();
  const [one, two] = await Promise.all([f.reader.read(), f.reader.read()]);
  assert.equal(one?.revision, '2');
  assert.equal(two, one);
  assert.equal(f.reads(), 1);
  f.head(null);
  assert.equal(await f.reader.read(), one);
  f.tick();
  assert.equal(await f.reader.read(), null);
  f.head(f.signed());
  f.fence(null);
  assert.equal(await f.reader.read(), null);
});

test('rejects a stale, altered, unlimited or cross-target proof', async () => {
  const f = fixture();
  for (const head of [
    f.signed({ revision: '1' }),
    f.signed({ receipt: randomUUID() }),
    f.signed({ expiresAt: 200_000 }),
    f.signed({ target: 'other-db' }),
    { ...f.signed(), signature: 'a'.repeat(86) },
  ]) {
    f.head(head);
    assert.equal(await f.reader.read(), null);
  }
  f.head(f.signed());
  f.fence({ ...f.signed(), suspended: true });
  assert.equal(await f.reader.read(), null);
});

test('key withdrawal and invalidation also reject already cached or in-flight leases', async () => {
  const f = fixture();
  assert.ok(await f.reader.read());
  f.keys.delete('active');
  assert.equal(await f.reader.read(), null);
  f.head(f.signed({}, 'next'));
  assert.ok(await f.reader.read());
  f.reader.invalidate();
  let resolve;
  f.pause(() => new Promise(done => { resolve = done; }));
  const inFlight = f.reader.read();
  f.reader.invalidate();
  resolve();
  assert.equal(await inFlight, null);
});

test('a sync without a trusted lease cannot start a SQL read', async () => {
  const f = fixture();
  const query = async (_sql, params) => {
    assert.equal(params[0], 'shop');
    assert.equal(params[2], '2');
    return { rows: [{ state: 'ready' }] };
  };
  assert.equal(await lockSourceRecoverySegment(() => assert.fail('Unexpected SQL'), 'shop'), false);
  assert.equal(await lockSourceRecoverySegment(query, 'shop', f.reader.read), true);
  assert.equal(await lockSourceRecoverySegment(async () => { throw new Error('redacted'); }, 'shop', f.reader.read), false);
});
