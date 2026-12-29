import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectWalletPass } from './wallet-pass-projection.ts';

const registry = { commerce: 'Commerce test', stamps: 2, threshold: 5, reward: 'Café', conditions: 'Sur place', rewards: [{ status: 'available' }, { status: 'used' }] };

test('projects frozen cycle terms and only available rewards', () => {
  assert.deepEqual(projectWalletPass(registry), { commerce: 'Commerce test', stamps: 2, threshold: 5, reward: 'Café', conditions: 'Sur place', availableRewards: 1 });
});

test('rejects invalid counts and unknown reward states', () => {
  for (const invalid of [{ stamps: -1 }, { threshold: 0 }, { stamps: 5 }, { stamps: 1.5 }, { rewards: [{ status: 'unknown' }] }]) {
    assert.throws(() => projectWalletPass({ ...registry, ...invalid }));
  }
});
