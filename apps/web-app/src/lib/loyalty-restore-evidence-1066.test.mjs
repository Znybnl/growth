import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assessLoyaltyRestore, REQUIRED_RESTORE_EVIDENCE } from '../../scripts/loyalty-restore-evidence-1066.mjs';

test('la reprise reste refusée pour toute preuve absente, négative ou ambiguë',()=>{
 const complete=Object.fromEntries(REQUIRED_RESTORE_EVIDENCE.map(key=>[key,true]));
 assert.equal(assessLoyaltyRestore(complete).canReopen,true);
 for(const key of REQUIRED_RESTORE_EVIDENCE) {
  for(const value of [false,null,undefined,'true',1]) {
   const result=assessLoyaltyRestore({...complete,[key]:value});
   assert.equal(result.canReopen,false); assert.ok(result.missing.includes(key));
  }
  const without={...complete}; delete without[key]; assert.equal(assessLoyaltyRestore(without).canReopen,false);
 }
 assert.equal(assessLoyaltyRestore(Object.create(complete)).canReopen,false);
 assert.equal(assessLoyaltyRestore(null).canReopen,false);
});

test('une restauration ancienne sans journal complet refuse la remise en service simulée',async()=>{
 const { PGlite } = await import('@electric-sql/pglite');
 const live=new PGlite(); let restored;
 try {
  await live.exec(`create table pilot_state(id text primary key,state text); create table session_state(id text primary key,revoked boolean); create table restriction(id text primary key);
   insert into pilot_state values('synthetic','active'); insert into session_state values('synthetic',false);`);
  const snapshot=await live.dumpDataDir();
  await live.exec(`update pilot_state set state='revoked'; update session_state set revoked=true; insert into restriction values('synthetic');`);
  restored=new PGlite({loadDataDir:snapshot});
  assert.equal((await restored.query('select state from pilot_state')).rows[0].state,'active');
  assert.equal((await restored.query('select revoked from session_state')).rows[0].revoked,false);
  assert.equal((await restored.query('select count(*)::int n from restriction')).rows[0].n,0);
  const evidence=Object.fromEntries(REQUIRED_RESTORE_EVIDENCE.map(key=>[key,true]));
  evidence.externalJournalComplete=false;
  const decision=assessLoyaltyRestore(evidence); assert.equal(decision.canReopen,false); assert.ok(decision.missing.includes('externalJournalComplete'));
 } finally { await restored?.close(); await live.close(); }
});
