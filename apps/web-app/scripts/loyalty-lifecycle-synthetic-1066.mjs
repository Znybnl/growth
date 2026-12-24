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
const databaseDir=join(tmpdir(),'okado-p1066-lifecycle-'+randomUUID());
const pg=new EmbeddedPostgres({databaseDir,user:'postgres',password:'local-test',port:56512,persistent:true});
let a,b,c,observer,started=false;
try {
 await pg.initialise(); await pg.start(); started=true;
 a=pg.getPgClient(); b=pg.getPgClient(); c=pg.getPgClient(); observer=pg.getPgClient(); await a.connect(); await b.connect(); await c.connect(); await observer.connect();
 const pid=(await b.query('select pg_backend_pid() pid')).rows[0].pid; const pidC=(await c.query('select pg_backend_pid() pid')).rows[0].pid;
 async function waitLock(target=pid){for(let i=0;i<100;i++){if((await observer.query('select wait_event_type from pg_stat_activity where pid=$1',[target])).rows[0]?.wait_event_type==='Lock') return; await new Promise(resolve=>setTimeout(resolve,50));} throw new Error('Lock not observed');}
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


 await a.query(await readFile(join(root,'supabase/migrations/20261225123000_loyalty_pilot_presentation_1066.sql'),'utf8'));
 await verifyChecks('precheck-loyalty-pilot-identity-1066.sql');
 await a.query(await readFile(join(root,'supabase/migrations/20261225124000_loyalty_pilot_identity_1066.sql'),'utf8'));
 await verifyChecks('check-loyalty-pilot-identity-1066.sql');
 await verifyChecks('precheck-loyalty-pilot-card-1066.sql');
 await a.query(await readFile(join(root,'supabase/migrations/20261225125000_loyalty_pilot_card_1066.sql'),'utf8'));
 await verifyChecks('check-loyalty-pilot-card-1066.sql');

 await a.query(await readFile(join(root,'supabase/migrations/20261225140000_loyalty_program_transition_1066.sql'),'utf8'));
 await verifyChecks('precheck-loyalty-restriction-1066.sql');
 await a.query(await readFile(join(root,'supabase/migrations/20261225150000_loyalty_identity_restriction_1066.sql'),'utf8'));
 await verifyChecks('check-loyalty-restriction-1066.sql');
 await a.query(`insert into loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id,state) values('wa',$1,'a','active')`,[scope]);
 await api(a,'stamp',randomUUID()); await api(a,'stamp',randomUUID());
 const achieved=(await api(a,'stamp',randomUUID())).rows[0].result; assert.equal(achieved.rewards.length,1);
 assert.ok((await a.query('select loyalty_pilot_card_1066($1,$2,true) result',[scope,secret])).rows[0].result);
 await a.query(`update loyalty_presentations_1062 set expires_at=now()-interval '1 second' where digest=$1`,[digest]);
 assert.equal((await api(a)).rows[0].result,null);
 await a.query(`update loyalty_presentations_1062 set expires_at=now()+interval '1 minute' where digest=$1`,[digest]);
 await a.query(`update loyalty_sessions set expires_at=now()-interval '1 second' where token_digest=$1`,[secret]);
 assert.equal((await a.query('select loyalty_pilot_card_1066($1,$2,true) result',[scope,secret])).rows[0].result,null);
 await a.query(`update loyalty_sessions set expires_at=now()+interval '1 hour' where token_digest=$1`,[secret]);
 const pending=randomUUID(), pendingDigest='c'.repeat(64);
 assert.equal((await a.query('select issue_loyalty_challenge($1,$2,$3,$4) ok',[pending,scope,'SYNTHETIC@example.test',pendingDigest])).rows[0].ok,true);
 const otherScope=(await a.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','B','B','active',now()) returning id`)).rows[0].id;
 await a.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values('wa',$1,'b',now()-interval '1 day')`,[otherScope]);
 await a.query(`insert into loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id,state) values('wa',$1,'b','active')`,[otherScope]);
 const otherIdentity=randomUUID(); await a.query(`insert into loyalty_identities(id,workspace_id,scope_id,email) values($1,'wa',$2,'synthetic@example.test')`,[otherIdentity,otherScope]);
 assert.equal((await a.query(`select loyalty_restrict_identity_1066('wa',$1,$2) ok`,[otherScope,identity])).rows[0].ok,false);
 await a.query('begin'); assert.equal((await a.query(`select loyalty_restrict_identity_1066('wa',$1,$2) ok`,[scope,identity])).rows[0].ok,true);
 let done=false,consumeDone=false;const waiting=b.query('select loyalty_pilot_card_1066($1,$2,true) result',[scope,secret]).then(x=>{done=true;return x});
 const consumeWaiting=c.query('select consume_loyalty_challenge($1,$2,$3,$4) ok',[pending,scope,pendingDigest,'d'.repeat(64)]).then(x=>{consumeDone=true;return x});
 await waitLock(); await waitLock(pidC); assert.equal(done,false); assert.equal(consumeDone,false);
 await a.query('commit');assert.equal((await waiting).rows[0].result,null);assert.equal((await consumeWaiting).rows[0].ok,false);
 assert.equal((await a.query(`select loyalty_restrict_identity_1066('wa',$1,$2) ok`,[scope,identity])).rows[0].ok,true);
 assert.equal((await a.query(`select loyalty_identity_restricted_1066('wa',$1,$2) yes`,[scope,identity])).rows[0].yes,true);
 assert.equal((await a.query(`select loyalty_identity_restricted_1066('wa',$1,$2) yes`,[otherScope,otherIdentity])).rows[0].yes,false);
 assert.equal((await a.query('select consume_loyalty_challenge($1,$2,$3,$4) ok',[pending,scope,pendingDigest,'d'.repeat(64)])).rows[0].ok,false);
 assert.equal((await a.query('select issue_loyalty_challenge($1,$2,$3,$4) ok',[randomUUID(),scope,'SYNTHETIC@example.test','e'.repeat(64)])).rows[0].ok,false);
 assert.equal((await a.query('select issue_loyalty_challenge($1,$2,$3,$4) ok',[randomUUID(),otherScope,'synthetic@example.test','f'.repeat(64)])).rows[0].ok,true);
 // A read already holding the scope lock finishes before restriction commits.
 const secondId=randomUUID(),secondToken='4'.repeat(64);
 await a.query(`insert into loyalty_identities(id,workspace_id,scope_id,email) values($1,'wa',$2,'second@example.test')`,[secondId,scope]);
 await a.query(`insert into loyalty_sessions(token_digest,workspace_id,scope_id,identity_id,expires_at) values($1,'wa',$2,$3,now()+interval '1 hour')`,[secondToken,scope,secondId]);
 await a.query('begin'); assert.ok((await a.query('select loyalty_pilot_card_1066($1,$2,true) value',[scope,secondToken])).rows[0].value);
 done=false;const restrictionAfter=b.query(`select loyalty_restrict_identity_1066('wa',$1,$2) ok`,[scope,secondId]).then(x=>{done=true;return x});
 await waitLock();assert.equal(done,false);await a.query('commit');assert.equal((await restrictionAfter).rows[0].ok,true);
 assert.equal((await a.query('select loyalty_pilot_card_1066($1,$2,true) value',[scope,secondToken])).rows[0].value,null);
 assert.equal((await a.query('select loyalty_present_1062($1,$2,$3) ok',[secret,scope,'1'.repeat(64)])).rows[0].ok,null);
 assert.equal((await api(a)).rows[0].result,null);
 assert.equal((await a.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n,3);
 assert.equal((await a.query('select count(*)::int n from loyalty_rewards_1051')).rows[0].n,1);
 assert.equal((await a.query('select count(*)::int n from loyalty_identity_contacts_1058')).rows[0].n,1);
 const oldChallenge=randomUUID(), youngChallenge=randomUUID(), otherChallenge=randomUUID();
 await a.query(`insert into loyalty_challenges(id,workspace_id,scope_id,email,code_digest,expires_at,created_at) values
 ($1,'wa',$4,'old@example.test',$5,now()-interval '3 days',now()-interval '3 days'),
 ($2,'wa',$4,'recent@example.test',$5,now()-interval '2 days',now()-interval '30 minutes'),
 ($3,'wa',$6,'other@example.test',$5,now()-interval '3 days',now()-interval '3 days')`,[oldChallenge,youngChallenge,otherChallenge,scope,'9'.repeat(64),otherScope]);
 const expiredSession='8'.repeat(64),expiredQr='7'.repeat(64);
 await a.query(`insert into loyalty_sessions(token_digest,workspace_id,scope_id,identity_id,expires_at) values($1,'wa',$2,$3,now()-interval '3 days')`,[expiredSession,scope,identity]);
 await a.query(`insert into loyalty_presentations_1062(digest,session_digest,expires_at,issued_window) values($1,$2,now()-interval '3 days',now()-interval '3 days')`,[expiredQr,expiredSession]);
 // This illustrative 24-hour cutoff is test data, not an approved policy.
 // Only this disposable embedded server can be reached by this script.
 const expiredQrCount=(await a.query(`delete from loyalty_presentations_1062 p using loyalty_sessions s where p.session_digest=s.token_digest and s.scope_id=$1 and p.expires_at<now()-interval '24 hours' and p.issued_window<now()-interval '1 minute' returning p.digest`,[scope])).rowCount;
 const expiredSessions=(await a.query(`delete from loyalty_sessions where scope_id=$1 and expires_at<now()-interval '24 hours' returning token_digest`,[scope])).rowCount;
 const expiredChallenges=(await a.query(`delete from loyalty_challenges where scope_id=$1 and expires_at<now()-interval '24 hours' and created_at<now()-interval '1 hour' returning id`,[scope])).rowCount;
 assert.equal(expiredQrCount,1);assert.equal(expiredSessions,1);assert.equal(expiredChallenges,1);
 assert.equal((await a.query('select count(*)::int n from loyalty_challenges where id=any($1::uuid[])',[[youngChallenge,otherChallenge]])).rows[0].n,2);
 assert.equal((await a.query('select count(*)::int n from loyalty_rewards_1051')).rows[0].n,1);
 // The checkout limiter is keyed by Auth user, not scope: use only a known
 // synthetic account; never infer scope ownership from the counter itself.
 const oldAuth=randomUUID();await a.query(`insert into auth.users values($1,'{}')`,[oldAuth]);
 await a.query(`insert into loyalty_checkout_limits_1062(auth_user_id,started_at,attempts) values($1,now()-interval '3 days',1)`,[oldAuth]);
 const staleLimit=(await a.query(`delete from loyalty_checkout_limits_1062 where auth_user_id=$1 and started_at<now()-interval '24 hours' and started_at<now()-interval '1 minute' returning auth_user_id`,[oldAuth])).rowCount;
 assert.equal(staleLimit,1); assert.equal((await a.query('select count(*)::int n from loyalty_checkout_limits_1062 where auth_user_id=$1',[auth])).rows[0].n,1);
 const rollback=await readFile(join(root,'scripts/rollback-loyalty-restriction-1066.sql'),'utf8');
 await a.query(`set okado.pilot_rollback_confirmed='flags_off_and_drained'`);await assert.rejects(a.query(rollback),/identity restrictions exist/);await a.query('rollback');
 // Only the disposable fixture is cleared, after verifying the safety guard.
 await a.query('delete from public.loyalty_identity_restrictions_1066'); await a.query(rollback);
 await verifyChecks('precheck-loyalty-restriction-1066.sql');
 assert.equal((await a.query('select count(*)::int n from loyalty_rewards_1051')).rows[0].n,1);
 console.log('synthetic restriction, isolation, expiry and technical purge passed');
} finally { if(a) await a.end(); if(b) await b.end(); if(c) await c.end(); if(observer) await observer.end(); if(started) execFileSync(join(dir,'node_modules','@embedded-postgres','windows-x64','native','bin','pg_ctl.exe'),['-D',databaseDir,'-m','fast','stop'],{stdio:'ignore'}); }
