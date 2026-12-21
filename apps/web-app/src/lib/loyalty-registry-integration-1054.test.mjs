import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
const file = path => new URL(`../../../../${path}`, import.meta.url);

test('intégration registre #1052 : modification après premier tampon conserve les droits', async () => {
 const db=new PGlite({extensions:{btree_gist}});
 try {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create table merchant_workspaces(id text primary key);
    create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text,company_name text);
    create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,status text,role text);
    create table merchant_membership_locations(membership_id text,merchant_id text);
    insert into merchant_workspaces values ('wa'),('wb');
    insert into merchants values ('a','wa','active','Site A'),('b','wb','active','Site B');
    insert into merchant_workspace_memberships values ('m','wa','u','active','owner');
    insert into merchant_membership_locations values ('m','a');`);
  for(const name of ['20261219170000_customer_scope_foundation_1022.sql','20261220170000_crm_contacts_1033.sql']) await db.exec(await readFile(file(`supabase/migrations/${name}`),'utf8'));
  const foundation=process.env.P1051_MIGRATION_PATH || file('supabase/migrations/20261222100000_loyalty_1051.sql');
  await db.exec(await readFile(foundation,'utf8'));
  await db.exec(await readFile(file('supabase/migrations/20261222110000_loyalty_configuration_1054.sql'),'utf8'));
  const scope=(await db.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id`)).rows[0].id;
  await db.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now())`,[scope]);
  const contact=(await db.query(`insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id`,[scope])).rows[0].id;
  const create=(await db.query(`select loyalty_save_1054('u','wa','a',$1,null,3,'Café','Sur place',array['a']) id`,[scope])).rows[0].id;
  assert.ok(create);
  assert.equal((await db.query('select active from loyalty_programs_1051 where id=$1',[create])).rows[0].active,false);
  // Synthetic activation is confined to this disposable database, to exercise
  // the existing registry; no application endpoint activates programs.
  await db.query(`update loyalty_programs_1051 set active=true where id=$1`,[create]);
  await db.query(`update loyalty_program_sites_1051 set active=true where program_id=$1`,[create]);
  const stamp=key=>db.query(`select loyalty_stamp_1051('wa',$1,$2,$3,'a',$4)`,[scope,create,contact,key]);
  await stamp('one');
  await db.query(`select loyalty_save_1054('u','wa','a',$1,$2,10,'Thé','À emporter',array['a'])`,[scope,create]);
  await stamp('two'); await stamp('three');
  assert.deepEqual((await db.query(`select threshold,reward_terms from loyalty_rewards_1051`)).rows[0],{threshold:3,reward_terms:{reward:'Café',conditions:'Sur place'}});
  await stamp('four');
  assert.deepEqual((await db.query(`select threshold,reward_terms from loyalty_cycles_1051 where completed_at is null`)).rows[0],{threshold:10,reward_terms:{reward:'Thé',conditions:'À emporter'}});
 } finally { await db.close(); }
});
