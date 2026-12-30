import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Test-only adapter; caller must use an isolated synthetic database. These
// interfaces are not an operational witness or a production reader.
export async function verifySyntheticSourceContract1091(query) {
  const file=path=>readFile(new URL(`../../../${path}`,import.meta.url),'utf8');
  await query(await file('apps/web-app/scripts/crm-source-recovery-fixture.sql'));
  const gen='00000000-0000-4000-8000-000000000011',receipt='00000000-0000-4000-8000-000000000012';
  const erased='a'.repeat(64),live='b'.repeat(64);
  await query('insert into crm_source_recovery_fixture.checkpoint values (true,$1,1,$2)',[gen,receipt]);
  await query("insert into crm_source_recovery_fixture.coverage values ('wa','leads')");
  await query("insert into crm_source_recovery_fixture.erasure values ($1,1)",[erased]);
  await query("insert into crm_source_recovery_fixture.historical_row values ('a1','wa','leads',$1,'person@example.test'),('a2','wa','leads',$2,'person@example.test')",[erased,live]);
  const sql=await file('apps/web-app/src/lib/fixtures/contacts-source-contract-1091.sql');
  const input=['user-a','wa','site-a',gen,1,receipt,'2099-01-01T00:00:00Z'];
  const read=async p=>(await query(sql,p)).rows[0];
  const healthy=await read(input);
  assert.equal(healthy.state,'ready');assert.equal(healthy.incomplete,false);
  assert.equal(healthy.groups,1);assert.equal(healthy.sources,1);assert.equal(healthy.old_name_matches,0);
  assert.deepEqual(healthy.rows[0].firstNames,['Jean']);
  const expired=[...input];expired[6]='2000-01-01T00:00:00Z';
  assert.equal((await read(expired)).state,'unavailable');assert.equal((await read(expired)).sources,0);
  const unauthorized=[...input];unauthorized[2]='site-b';
  assert.equal((await read(unauthorized)).state,'unauthorized');assert.equal((await read(unauthorized)).sources,0);
  await query("update merchant_workspace_memberships set status='suspended' where id='ma'");
  assert.equal((await read(input)).state,'unauthorized');assert.equal((await read(input)).sources,0);
  await query("update merchant_workspace_memberships set status='active' where id='ma'");
  await query("insert into crm_source_recovery_fixture.historical_row values ('a3','wa','leads',null,'unknown@example.test')");
  const uncertain=await read(input);assert.equal(uncertain.incomplete,true);assert.equal(uncertain.sources,1);
  await query("delete from crm_source_recovery_fixture.coverage where workspace_id='wa' and segment='leads'");
  const uncovered=await read(input);assert.equal(uncovered.state,'uncovered');assert.equal(uncovered.incomplete,true);assert.equal(uncovered.sources,0);
  await query('drop schema crm_source_recovery_fixture cascade');
}
