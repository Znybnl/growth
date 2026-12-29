import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appleWalletSyncTransport } from './apple-wallet-sync.ts';
import { processWalletSync } from './wallet-sync-worker.ts';

test('Apple notification failures retry the common job without replaying ledger mutations', async () => {
  const calls = [];
  const store = {
    publish: async (...args) => { calls.push(['publish', ...args]); return [
      {registrationId:'a', pushToken:'synthetic-a', tokenRevision:{cardId:'card',keyVersion:'v1',ciphertext:'one'}},
      {registrationId:'b', pushToken:'synthetic-b', tokenRevision:{cardId:'card',keyVersion:'v1',ciphertext:'two'}},
    ]; },
    removeInvalid: async (...args) => calls.push(['remove', ...args]),
  };
  const push = {send: async token => token.endsWith('a') ? 'invalid-token' : 'retry'};
  const transport = appleWalletSyncTransport(store, push);
  const claim={cardId:'card',leaseId:'lease',version:'4',provider:'apple',revoked:false,projection:{}};
  const queue={claim:async()=>claim,finish:async(c,ok)=>{ calls.push(['finish',ok]); return true; }};
  assert.equal(await processWalletSync(queue,{apple:transport,google:transport}),'retry');
  assert.deepEqual(calls,[['publish','card','4',false],['remove','a',{cardId:'card',keyVersion:'v1',ciphertext:'one'}],['finish',false]]);
});

test('revocation publishes and repeated notifications are safe', async () => {
  const calls=[];
  const transport=appleWalletSyncTransport({publish:async (...args)=>{calls.push(args);return [];},removeInvalid:async()=>assert.fail()}, {send:async()=>assert.fail()});
  await transport.deactivate('card','5');
  await transport.deactivate('card','5');
  assert.deepEqual(calls,[['card','5',true],['card','5',true]]);
});
