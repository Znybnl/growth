import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';

const file=path=>readFile(new URL(`../../../../${path}`,import.meta.url),'utf8');
test('loyalty summary requires an explicit identity link and renewed authorization',async()=>{
  const db=new PGlite();
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role;
      create schema auth;create table auth.users(id uuid primary key,raw_app_meta_data jsonb);
      create table merchant_team_auth_links(auth_user_id uuid,merchant_user_id text);
      create table crm_contacts(id uuid primary key,workspace_id text,scope_id uuid);
      create table loyalty_identity_contacts_1058(workspace_id text,scope_id uuid,identity_id uuid,contact_id uuid);
      create table loyalty_programs_1051(id uuid primary key,workspace_id text,scope_id uuid,active boolean,threshold int,reward_terms jsonb);
      create table loyalty_program_sites_1051(workspace_id text,scope_id uuid,program_id uuid,location_id text,selected boolean);
      create table loyalty_cycles_1051(id uuid,workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,threshold int,reward_terms jsonb,completed_at timestamptz);
      create table loyalty_stamps_1051(workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,cycle_id uuid);
      create table loyalty_rewards_1051(id uuid,workspace_id text,scope_id uuid,program_id uuid,contact_id uuid);
      create table loyalty_reward_redemptions_1062(reward_id uuid);
      create table test_access(allowed boolean,restricted boolean,bridge boolean);
      insert into test_access values(true,false,false);
      create function public.loyalty_checkout_access_1062(text,text,text,uuid) returns boolean language sql as $$select allowed and $1='merchant-a' and $2='wa' and $3='site-a' from test_access$$;
      create function public.loyalty_identity_restricted_1066(text,uuid,uuid) returns boolean language sql as $$select restricted from test_access$$;
      create function public.contacts_history_is_projection_1091(uuid) returns boolean language sql as $$select bridge from test_access$$;
      insert into auth.users values ('00000000-0000-4000-8000-000000000001','{"merchant_user_id":"merchant-a"}');
      insert into crm_contacts values ('00000000-0000-4000-8000-000000000002','wa','00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000009','wa','00000000-0000-4000-8000-000000000003');
      insert into loyalty_identity_contacts_1058 values ('wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002');
      insert into loyalty_programs_1051 values ('00000000-0000-4000-8000-000000000005','wa','00000000-0000-4000-8000-000000000003',true,3,'{"reward":"Récompense fictive"}');
      insert into loyalty_program_sites_1051 values ('wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000005','site-a',true);
      insert into loyalty_cycles_1051 values ('00000000-0000-4000-8000-000000000006','wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000002',3,'{"reward":"Récompense fictive"}',null);
      insert into loyalty_stamps_1051 select 'wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000006' from generate_series(1,2);
      insert into loyalty_rewards_1051 values ('00000000-0000-4000-8000-000000000007','wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000002');`);
    await db.exec(await file('supabase/migrations/20261229250000_contacts_loyalty_summary_1091.sql'));
    const read=async(contact='00000000-0000-4000-8000-000000000002',site='site-a')=>(await db.query('select public.contacts_loyalty_summary_1091($1,$2,$3,$4) result',['00000000-0000-4000-8000-000000000001','wa',site,contact])).rows[0].result;
    assert.deepEqual(await read(),{programs:[{active:true,threshold:3,stamps:2,reward:'Récompense fictive',availableRewards:1}]});
    assert.equal(await read('00000000-0000-4000-8000-000000000009'),null);
    assert.equal(await read(undefined,'site-b'),null);
    await db.exec('update test_access set restricted=true');assert.equal(await read(),null);
    await db.exec('update test_access set restricted=false,bridge=true');assert.equal(await read(),null);
    await db.exec('update test_access set bridge=false,allowed=false');assert.equal(await read(),null);
    await db.exec('set role anon');await assert.rejects(()=>read(),{code:'42501'});await db.exec('reset role');
    await db.exec(await file('supabase/rollback/20261229250000_contacts_loyalty_summary_1091.sql'));
  } finally {await db.close();}
});
