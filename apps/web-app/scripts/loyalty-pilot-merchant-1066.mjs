import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { join, isAbsolute } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir=process.env.P1051_PG_PACKAGE_DIR;
if (!dir || !isAbsolute(dir) || process.platform !== 'win32') throw new Error('Absolute P1051_PG_PACKAGE_DIR and Windows required');
const req=createRequire(join(dir,'package.json'));
const {default:EmbeddedPostgres}=await import(pathToFileURL(req.resolve('embedded-postgres')).href);
const databaseDir=join(tmpdir(),'okado-p1066-merchant-'+randomUUID());
const pg=new EmbeddedPostgres({databaseDir,user:'postgres',password:'local-test',port:56508,persistent:true});
let a,b,observer,started=false;
try {
 await pg.initialise(); await pg.start(); started=true;
 a=pg.getPgClient(); b=pg.getPgClient(); observer=pg.getPgClient(); await a.connect(); await b.connect(); await observer.connect();
 const pid=(await b.query('select pg_backend_pid() pid')).rows[0].pid;
 async function waitLock(){for(let i=0;i<100;i++){if((await observer.query('select wait_event_type from pg_stat_activity where pid=$1',[pid])).rows[0]?.wait_event_type==='Lock') return; await new Promise(resolve=>setTimeout(resolve,50));} throw new Error('Lock not observed');}
 await a.query(`create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth; create table auth.users(id uuid primary key,raw_app_meta_data jsonb); create table merchant_users(id text primary key);
 create table merchant_team_auth_links(auth_user_id uuid primary key references auth.users(id),merchant_user_id text not null unique references merchant_users(id));
 create table merchant_workspaces(id text primary key,stripe_subscription_status text);
 create table merchant_user_billing(user_id text primary key,trial_end_date timestamptz,subscription_current_period_end timestamptz);
 create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text not null,billing_user_id text,stripe_subscription_status text,company_name text default 'Maison',time_zone text default 'Europe/Paris');
 create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,status text,role text);
 create table merchant_membership_locations(membership_id text,merchant_id text,primary key(membership_id,merchant_id));
 insert into merchant_users values('u'); insert into merchant_workspaces values('wa','active');
 insert into merchant_user_billing values('u',null,clock_timestamp()+interval '1 day');
 insert into merchants(id,workspace_id,location_status,billing_user_id,stripe_subscription_status) values('a','wa','active','u','active'),('b','wa','active','u','active');
 insert into merchant_workspace_memberships values('m','wa','u','active','owner'); insert into merchant_membership_locations values('m','a'),('m','b');`);
 const root=process.cwd();
 for(const name of ['20261219170000_customer_scope_foundation_1022.sql','20261220170000_crm_contacts_1033.sql','20261221130000_loyalty_identity_1049.sql','20261222100000_loyalty_1051.sql','20261222110000_loyalty_configuration_1054.sql','20261223170000_loyalty_identity_contact_1058.sql']) await a.query(await readFile(join(root,'supabase/migrations',name),'utf8'));
 async function verifyChecks(name) {
  const result=await a.query(await readFile(join(root,'scripts',name),'utf8'));
  assert.ok(Object.values(result.rows[0]).every(value=>value===true),JSON.stringify(result.rows[0]));
 }
 await verifyChecks('precheck-loyalty-checkout-1062.sql');
 await a.query('alter default privileges in schema public grant all on tables to service_role; alter default privileges in schema public grant execute on functions to service_role');
 await a.query(await readFile(join(root,'supabase/migrations/20261224110000_loyalty_checkout_stamp_1062.sql'),'utf8'));
 await verifyChecks('check-loyalty-checkout-1062.sql');
 await a.query(await readFile(join(root,'supabase/migrations/20261224120000_loyalty_reward_redemption_1062.sql'),'utf8'));
 await verifyChecks('precheck-loyalty-checkout-api-1062.sql');
 await a.query(await readFile(join(root,'supabase/migrations/20261224100000_loyalty_presentation_1062.sql'),'utf8'));
 await a.query(await readFile(join(root,'supabase/migrations/20261224130000_loyalty_checkout_api_1062.sql'),'utf8'));
 await verifyChecks('check-loyalty-checkout-api-1062.sql');
 for (const name of ['20261224140000_loyalty_statistics_1063.sql','20261224150000_loyalty_statistics_cycles_1063.sql','20261224160000_loyalty_dashboard_1063.sql','20261224170000_loyalty_redemption_statistics_1063.sql','20261225120000_loyalty_pilot_authorizations_1066.sql','20261225121000_loyalty_pilot_guard_1066.sql']) await a.query(await readFile(join(root,'supabase/migrations',name),'utf8'));
 await verifyChecks('precheck-loyalty-pilot-merchant-1066.sql');
 await a.query(await readFile(join(root,'supabase/migrations/20261225122000_loyalty_pilot_merchant_1066.sql'),'utf8'));


 assert.equal((await a.query("select has_function_privilege('service_role','public.loyalty_checkout_access_1062(text,text,text,uuid)','execute') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select has_table_privilege('service_role','public.loyalty_stamp_actors_1062','select') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select has_function_privilege('anon','public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select relrowsecurity from pg_class where oid='public.loyalty_stamp_actors_1062'::regclass")).rows[0].relrowsecurity,true);
 await verifyChecks('check-loyalty-pilot-merchant-1066.sql');
 const scope=(await a.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id`)).rows[0].id;
 await a.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now()-interval '1 day')`,[scope]);
 const contact=(await a.query(`insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id`,[scope])).rows[0].id;
 const identity=randomUUID(); await a.query(`insert into loyalty_identities(id,workspace_id,scope_id,email) values ($1,'wa',$2,'synthetic@example.test')`,[identity,scope]); await a.query(`insert into loyalty_identity_contacts_1058 values('wa',$1,$2,$3)`,[scope,identity,contact]);
 const program=(await a.query(`insert into loyalty_programs_1051(workspace_id,scope_id,active,threshold,reward_terms) values ('wa',$1,true,3,'{"reward":"cafe"}') returning id`,[scope])).rows[0].id;
 await a.query(`insert into loyalty_program_sites_1051(workspace_id,scope_id,program_id,location_id,active) values('wa',$1,$2,'a',true)`,[scope,program]);
 const auth=randomUUID(), secret='a'.repeat(64), digest='b'.repeat(64);
 await a.query(`insert into auth.users values($1,'{}')`,[auth]); await a.query(`insert into merchant_team_auth_links values($1,'u')`,[auth]);
 await a.query(`insert into loyalty_sessions(token_digest,workspace_id,scope_id,identity_id,expires_at) values($1,'wa',$2,$3,clock_timestamp()+interval '1 hour')`,[secret,scope,identity]);
 assert.ok((await a.query('select loyalty_present_1062($1,$2,$3) ok',[secret,scope,digest])).rows[0].ok);
 const api=(client,operation='scan',action=null,reward=null,token=digest,workspace='wa',site='a')=>client.query('select loyalty_checkout_api_1062($1,$2,$3,$4,$5,$6,$7) result',[auth,workspace,site,token,operation,action,reward]);
 const count=async()=> (await a.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n;

 await a.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'b',now()-interval '1 day')`,[scope]);
 const save=(c,sites)=>c.query(`select loyalty_save_1054('u','wa','a',$1,null,3,'coffee','', $2) result`,[scope,sites]);
 const stats=()=>a.query(`select loyalty_statistics_1063('u','wa','a',$1,now()-interval '1 day',now()+interval '1 day',null,null) result`,[scope]);
 assert.equal((await api(a)).rows[0].result,null);
 assert.equal((await save(a,['a'])).rows[0].result,null);
 assert.equal((await stats()).rows[0].result,null);
 await a.query(`insert into loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id,state) values('wa',$1,'a','active')`,[scope]);
 assert.equal((await save(a,['a','b'])).rows[0].result,null);
 assert.equal((await stats()).rows[0].result,null);
 const first=(await api(a,'stamp',randomUUID())).rows[0].result; assert.ok(first);
 await api(a,'stamp',randomUUID()); const threshold=(await api(a,'stamp',randomUUID())).rows[0].result;
 const reward=threshold.rewards[0].id; assert.ok(reward);
 await a.query(`insert into loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id,state) values('wa',$1,'b','active')`,[scope]);
 const multisite=(await save(a,['a','b'])).rows[0].result; assert.ok(multisite);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='suspended' where location_id='b'`);
 assert.equal((await a.query(`select loyalty_save_1054('u','wa','a',$1,$2,3,'coffee','',array['a']) result`,[scope,multisite])).rows[0].result,null);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='active' where location_id='b'`);
 await a.query('begin'); await a.query(`update loyalty_pilot_authorizations_1066 set state='revoked' where location_id='b'`);
 let configDone=false; const revokedConfig=save(b,['a','b']).then(x=>{configDone=true;return x});
 await waitLock(); assert.equal(configDone,false); await a.query('commit'); assert.equal((await revokedConfig).rows[0].result,null);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='active' where location_id='b'`);
 assert.ok((await stats()).rows[0].result);
 const dashboard=(await a.query(`select loyalty_dashboard_1063('u','wa','a',$1,null,null,null,null,'30d') result`,[scope])).rows[0].result; assert.ok(dashboard);
 if(process.env.OKADO_D2_SQL_BENCHMARK==='true') {
  // The fixture contains one program, one synthetic identity and three stamps;
  // this isolated measurement does not model production network or data volume.
  const samples=[];
  for(let i=0;i<20;i++) {
   const result=await a.query(`explain (analyze,format json) select loyalty_dashboard_1063('u','wa','a',$1,null,null,null,null,'30d')`,[scope]);
   samples.push(result.rows[0]['QUERY PLAN'][0]['Execution Time']);
  }
  samples.sort((x,y)=>x-y);
  console.log(JSON.stringify({fixture:'one-program-three-stamps',metric:'postgres-execution-ms',n:samples.length,median:samples[9],p75:samples[14],p95:samples[18]}));
  const emptyProgram=(await a.query(`insert into loyalty_programs_1051(workspace_id,scope_id,active,threshold,reward_terms) values('wa',$1,false,3,'{"reward":"test"}') returning id`,[scope])).rows[0].id;
  await a.query(`insert into loyalty_program_sites_1051(workspace_id,scope_id,program_id,location_id,active,selected) values('wa',$1,$2,'a',false,true)`,[scope,emptyProgram]);
  const emptyDashboard=(await a.query(`select loyalty_dashboard_1063('u','wa','a',$1,null,null,$2,null,'30d') result`,[scope,emptyProgram])).rows[0].result;
  assert.ok(emptyDashboard); assert.equal(emptyDashboard.totals.stamps,0);
  const empty=[];
  for(let i=0;i<20;i++) {
   const result=await a.query(`explain (analyze,format json) select loyalty_dashboard_1063('u','wa','a',$1,null,null,$2,null,'30d')`,[scope,emptyProgram]);
   empty.push(result.rows[0]['QUERY PLAN'][0]['Execution Time']);
  }
  empty.sort((x,y)=>x-y);
  console.log(JSON.stringify({fixture:'program-without-activity',metric:'postgres-execution-ms',n:empty.length,median:empty[9],p75:empty[14],p95:empty[18]}));
  await a.query('delete from loyalty_program_sites_1051 where program_id=$1',[emptyProgram]);
  await a.query('delete from loyalty_programs_1051 where id=$1',[emptyProgram]);
 }
 await a.query('begin'); await a.query(`update loyalty_pilot_authorizations_1066 set state='revoked' where location_id='a'`);
 let done=false; const blocked=api(b,'stamp',randomUUID()).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); assert.equal((await blocked).rows[0].result,null);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='active' where location_id='a'`);
 await a.query('begin'); assert.ok((await api(a,'stamp',randomUUID())).rows[0].result);
 done=false; const suspend=b.query(`update loyalty_pilot_authorizations_1066 set state='suspended' where location_id='a'`).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); await suspend;
 assert.equal((await api(a,'stamp',randomUUID())).rows[0].result,null);
 assert.equal((await save(a,['a'])).rows[0].result,null);
 assert.equal((await api(a,'redeem',randomUUID(),reward)).rows[0].result,null);
 assert.equal((await stats()).rows[0].result,null);
 assert.equal(await count(),4);
 assert.equal((await a.query('select count(*)::int n from loyalty_rewards_1051')).rows[0].n,1);
 assert.equal((await a.query('select count(*)::int n from loyalty_reward_redemptions_1062')).rows[0].n,0);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='active' where location_id='a'`);
 assert.equal((await api(a,'redeem',randomUUID(),reward)).rows[0].result.result.status,'used');
 assert.equal((await a.query("select has_function_privilege('service_role','public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text)','execute') ok")).rows[0].ok,false);
 assert.equal((await a.query("select has_function_privilege('service_role','public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') ok")).rows[0].ok,false);
 assert.equal((await a.query("select has_table_privilege('service_role','public.loyalty_programs_1051','update') ok")).rows[0].ok,false);
 // Presentation issuance takes pilot locks in the same transaction as the
 // existing session and token rotation checks; reads never mutate stamps.
 await verifyChecks('precheck-loyalty-pilot-presentation-1066.sql');
 await a.query(await readFile(join(root,'supabase/migrations/20261225123000_loyalty_pilot_presentation_1066.sql'),'utf8'));
 await verifyChecks('check-loyalty-pilot-presentation-1066.sql');
 const present=(client,token)=>client.query('select loyalty_present_1062($1,$2,$3) result',[secret,scope,token]);
 const token1='c'.repeat(64),token2='d'.repeat(64),token3='e'.repeat(64);
 assert.ok((await present(a,token1)).rows[0].result);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='suspended' where location_id='b'`);
 assert.equal((await present(a,token2)).rows[0].result,null);
 assert.equal((await a.query('select digest from loyalty_presentations_1062 where session_digest=$1',[secret])).rows[0].digest,token1);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='active' where location_id='b'`);
 await a.query('begin'); await a.query(`update loyalty_pilot_authorizations_1066 set state='revoked' where location_id='a'`);
 let presentDone=false; const revokedPresent=present(b,token2).then(x=>{presentDone=true;return x});
 await waitLock(); assert.equal(presentDone,false); await a.query('commit'); assert.equal((await revokedPresent).rows[0].result,null);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='active' where location_id='a'`);
 await a.query('begin'); assert.ok((await present(a,token2)).rows[0].result);
 presentDone=false; const revokeAfter=b.query(`update loyalty_pilot_authorizations_1066 set state='revoked' where location_id='a'`).then(x=>{presentDone=true;return x});
 await waitLock(); assert.equal(presentDone,false); await a.query('commit'); await revokeAfter;
 assert.equal((await present(a,token3)).rows[0].result,null);
 assert.equal((await a.query('select digest from loyalty_presentations_1062 where session_digest=$1',[secret])).rows[0].digest,token2);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='active' where location_id='a'`);
 await a.query('begin'); await a.query(`update loyalty_pilot_authorizations_1066 set state='active' where location_id='a'`);
 await a.query(`update loyalty_sessions set revoked_at=clock_timestamp() where token_digest=$1`,[secret]);
 const sessionRevoked=present(b,token3); await waitLock(); await a.query('commit'); assert.equal((await sessionRevoked).rows[0].result,null);
 assert.equal(await count(),4);
 const presentationRollback=await readFile(join(root,'scripts/rollback-loyalty-pilot-presentation-1066.sql'),'utf8');
 await assert.rejects(a.query(presentationRollback),/Rollback refused/); await a.query('rollback');
 await a.query(`set okado.pilot_rollback_confirmed='flags_off_and_drained'`); await a.query(presentationRollback);
 await verifyChecks('precheck-loyalty-pilot-presentation-1066.sql');
 const rollback=await readFile(join(root,'scripts/rollback-loyalty-pilot-merchant-1066.sql'),'utf8');
 await a.query('reset okado.pilot_rollback_confirmed');
 await assert.rejects(a.query(rollback),/Rollback refused/); await a.query('rollback');
 await a.query(`set okado.pilot_rollback_confirmed='flags_off_and_drained'`); await a.query(rollback);
 assert.equal((await a.query("select to_regprocedure('public.loyalty_pilot_scope_allowed_1066(text,uuid)') is null ok")).rows[0].ok,true);
 console.log('merchant pilot transaction checks passed');
} finally { if(a) await a.end(); if(b) await b.end(); if(observer) await observer.end(); if(started) execFileSync(join(dir,'node_modules','@embedded-postgres','windows-x64','native','bin','pg_ctl.exe'),['-D',databaseDir,'-m','fast','stop'],{stdio:'ignore'}); }
