import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processWalletSync } from './wallet-sync-worker.ts';
const claim={cardId:'card',leaseId:'lease',version:'4',provider:'google',revoked:false,projection:{commerce:'test',stamps:1,threshold:5,reward:'café',conditions:'',availableRewards:0}};
test('projection failure retries without a business mutation',async()=>{
 const calls=[]; const store={claim:async()=>claim,finish:async(c,ok,seconds)=>{calls.push([c,ok,seconds]);return true;}};
 const transport={synchronize:async()=>{throw Error('offline');},deactivate:async()=>assert.fail()};
 assert.equal(await processWalletSync(store,{google:transport,apple:transport}),'retry');
 assert.deepEqual(calls,[[claim,false,60]]);
});
test('revoked card is deactivated and stale acknowledgements are rejected',async()=>{
 const calls=[]; const store={claim:async()=>({...claim,revoked:true,projection:null}),finish:async()=>false};
 const transport={synchronize:async()=>assert.fail(),deactivate:async(...a)=>calls.push(a)};
 assert.equal(await processWalletSync(store,{google:transport,apple:transport}),'stale');
 assert.deepEqual(calls,[['card','4']]);
});
