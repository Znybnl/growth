import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { join, isAbsolute } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import ts from 'typescript';
const dir=process.env.P1051_PG_PACKAGE_DIR;
const ci=process.env.OKADO_LOYALTY_CI==='true' && process.env.PGHOST==='127.0.0.1' && process.env.PGDATABASE==='okado_loyalty_checkout_ci';
if (!ci && (!dir || !isAbsolute(dir) || process.platform !== 'win32')) throw new Error('Disposable Wallet CI database or absolute P1051_PG_PACKAGE_DIR and Windows required');
const databaseDir=join(tmpdir(),'okado-p1062-api-'+randomUUID());
let pg,a,b,observer,started=false;
try {
 if (ci) {
  const {Client}=createRequire(import.meta.url)('pg'); a=new Client(); b=new Client(); observer=new Client();
 } else {
  const req=createRequire(join(dir,'package.json'));
  const {default:EmbeddedPostgres}=await import(pathToFileURL(req.resolve('embedded-postgres')).href);
  pg=new EmbeddedPostgres({databaseDir,user:'postgres',password:'local-test',port:56496,persistent:true});
  await pg.initialise(); await pg.start(); started=true; a=pg.getPgClient(); b=pg.getPgClient(); observer=pg.getPgClient();
 }
 await a.connect(); await b.connect(); await observer.connect();
 if(ci) assert.equal((await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n,0);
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
 for (const name of ['20261224140000_loyalty_statistics_1063.sql','20261224150000_loyalty_statistics_cycles_1063.sql','20261224160000_loyalty_dashboard_1063.sql','20261224170000_loyalty_redemption_statistics_1063.sql','20261225120000_loyalty_pilot_authorizations_1066.sql','20261225121000_loyalty_pilot_guard_1066.sql','20261225122000_loyalty_pilot_merchant_1066.sql','20261225123000_loyalty_pilot_presentation_1066.sql','20261225124000_loyalty_pilot_identity_1066.sql','20261225125000_loyalty_pilot_card_1066.sql']) await a.query(await readFile(join(root,'supabase/migrations',name),'utf8'));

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
 const count=async()=> (await a.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n;
 const scan=(await api(a)).rows[0].result; assert.equal(scan.program.stamps,0); assert.equal(await count(),0);
 assert.equal((await api(a,'scan',null,null,'c'.repeat(64))).rows[0].result,null);
 await a.query('set role service_role'); assert.ok((await api(a)).rows[0].result); await a.query('reset role');
 assert.equal((await api(a,'scan',null,null,digest,'wb')).rows[0].result,null);
 const key=randomUUID(); assert.equal((await api(a,'stamp',key)).rows[0].result.program.stamps,1);
 assert.equal((await api(a,'stamp',key)).rows[0].result.program.stamps,1);
 await api(a,'stamp',randomUUID()); const threshold=(await api(a,'stamp',randomUUID())).rows[0].result;
 assert.equal(threshold.rewards.length,1); assert.equal(threshold.rewards[0].status,'available');
 const reward=threshold.rewards[0].id, redemptionKey=randomUUID();
 assert.equal((await api(a,'redeem',redemptionKey,reward)).rows[0].result.rewards[0].status,'used');
 assert.equal((await api(a,'redeem',redemptionKey,reward)).rows[0].result.result.replayed,true);
 assert.equal((await a.query('select count(*)::int n from loyalty_reward_redemptions_1062')).rows[0].n,1);
 assert.equal((await api(a,'redeem',randomUUID(),reward)).rows[0].result.result.status,'already_used');
 // Read the real P1-10 server projection from this synthetic PostgreSQL fixture.
 const db={rpc:async(name,args)=>{assert.equal(name,'loyalty_pilot_card_1066'); const result=await a.query('select loyalty_pilot_card_1066($1,$2,$3) value',[args.p_scope,args.p_digest,args.p_checkout]); return {data:result.rows[0].value,error:null};}};
 const cardSource=ts.transpileModule(await readFile(join(root,'apps/web-app/src/lib/loyalty-card-server.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 const cardModule={exports:{}}; const cardDeps={'server-only':{},'@/lib/supabase':{getSupabaseAdmin:()=>db},'@/lib/loyalty-identity-server':{loyaltyEnabled:()=>true},'@/lib/loyalty-identity-crypto':{digestLoyaltySessionToken:token=>{if(token!=='synthetic-session') throw new Error('invalid');return secret;}}};
 vm.runInNewContext(cardSource,{module:cardModule,exports:cardModule.exports,process:{env:{OKADO_LOYALTY_CHECKOUT_ENABLED:'true'}},require:name=>cardDeps[name]});
 let customerCard=await cardModule.exports.readLoyaltyCard(scope,'synthetic-session');
 assert.equal(customerCard.programs[0].rewards[0].status,'used');
 assert.equal((await api(a,'stamp',randomUUID())).rows[0].result.program.stamps,1);
 customerCard=await cardModule.exports.readLoyaltyCard(scope,'synthetic-session');
 assert.equal(customerCard.programs[0].stamps,1); assert.equal(customerCard.programs[0].rewards[0].status,'used');
 // A second customer in the same scope cannot read or redeem the first reward.
 const otherIdentity=randomUUID(), otherSession='c'.repeat(64), otherDigest='d'.repeat(64);
 const otherContact=(await a.query(`insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id`,[scope])).rows[0].id;
 await a.query(`insert into loyalty_identities(id,workspace_id,scope_id,email) values ($1,'wa',$2,'other@example.test')`,[otherIdentity,scope]);
 await a.query(`insert into loyalty_identity_contacts_1058 values('wa',$1,$2,$3)`,[scope,otherIdentity,otherContact]);
 await a.query(`insert into loyalty_sessions(token_digest,workspace_id,scope_id,identity_id,expires_at) values($1,'wa',$2,$3,clock_timestamp()+interval '1 hour')`,[otherSession,scope,otherIdentity]);
 assert.ok((await a.query('select loyalty_present_1062($1,$2,$3) ok',[otherSession,scope,otherDigest])).rows[0].ok);
 assert.equal((await api(a,'scan',null,null,otherDigest)).rows[0].result.rewards.length,0);
 assert.equal((await api(a,'redeem',randomUUID(),reward,otherDigest)).rows[0].result,null);
 await a.query(`delete from loyalty_presentations_1062 where session_digest=$1`,[otherSession]);
 await a.query(`update loyalty_presentations_1062 set expires_at=clock_timestamp()-interval '1 second'`);
 assert.equal((await api(a)).rows[0].result,null);
 await a.query('select loyalty_present_1062($1,$2,$3)',[secret,scope,digest]);
 await a.query(`update loyalty_sessions set revoked_at=clock_timestamp() where token_digest=$1`,[secret]);
 assert.equal((await api(a)).rows[0].result,null);
 await a.query(`update loyalty_sessions set revoked_at=null where token_digest=$1`,[secret]);
 await a.query('begin'); await a.query(`update loyalty_sessions set revoked_at=clock_timestamp() where token_digest=$1`,[secret]);
 let sessionDone=false; const sessionRevoked=api(b).then(x=>{sessionDone=true;return x}); await waitLock(); assert.equal(sessionDone,false); await a.query('commit'); assert.equal((await sessionRevoked).rows[0].result,null);
 await a.query(`update loyalty_sessions set revoked_at=null,expires_at=clock_timestamp()-interval '1 second' where token_digest=$1`,[secret]);
 assert.equal((await api(a)).rows[0].result,null);
 await a.query(`update loyalty_sessions set expires_at=clock_timestamp()+interval '1 hour' where token_digest=$1`,[secret]);
 await a.query(`update merchant_workspace_memberships set role='analyst' where id='m'`); assert.equal((await api(a)).rows[0].result,null);
 await a.query(`update merchant_workspace_memberships set role='cashier' where id='m'`);
 // The deletion starts first; the scan waits then rejects the removed binding.
 await a.query('begin'); await a.query('delete from merchant_team_auth_links where auth_user_id=$1',[auth]);
 let done=false; const removed=api(b).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); assert.equal((await removed).rows[0].result,null);
 await a.query(`insert into merchant_team_auth_links values($1,'u')`,[auth]);
 // The validated scan holds the binding lock until its transaction commits.
 await a.query('begin'); assert.ok((await api(a)).rows[0].result); done=false;
 const deleting=b.query('delete from merchant_team_auth_links where auth_user_id=$1',[auth]).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); await deleting;
 await a.query(`insert into merchant_team_auth_links values($1,'u')`,[auth]);
 await a.query('begin'); await a.query(`update merchant_workspace_memberships set status='suspended' where id='m'`);
 done=false; const revoked=api(b).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); assert.equal((await revoked).rows[0].result,null);
 await a.query(`update merchant_workspace_memberships set status='active' where id='m'`);
 // Auth metadata bindings are checked from the locked Auth row too.
 await a.query('delete from merchant_team_auth_links where auth_user_id=$1',[auth]);
 await a.query(`update auth.users set raw_app_meta_data='{"merchant_user_id":"u"}' where id=$1`,[auth]);
 assert.ok((await api(a)).rows[0].result);
 await a.query(`update auth.users set raw_app_meta_data='{}' where id=$1`,[auth]);
 assert.equal((await api(a)).rows[0].result,null);
 await a.query(`insert into merchant_team_auth_links values($1,'u')`,[auth]);
 // Rotating the presentation revokes the old digest immediately.
 const newer='d'.repeat(64); assert.ok((await a.query('select loyalty_present_1062($1,$2,$3) ok',[secret,scope,newer])).rows[0].ok);
 assert.equal((await api(a)).rows[0].result,null); assert.ok((await api(a,'scan',null,null,newer)).rows[0].result);
 // Exercise the real Next route against this PostgreSQL instance; only Auth
 // transport and the synthetic session resolver are replaced in this fixture.
 const source=ts.transpileModule(await readFile(join(root,'apps/web-app/src/app/api/loyalty/checkout/route.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 const fixtureModule={exports:{}},afterCallbacks=[]; let wakeCount=0;
 const deps={
  'next/server':{NextResponse:{json:(body,options)=>Response.json(body,options)},after:callback=>afterCallbacks.push(callback)},
  '@/lib/google-wallet-checkout-server':{beginGoogleCheckoutForSession:async()=>({status:'denied'})},
  '@/lib/google-wallet-sync-server':{optionalGoogleWalletSyncTransport:()=>undefined},
  '@/lib/wallet-sync-scheduler-server':{runQueuedWalletSynchronization:async()=>{wakeCount++;}},
  '@/lib/loyalty-request':{readLoyaltyJson:request=>request.json()},
  '@/lib/loyalty-identity-server':{loyaltyEnabled:()=>true},
  '@/lib/loyalty-identity-crypto':{digestLoyaltySessionToken:()=>newer},
  '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>({workspaceId:'wa',locationId:'a',scopeId:scope,userId:'u'})},
  '@/lib/supabase-server':{createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>({data:{user:{id:auth}},error:null})}})},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(_name,args)=>{try {const result=await a.query('select loyalty_checkout_api_1062($1,$2,$3,$4,$5,$6,$7) result',[args.p_auth,args.p_workspace,args.p_location,args.p_digest,args.p_operation,args.p_action,args.p_reward]);return {data:result.rows[0].result,error:null};}catch(error){return {data:null,error};}}})},
 };
 vm.runInNewContext(source,{module:fixtureModule,exports:fixtureModule.exports,Request,Response,URL,process:{env:{OKADO_LOYALTY_CHECKOUT_ENABLED:'true',OKADO_LOYALTY_WALLET_SYNC_ENABLED:'true'}},require:name=>deps[name]});
 async function route(body){const request=new Request('https://app.example.test/api/loyalty/checkout',{method:'POST',headers:{origin:'https://app.example.test','content-type':'application/json'},body:JSON.stringify({token:'x'.repeat(43),...body})});request.nextUrl=new URL(request.url);return fixtureModule.exports.POST(request);}
 assert.equal((await route({operation:'scan'})).status,200); assert.equal(afterCallbacks.length,0);
 const routeKey=randomUUID(); assert.equal((await route({operation:'stamp',actionId:routeKey})).status,200);
 assert.equal(wakeCount,0); assert.equal(afterCallbacks.length,1); await afterCallbacks.shift()(); assert.equal(wakeCount,1);
 assert.equal((await route({operation:'stamp',actionId:routeKey})).status,200);
 await route({operation:'stamp',actionId:randomUUID()}); const thresholdRoute=await (await route({operation:'stamp',actionId:randomUUID()})).json();
 const routeReward=thresholdRoute.rewards.find(r=>r.status==='available').id;
 const routeAction=randomUUID(); assert.equal((await route({operation:'redeem',actionId:routeAction,rewardId:routeReward})).status,200);
 assert.equal((await (await route({operation:'redeem',actionId:routeAction,rewardId:routeReward})).json()).result.replayed,true);
 // A presentation that expires while waiting on the reward lock must roll back.
 let fresh; for(let n=0;n<3;n++) fresh=(await api(a,'stamp',randomUUID(),null,newer)).rows[0].result;
 const freshReward=fresh.rewards.find(r=>r.status==='available').id;
 await a.query(`update loyalty_sessions set expires_at=clock_timestamp()+interval '2 seconds' where token_digest=$1`,[secret]);
 await a.query('begin'); await a.query('select 1 from loyalty_rewards_1051 where id=$1 for update',[freshReward]);
 done=false; const stale=api(b,'redeem',randomUUID(),freshReward,newer).then(x=>{done=true;return {x}},error=>{done=true;return {error}});
 await waitLock(); await observer.query('select pg_sleep(2.2)'); assert.equal(done,false); await a.query('commit');
 assert.equal((await stale).x.rows[0].result.error,'unavailable');
 assert.equal((await a.query('select count(*)::int n from loyalty_reward_redemptions_1062 where reward_id=$1',[freshReward])).rows[0].n,0);
 await a.query(`update loyalty_sessions set expires_at=clock_timestamp()+interval '1 hour' where token_digest=$1`,[secret]);
 // The customer issuance limit rejects excessive rotations without invalidating the last code.
 for(let n=0;n<3;n++) assert.ok((await a.query('select loyalty_present_1062($1,$2,$3) ok',[secret,scope,newer])).rows[0].ok);
 assert.equal((await a.query('select loyalty_present_1062($1,$2,$3) ok',[secret,scope,'f'.repeat(64)])).rows[0].ok,null);
 assert.ok((await api(a,'scan',null,null,newer)).rows[0].result);
 await a.query('set role service_role'); assert.equal((await a.query("select has_function_privilege(current_user,'public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') ok")).rows[0].ok,false); await a.query('reset role');
 // Repeated denied scans consume a bounded per-account budget.
 let limited=false; for(let n=0;n<65;n++) {const result=(await api(a,'scan',null,null,'e'.repeat(64))).rows[0].result; if(result?.error==='rate_limited') {limited=true;break;} } assert.equal(limited,true);
 await a.query(`set okado.pilot_rollback_confirmed='flags_off_and_drained'`);
 for (const name of ['rollback-loyalty-pilot-card-1066.sql','rollback-loyalty-pilot-identity-1066.sql','rollback-loyalty-pilot-presentation-1066.sql','rollback-loyalty-pilot-merchant-1066.sql']) await a.query(await readFile(join(root,'scripts',name),'utf8'));
 const rollback=await readFile(join(root,'scripts/rollback-loyalty-checkout-api-1062.sql'),'utf8');
 await assert.rejects(a.query(rollback),/Rollback refused/); await a.query('rollback');
 assert.equal((await a.query('select count(*)::int n from loyalty_presentations_1062')).rows[0].n,1);
 await a.query('delete from loyalty_checkout_limits_1062; delete from loyalty_presentations_1062'); await a.query(rollback);
 assert.equal((await a.query("select to_regclass('public.loyalty_presentations_1062') is null ok")).rows[0].ok,true);
 console.log('P1-11B API: presentation, scan, operations, replay and concurrent revocation passed');
} finally {
 if(a) await a.end(); if(b) await b.end(); if(observer) await observer.end();
 if(started) execFileSync(join(dir,'node_modules','@embedded-postgres','windows-x64','native','bin','pg_ctl.exe'),['-D',databaseDir,'-m','fast','stop'],{stdio:'ignore'});
}
