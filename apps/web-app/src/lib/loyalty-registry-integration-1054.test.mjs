import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
const file = path => new URL(`../../../../${path}`, import.meta.url);

test('la version de migration P1-09 déjà exécutée reste unique', async () => {
 const names=(await readdir(file('supabase/migrations/'))).filter(name=>name.startsWith('20261222110000_'));
 assert.deepEqual(names,['20261222110000_loyalty_configuration_1054.sql']);
});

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
  const check=async path=>{
   const results=await db.exec(await readFile(file(path),'utf8'));
   const row=results.find(result=>result.rows?.length)?.rows[0];
   assert.ok(row,`résultat absent : ${path}`);
   return row;
  };
  const pre=await check('scripts/precheck-loyalty-1054.sql');
  assert.equal(pre.historique,'absent_verification_manuelle');
  assert.ok(Object.entries(pre).filter(([,v])=>typeof v==='boolean').every(([,v])=>v),JSON.stringify(pre));
  await db.exec('grant delete on public.loyalty_programs_1051 to service_role');
  assert.equal((await check('scripts/precheck-loyalty-1054.sql')).droits_configuration_service,false);
  await db.exec('revoke delete on public.loyalty_programs_1051 from service_role');
  await db.exec('create schema supabase_migrations; create table supabase_migrations.schema_migrations(version text primary key)');
  await assert.rejects(()=>check('scripts/precheck-loyalty-1054.sql'),/Version du registre 20261222100000 absente/);
  await db.exec('rollback');
  await db.exec("insert into supabase_migrations.schema_migrations values ('20261222100000'),('20261222110000')");
  await assert.rejects(()=>check('scripts/precheck-loyalty-1054.sql'),/déjà enregistrée/);
  await db.exec('rollback');
  await db.exec("delete from supabase_migrations.schema_migrations where version='20261222110000'");
  assert.equal((await check('scripts/precheck-loyalty-1054.sql')).historique,'present_version_absente');
  // Match environments that grant EXECUTE to service_role on new functions.
  await db.exec('alter default privileges in schema public grant execute on functions to service_role');
  await db.exec(await readFile(file('supabase/migrations/20261222110000_loyalty_configuration_1054.sql'),'utf8'));
  const beforeFix=await check('scripts/check-loyalty-1054.sql');
  assert.equal(beforeFix.droits_execution_conformes,false);
  const correction=await readFile(file('supabase/migrations/20261222111000_loyalty_configuration_access_1054.sql'),'utf8');
  await db.exec(correction);
  await db.exec(correction); // Safe when the targeted REVOKE was already applied manually.
  const post=await check('scripts/check-loyalty-1054.sql');
  assert.ok(Object.entries(post).filter(([,v])=>typeof v==='boolean').every(([,v])=>v),JSON.stringify(post));
  const after=await check('scripts/precheck-loyalty-1054.sql');
  assert.equal(after.colonne_absente,false); assert.equal(after.fonctions_absentes,false);
  await db.exec('grant execute on function public.loyalty_overview_1054(text,text,text,uuid) to anon');
  const unsafe=await check('scripts/check-loyalty-1054.sql');
  assert.equal(unsafe.droits_execution_conformes,false); assert.equal(unsafe.aucun_grant_fonction_inattendu,false);
  await db.exec('revoke execute on function public.loyalty_overview_1054(text,text,text,uuid) from anon');
  const scope=(await db.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id`)).rows[0].id;
  await db.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now())`,[scope]);
  const contact=(await db.query(`insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id`,[scope])).rows[0].id;
  const legacy=(await db.query(`insert into loyalty_programs_1051(workspace_id,scope_id,reward_terms) values ('wa',$1,'{}') returning id`,[scope])).rows[0].id;
  await db.query(`insert into loyalty_program_sites_1051(workspace_id,scope_id,program_id,location_id) values ('wa',$1,$2,'a')`,[scope,legacy]);
  const overview=(await db.query(`select loyalty_overview_1054('u','wa','a',$1) result`,[scope])).rows[0].result;
  assert.equal(overview.programs.find(program=>program.id===legacy).reward,'');
  assert.equal(overview.programs.find(program=>program.id===legacy).conditions,'');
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
