import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
const file = path => new URL(`../../../../${path}`, import.meta.url);
test('loyalty registry: frozen cycle, idempotency, scope and privileges', async () => {
 const db = new PGlite({extensions:{btree_gist}});
 try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create table merchant_workspaces(id text primary key);
    create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));
    insert into merchant_workspaces values ('wa'),('wb'); insert into merchants values ('a','wa'),('b','wb');`);
  for (const migration of ['20261219170000_customer_scope_foundation_1022.sql','20261220170000_crm_contacts_1033.sql']) await db.exec(await readFile(file(`supabase/migrations/${migration}`),'utf8'));
  const check=async path=>{ const results=await db.exec(await readFile(file(path),'utf8')); const row=results.find(result=>result.rows?.length)?.rows[0]; assert.ok(row); assert.ok(Object.values(row).every(value=>value===true),JSON.stringify(row)); };
  await check('scripts/precheck-loyalty-1051.sql');
  await db.exec(await readFile(file('supabase/migrations/20261222100000_loyalty_1051.sql'),'utf8'));
  await check('scripts/check-loyalty-1051.sql');
  const a=(await db.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id`)).rows[0].id;
  const b=(await db.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wb','B','B','active',now()) returning id`)).rows[0].id;
  await db.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now()),('wb',$2,'b',now())`,[a,b]);
  const contact=(await db.query(`insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id`,[a])).rows[0].id;
  const other=(await db.query(`insert into crm_contacts(workspace_id,scope_id) values ('wb',$1) returning id`,[b])).rows[0].id;
  const program=(await db.query(`insert into loyalty_programs_1051(workspace_id,scope_id,active,threshold,reward_terms) values ('wa',$1,true,3,'{"name":"original"}') returning id`,[a])).rows[0].id;
  await db.query(`insert into loyalty_program_sites_1051 values ('wa',$1,$2,'a',true)`,[a,program]);
  const second=(await db.query(`insert into loyalty_programs_1051(workspace_id,scope_id,active,reward_terms) values ('wa',$1,true,'{}') returning id`,[a])).rows[0].id;
  await assert.rejects(()=>db.query(`insert into loyalty_program_sites_1051 values ('wa',$1,$2,'a',true)`,[a,second]),{code:'23505'});
  await assert.rejects(()=>db.query(`update loyalty_programs_1051 set threshold=2 where id=$1`,[program]),{code:'23514'});
  const call=(key, person=contact, location='a')=>db.query(`select loyalty_stamp_1051('wa',$1,$2,$3,$4,$5) result`,[a,program,person,location,key]);
  const first=(await call('one')).rows[0].result;
  assert.equal((await call('one')).rows[0].result.stamp_id,first.stamp_id);
  await assert.rejects(()=>call('one',other),/action key conflict/);
  await assert.rejects(()=>call('bad',other),/invalid contact/);
  await assert.rejects(()=>call('bad-site',contact,'b'),/invalid site/);
  await db.query(`update loyalty_programs_1051 set threshold=4,reward_terms='{"name":"new"}' where id=$1`,[program]);
  await call('two'); const third=(await call('three')).rows[0].result;
  assert.ok(third.reward_id);
  const reward=(await db.query(`select threshold,reward_terms from loyalty_rewards_1051`)).rows[0];
  assert.deepEqual(reward,{threshold:3,reward_terms:{name:'original'}});
  await call('four');
  assert.equal((await db.query(`select threshold from loyalty_cycles_1051 where completed_at is null`)).rows[0].threshold,4);
  assert.equal((await db.query(`select count(*)::int n from loyalty_stamps_1051`)).rows[0].n,4);
  for (const role of ['anon','authenticated']) {
   await db.exec(`set role ${role}`);
   await assert.rejects(()=>db.query(`select * from loyalty_stamps_1051`),{code:'42501'});
   await assert.rejects(()=>call('forbidden'),{code:'42501'});
   await db.exec('reset role');
  }
  await db.exec('set role service_role');
  await assert.rejects(()=>db.query(`delete from loyalty_rewards_1051`),{code:'42501'});
  await db.exec('reset role');
  const rollback=await readFile(file('supabase/rollback/20261222100000_loyalty_1051.sql'),'utf8');
  await assert.rejects(()=>db.exec(rollback),/Rollback refusé/);
  await db.exec('rollback');
  await db.exec('delete from loyalty_rewards_1051; delete from loyalty_stamps_1051; delete from loyalty_cycles_1051; delete from loyalty_program_sites_1051; delete from loyalty_programs_1051');
  await db.exec(rollback);
  assert.equal((await db.query("select to_regclass('public.loyalty_stamps_1051') as name")).rows[0].name,null);
 } finally { await db.close(); }
});
