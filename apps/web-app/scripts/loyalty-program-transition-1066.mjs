import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { join, isAbsolute } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir=process.env.P1051_PG_PACKAGE_DIR;
const ci=process.env.CI==='true' && process.env.OKADO_LOYALTY_CI==='true' && process.env.PGHOST==='127.0.0.1' && process.env.PGDATABASE==='okado_loyalty_ci_p113';
if (!ci && (!dir || !isAbsolute(dir) || process.platform !== 'win32')) throw new Error('Disposable local PostgreSQL required');
let pg, databaseDir;
if(ci) {
 const {Client}=createRequire(import.meta.url)('pg');
 pg={initialise:async()=>{},start:async()=>{},getPgClient:()=>new Client()};
} else {
 const req=createRequire(join(dir,'package.json'));
 const {default:EmbeddedPostgres}=await import(pathToFileURL(req.resolve('embedded-postgres')).href);
 databaseDir=join(tmpdir(),'okado-p1066-transition-'+randomUUID());
 pg=new EmbeddedPostgres({databaseDir,user:'postgres',password:'local-test',port:56511,persistent:true});
}
let a,b,observer,started=false;
try {
 await pg.initialise(); await pg.start(); started=true;
 a=pg.getPgClient(); b=pg.getPgClient(); observer=pg.getPgClient(); await a.connect(); await b.connect(); await observer.connect();
 if(ci && (await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n!==0) throw new Error('CI database is not empty');
 const pid=(await b.query('select pg_backend_pid() pid')).rows[0].pid;
 async function waitLock(){for(let i=0;i<100;i++){if((await observer.query('select wait_event_type from pg_stat_activity where pid=$1',[pid])).rows[0]?.wait_event_type==='Lock') return; await new Promise(resolve=>setTimeout(resolve,50));} throw new Error('Lock not observed');}
 await a.query(`do $$ begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if; if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if; if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role bypassrls; end if; end $$;
 create schema auth; create table auth.users(id uuid primary key,raw_app_meta_data jsonb); create table merchant_users(id text primary key);
 create table merchant_team_auth_links(auth_user_id uuid primary key references auth.users(id),merchant_user_id text not null unique references merchant_users(id));
 create table merchant_workspaces(id text primary key,stripe_subscription_status text);
 create table merchant_user_billing(user_id text primary key,trial_end_date timestamptz,subscription_current_period_end timestamptz);
 create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text not null,billing_user_id text,stripe_subscription_status text,company_name text default 'Maison',time_zone text default 'Europe/Paris');
 create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,status text,role text);
 create table merchant_membership_locations(membership_id text,merchant_id text,primary key(membership_id,merchant_id));
 insert into merchant_users values('u'); insert into merchant_workspaces values('wa','active');
 insert into merchant_user_billing values('u',null,clock_timestamp()+interval '1 day');
 insert into merchants(id,workspace_id,location_status,billing_user_id,stripe_subscription_status) values('a','wa','active','u','active');
 insert into merchant_workspace_memberships values('m','wa','u','active','cashier'); insert into merchant_membership_locations values('m','a');`);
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
 for (const name of ['20261224140000_loyalty_statistics_1063.sql','20261224150000_loyalty_statistics_cycles_1063.sql','20261224160000_loyalty_dashboard_1063.sql','20261224170000_loyalty_redemption_statistics_1063.sql','20261225120000_loyalty_pilot_authorizations_1066.sql','20261225121000_loyalty_pilot_guard_1066.sql','20261225122000_loyalty_pilot_merchant_1066.sql','20261225123000_loyalty_pilot_presentation_1066.sql','20261225124000_loyalty_pilot_identity_1066.sql','20261225125000_loyalty_pilot_card_1066.sql']) {
  if(name.startsWith('20261225120000')) await verifyChecks('precheck-loyalty-prerequisites-1066.sql');
  if(name.startsWith('20261225121000')) await verifyChecks('precheck-loyalty-pilot-guard-1066.sql');
  await a.query(await readFile(join(root,'supabase/migrations',name),'utf8'));
  if(name.startsWith('20261225121000')) await verifyChecks('check-loyalty-pilot-guard-1066.sql');
 }

 assert.equal((await a.query("select has_function_privilege('service_role','public.loyalty_checkout_access_1062(text,text,text,uuid)','execute') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select has_table_privilege('service_role','public.loyalty_stamp_actors_1062','select') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select has_function_privilege('anon','public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select relrowsecurity from pg_class where oid='public.loyalty_stamp_actors_1062'::regclass")).rows[0].relrowsecurity,true);
 const scope=(await a.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id`)).rows[0].id;
 await a.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now()-interval '1 day')`,[scope]);
 await a.query(`insert into loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id,state) values('wa',$1,'a','active')`,[scope]);
 const contact=(await a.query(`insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id`,[scope])).rows[0].id;
 const identity=randomUUID(); await a.query(`insert into loyalty_identities(id,workspace_id,scope_id,email) values ($1,'wa',$2,'synthetic@example.test')`,[identity,scope]); await a.query(`insert into loyalty_identity_contacts_1058 values('wa',$1,$2,$3)`,[scope,identity,contact]);
 const program=(await a.query(`insert into loyalty_programs_1051(workspace_id,scope_id,active,threshold,reward_terms) values ('wa',$1,true,3,'{"reward":"cafe"}') returning id`,[scope])).rows[0].id;
 await a.query(`insert into loyalty_program_sites_1051(workspace_id,scope_id,program_id,location_id,active) values('wa',$1,$2,'a',true)`,[scope,program]);
 const auth=randomUUID(), secret='a'.repeat(64), digest='b'.repeat(64);
 await a.query(`insert into auth.users values($1,'{}')`,[auth]); await a.query(`insert into merchant_team_auth_links values($1,'u')`,[auth]);
 await a.query(`insert into loyalty_sessions(token_digest,workspace_id,scope_id,identity_id,expires_at) values($1,'wa',$2,$3,clock_timestamp()+interval '1 hour')`,[secret,scope,identity]);
 assert.ok((await a.query('select loyalty_present_1062($1,$2,$3) ok',[secret,scope,digest])).rows[0].ok);
 const api=(client,operation='scan',action=null,reward=null,token=digest,workspace='wa',site='a')=>client.query('select loyalty_checkout_api_1062($1,$2,$3,$4,$5,$6,$7) result',[auth,workspace,site,token,operation,action,reward]);

 await verifyChecks('precheck-loyalty-pilot-admin-1066.sql');

 await verifyChecks('precheck-loyalty-program-transition-1066.sql');
 await a.query(await readFile(join(root,'supabase/migrations/20261225140000_loyalty_program_transition_1066.sql'),'utf8'));
 await verifyChecks('check-loyalty-program-transition-1066.sql');
 await verifyChecks('precheck-loyalty-restriction-1066.sql');
 await a.query(await readFile(join(root,'supabase/migrations/20261225150000_loyalty_identity_restriction_1066.sql'),'utf8'));
 await verifyChecks('check-loyalty-restriction-1066.sql');
 await a.query(`update merchant_workspace_memberships set role='owner' where id='m'`);
 await a.query(`update loyalty_programs_1051 set active=false,reward_terms='{\"reward\":\"cafe\",\"conditions\":\"\"}' where id=$1`,[program]);
 await a.query(`update loyalty_program_sites_1051 set active=false where program_id=$1`,[program]);
 const transition=(client,p=program,activate=true,sc=scope)=>client.query(`select loyalty_program_transition_1066('u','wa','a',$1,$2,$3) result`,[sc,p,activate]);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='revoked'`); assert.equal((await transition(a)).rows[0].result,'unavailable');
 await a.query(`update loyalty_pilot_authorizations_1066 set state='active'; update merchant_workspace_memberships set role='cashier' where id='m'`); assert.equal((await transition(a)).rows[0].result,'unavailable');
 await a.query(`update merchant_workspace_memberships set role='owner' where id='m'; update merchant_user_billing set subscription_current_period_end=now()-interval '1 second'`); assert.equal((await transition(a)).rows[0].result,'billing');
 await a.query(`update merchant_user_billing set subscription_current_period_end=now()+interval '1 day'`); assert.equal((await transition(a,program,true,randomUUID())).rows[0].result,'unavailable');
 await a.query(`update loyalty_programs_1051 set reward_terms='{}' where id=$1`,[program]); assert.equal((await transition(a)).rows[0].result,'invalid');
 await a.query(`update loyalty_programs_1051 set reward_terms='{\"reward\":\"cafe\",\"conditions\":\"\"}' where id=$1`,[program]);
 await a.query(`insert into merchants(id,workspace_id,location_status,billing_user_id,stripe_subscription_status) values('b','wa','active','u','active'); insert into merchant_membership_locations values('m','b')`);
 await a.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values('wa',$1,'b',now()-interval '1 day')`,[scope]);
 await a.query(`insert into loyalty_program_sites_1051(workspace_id,scope_id,program_id,location_id,active,selected) values('wa',$1,$2,'b',false,true)`,[scope,program]);
 assert.equal((await transition(a)).rows[0].result,'pilot');
 assert.equal((await a.query('select active from loyalty_programs_1051 where id=$1',[program])).rows[0].active,false);
 assert.equal((await a.query('select count(*)::int n from loyalty_program_sites_1051 where program_id=$1 and active',[program])).rows[0].n,0);
 await a.query(`insert into loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id,state) values('wa',$1,'b','active')`,[scope]);
 const competitor=(await a.query(`insert into loyalty_programs_1051(workspace_id,scope_id,threshold,reward_terms) values('wa',$1,3,'{\"reward\":\"tea\",\"conditions\":\"\"}') returning id`,[scope])).rows[0].id;
 await a.query(`insert into loyalty_program_sites_1051(workspace_id,scope_id,program_id,location_id,active,selected) values('wa',$1,$2,'a',false,true)`,[scope,competitor]);
 await a.query('begin'); assert.equal((await transition(a)).rows[0].result,'ok'); let done=false;
 const competing=transition(b,competitor).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); assert.equal((await competing).rows[0].result,'conflict');
 assert.equal((await a.query('select active from loyalty_programs_1051 where id=$1',[competitor])).rows[0].active,false);
 assert.equal((await a.query('select count(*)::int n from loyalty_program_sites_1051 where program_id=$1 and active',[competitor])).rows[0].n,0);
 assert.equal((await transition(a)).rows[0].result,'ok');
 assert.equal((await a.query(`select loyalty_save_1054('u','wa','a',$1,$2,3,'cafe','',array['a']) result`,[scope,program])).rows[0].result,null);
 assert.equal((await transition(a,program,false)).rows[0].result,'ok');
 await a.query('begin'); await a.query(`update loyalty_pilot_authorizations_1066 set state='revoked' where location_id='b'`); done=false;
 const revoked=transition(b).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); assert.equal((await revoked).rows[0].result,'pilot');
 assert.equal((await a.query('select active from loyalty_programs_1051 where id=$1',[program])).rows[0].active,false);
 await a.query(`update loyalty_pilot_authorizations_1066 set state='active' where location_id='b'`);
 assert.equal((await transition(a)).rows[0].result,'ok');
 // One synthetic customer traverses identification, card, QR, stamps, reward and statistics after activation.
 const challenge=randomUUID(), codeDigest='c'.repeat(64), sessionDigest='d'.repeat(64), flowQr='e'.repeat(64);
 assert.equal((await a.query('select issue_loyalty_challenge($1,$2,$3,$4) ok',[challenge,scope,'synthetic@example.test',codeDigest])).rows[0].ok,true);
 assert.equal((await a.query('select consume_loyalty_challenge($1,$2,$3,$4) ok',[challenge,scope,codeDigest,sessionDigest])).rows[0].ok,true);
 assert.ok((await a.query('select loyalty_pilot_card_1066($1,$2,true) result',[scope,sessionDigest])).rows[0].result);
 assert.ok((await a.query('select loyalty_present_1062($1,$2,$3) ok',[sessionDigest,scope,flowQr])).rows[0].ok);
 await api(a,'stamp',randomUUID(),null,flowQr); await api(a,'stamp',randomUUID(),null,flowQr); const award=(await api(a,'stamp',randomUUID(),null,flowQr)).rows[0].result; assert.equal(award.rewards.length,1);
 await a.query('begin'); assert.ok((await api(a,'stamp',randomUUID())).rows[0].result); done=false;
 const stopping=transition(b,program,false).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); assert.equal((await stopping).rows[0].result,'ok');
 assert.equal((await api(a,'stamp',randomUUID())).rows[0].result,null); assert.equal((await transition(a,program,false)).rows[0].result,'ok');
 const card=(await a.query('select loyalty_pilot_card_1066($1,$2,true) result',[scope,secret])).rows[0].result;
 assert.equal(card.programs[0].active,false); assert.equal(card.programs[0].rewards.length,1); assert.equal(card.programs[0].stamps,1);
 assert.equal((await a.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n,4); assert.equal((await a.query('select count(*)::int n from loyalty_rewards_1051')).rows[0].n,1);
 assert.equal((await transition(a)).rows[0].result,'ok'); assert.equal((await api(a)).rows[0].result.program.stamps,1);
 assert.equal((await api(a,'redeem',randomUUID(),award.rewards[0].id,flowQr)).rows[0].result.result.status,'used');
 assert.ok((await a.query(`select loyalty_dashboard_1063('u','wa','a',$1,null,null,null,null,'30d') result`,[scope])).rows[0].result);
 assert.equal((await a.query('select count(*)::int n from loyalty_reward_redemptions_1062')).rows[0].n,1);
 await a.query(`update merchant_user_billing set subscription_current_period_end=now()-interval '1 second'`);
 assert.equal((await transition(a,program,false)).rows[0].result,'ok'); assert.equal((await transition(a)).rows[0].result,'billing');
 await a.query(`update merchant_user_billing set subscription_current_period_end=now()+interval '1 day'`); assert.equal((await transition(a)).rows[0].result,'ok');
 // Restriction waits for a transaction holding the scope and preserves acquired facts.
 await a.query('begin'); await a.query('select 1 from customer_scopes where id=$1 for update',[scope]); done=false;
 const restriction=b.query("select loyalty_restrict_identity_1066('wa',$1,$2) result",[scope,identity]).then(x=>{done=true;return x});
 await waitLock(); assert.equal(done,false); await a.query('commit'); assert.equal((await restriction).rows[0].result,true);
 assert.equal((await a.query('select issue_loyalty_challenge($1,$2,$3,$4) result',[randomUUID(),scope,'synthetic@example.test',codeDigest])).rows[0].result,false);
 assert.equal((await a.query('select loyalty_pilot_card_1066($1,$2,true) result',[scope,sessionDigest])).rows[0].result,null);
 assert.equal((await a.query('select loyalty_present_1062($1,$2,$3) result',[sessionDigest,scope,'f'.repeat(64)])).rows[0].result,null);
 assert.equal((await api(a,'stamp',randomUUID(),null,flowQr)).rows[0].result,null);
 assert.equal((await a.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n,4);
 assert.equal((await a.query('select count(*)::int n from loyalty_rewards_1051')).rows[0].n,1);
 assert.equal((await a.query('select count(*)::int n from loyalty_reward_redemptions_1062')).rows[0].n,1);
 await a.query('set role service_role'); await assert.rejects(a.query(`update loyalty_programs_1051 set active=false where id=$1`,[program]),/permission denied/); await a.query('reset role');
 const rollback=await readFile(join(root,'scripts/rollback-loyalty-program-transition-1066.sql'),'utf8'); await assert.rejects(a.query(rollback),/Rollback refused/); await a.query('rollback');
 await a.query(`set okado.pilot_rollback_confirmed='flags_off_and_drained'`); await assert.rejects(a.query(rollback),/active loyalty programs/); await a.query('rollback');
 await a.query(`update loyalty_programs_1051 set active=false; update loyalty_program_sites_1051 set active=false`); await a.query(rollback); await verifyChecks('precheck-loyalty-program-transition-1066.sql');
 console.log('program transitions, pilot checks, concurrency and acquired rights passed');
} finally { if(a) await a.end(); if(b) await b.end(); if(observer) await observer.end(); if(started && !ci) execFileSync(join(dir,'node_modules','@embedded-postgres','windows-x64','native','bin','pg_ctl.exe'),['-D',databaseDir,'-m','fast','stop'],{stdio:'ignore'}); }
