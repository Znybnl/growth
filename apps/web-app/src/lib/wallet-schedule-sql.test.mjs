import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const root=new URL('../../../../',import.meta.url),read=p=>readFile(new URL(p,root),'utf8');

test('durable reconciliation resumes page by page without mutating the ledger',async()=>{
 const db=new PGlite(); try {
  for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql'])await db.exec(await read(p));
  await db.exec('create table loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid)');
  await db.exec(await read('supabase/migrations/20261225190000_wallet_sync_1076.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/precheck-wallet-schedule-1076.sql'))).rows[0]).every(Boolean));
  await db.exec(await read('supabase/migrations/20261226120000_wallet_schedule_1076.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/check-wallet-schedule-1076.sql'))).rows[0]).every(Boolean));
  await db.exec("insert into wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','apple',repeat('a',64)),('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','google',repeat('b',64)),('other','00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000013','apple',repeat('c',64))");
  await db.exec("update wallet_cards_1076 set revoked_at=now() where reference_digest=repeat('c',64)");
  assert.equal((await db.query('select wallet_reconcile_tick_1076(2) value')).rows[0].value,'page');
  const rollback=await read('supabase/rollback/20261226120000_wallet_schedule_1076.sql');
  await assert.rejects(()=>db.exec(rollback),/Rollback refusé/);await db.exec('rollback');
  await db.exec('begin');assert.equal((await db.query('select wallet_reconcile_tick_1076(2) value')).rows[0].value,'page');await db.exec('rollback');
  assert.equal((await db.query('select wallet_reconcile_tick_1076(2) value')).rows[0].value,'page');
  assert.equal((await db.query('select wallet_reconcile_tick_1076(2) value')).rows[0].value,'complete');
  assert.equal((await db.query('select wallet_reconcile_tick_1076(2) value')).rows[0].value,'idle');
  const stats=(await db.query('select wallet_sync_stats_1076() value')).rows[0].value;
  assert.equal(stats.pending,3);assert.equal(stats.retrying,0);assert.equal((await db.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n,1);
  assert.ok((await db.query('select min(version)::int n from wallet_sync_jobs_1076')).rows[0].n>=2);
  const google=(await db.query("select wallet_sync_claim_provider_1076(30,'google') value")).rows[0].value;
  assert.equal(google.provider,'google'); assert.equal((await db.query("select wallet_sync_claim_provider_1076(30,'google') value")).rows[0].value,null);
  const apple=(await db.query("select wallet_sync_claim_provider_1076(30,'apple') value")).rows[0].value;
  assert.equal(apple.provider,'apple');
  assert.equal((await db.query("select wallet_sync_claim_provider_1076(30,'unknown') value")).rows[0].value,null);
  assert.equal((await db.query('select wallet_sync_finish_1076($1,$2,$3,true,1) value',[google.cardId,google.leaseId,google.version])).rows[0].value,true);
  await db.exec('set role authenticated');await assert.rejects(()=>db.query('select wallet_sync_stats_1076()'),{code:'42501'});await db.exec('reset role');
  await db.exec(rollback);assert.equal((await db.query("select to_regclass('public.wallet_reconcile_control_1076') value")).rows[0].value,null);
 } finally {await db.close();}
});
