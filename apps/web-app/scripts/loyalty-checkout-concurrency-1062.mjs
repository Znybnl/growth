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
const databaseDir=join(tmpdir(),'okado-p1062-'+randomUUID());
const pg=new EmbeddedPostgres({databaseDir,user:'postgres',password:'local-test',port:56494,persistent:true});
let a,b,observer,started=false;
try {
 await pg.initialise(); await pg.start(); started=true;
 a=pg.getPgClient(); b=pg.getPgClient(); observer=pg.getPgClient(); await a.connect(); await b.connect(); await observer.connect();
 const pid=(await b.query('select pg_backend_pid() pid')).rows[0].pid;
 async function waitLock(){for(let i=0;i<100;i++){if((await observer.query('select wait_event_type from pg_stat_activity where pid=$1',[pid])).rows[0]?.wait_event_type==='Lock') return; await new Promise(resolve=>setTimeout(resolve,50));} throw new Error('Lock not observed');}
 await a.query(`create role anon; create role authenticated; create role service_role bypassrls;
 create table merchant_users(id text primary key);
 create table merchant_workspaces(id text primary key,stripe_subscription_status text);
 create table merchant_user_billing(user_id text primary key,trial_end_date timestamptz,subscription_current_period_end timestamptz);
 create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text not null,billing_user_id text,stripe_subscription_status text);
 create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,status text,role text);
 create table merchant_membership_locations(membership_id text,merchant_id text,primary key(membership_id,merchant_id));
 insert into merchant_users values('u'); insert into merchant_workspaces values('wa','active');
 insert into merchant_user_billing values('u',null,clock_timestamp()+interval '1 day');
 insert into merchants values('a','wa','active','u','active');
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
 assert.equal((await a.query("select has_function_privilege('service_role','public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text)','execute') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select has_function_privilege('service_role','public.loyalty_checkout_access_1062(text,text,text,uuid)','execute') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select has_table_privilege('service_role','public.loyalty_stamp_actors_1062','select') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select has_function_privilege('anon','public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid)','execute') allowed")).rows[0].allowed,false);
 assert.equal((await a.query("select relrowsecurity from pg_class where oid='public.loyalty_stamp_actors_1062'::regclass")).rows[0].relrowsecurity,true);
 const scope=(await a.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id`)).rows[0].id;
 await a.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now()-interval '1 day')`,[scope]);
 const contact=(await a.query(`insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id`,[scope])).rows[0].id;
 const identity=randomUUID(); await a.query(`insert into loyalty_identities(id,workspace_id,scope_id,email) values ($1,'wa',$2,'synthetic@example.test')`,[identity,scope]); await a.query(`insert into loyalty_identity_contacts_1058 values('wa',$1,$2,$3)`,[scope,identity,contact]);
 const program=(await a.query(`insert into loyalty_programs_1051(workspace_id,scope_id,active,threshold,reward_terms) values ('wa',$1,true,3,'{"reward":"cafe"}') returning id`,[scope])).rows[0].id;
 await a.query(`insert into loyalty_program_sites_1051(workspace_id,scope_id,program_id,location_id,active) values('wa',$1,$2,'a',true)`,[scope,program]);
 const stamp=(client,action=randomUUID(),s=scope)=>client.query(`select loyalty_checkout_stamp_1062('u','wa','a',$1,$2,$3,$4) result`,[s,program,identity,action]);
 const key=randomUUID(); const first=(await stamp(a,key)).rows[0].result; assert.ok(first.stamp_id);
 assert.equal((await stamp(a,key)).rows[0].result.stamp_id,first.stamp_id);
 await stamp(a); const third=(await stamp(a)).rows[0].result; assert.ok(third.reward_id);
 assert.deepEqual((await a.query(`select (select count(*)::int from loyalty_stamps_1051) stamps,(select count(*)::int from loyalty_rewards_1051) rewards,(select count(*)::int from loyalty_stamp_actors_1062) actors`)).rows[0],{stamps:3,rewards:1,actors:3});
 assert.equal((await stamp(a,randomUUID(),randomUUID())).rows[0].result,null);
 await a.query(`update merchant_workspace_memberships set role='analyst' where id='m'`);
 assert.equal((await stamp(a)).rows[0].result,null);
 await a.query(`update merchant_workspace_memberships set role='cashier' where id='m'`);
 await a.query(`update loyalty_programs_1051 set active=false where id=$1`,[program]); assert.equal((await stamp(a)).rows[0].result,null); await a.query(`update loyalty_programs_1051 set active=true where id=$1`,[program]);
 await a.query(`update merchant_user_billing set subscription_current_period_end=clock_timestamp()-interval '1 second'`); assert.equal((await stamp(a)).rows[0].result,null); await a.query(`update merchant_user_billing set subscription_current_period_end=clock_timestamp()+interval '1 day'`);
 // Service role can invoke only the guarded entry point.
 await a.query('set role service_role'); assert.ok((await stamp(a)).rows[0].result);
 await assert.rejects(a.query(`select loyalty_stamp_1051('wa',$1,$2,$3,'a','bypass')`,[scope,program,contact]),/permission denied/);
 await a.query('reset role');
 // Revoke first: the mutation must wait and then see the committed suspension.
 await a.query('begin'); await a.query(`update merchant_workspace_memberships set status='suspended' where id='m'`);
 let done=false; const revoked=stamp(b).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); assert.equal((await revoked).rows[0].result,null);
 await a.query(`update merchant_workspace_memberships set status='active' where id='m'`);
 // Mutation first: suspension must wait until the transaction has committed.
 await a.query('begin'); assert.ok((await stamp(a)).rows[0].result); done=false;
 const suspension=b.query(`update merchant_workspace_memberships set status='suspended' where id='m'`).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); await suspension;
 await a.query(`update merchant_workspace_memberships set status='active' where id='m'`);
 // Two retries of the same action serialize and return the same stamp.
 const concurrentKey=randomUUID(); await a.query('begin'); const concurrentFirst=(await stamp(a,concurrentKey)).rows[0].result;
 done=false; const retry=stamp(b,concurrentKey).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit');
 assert.equal((await retry).rows[0].result.stamp_id,concurrentFirst.stamp_id);
 // Removing site access is coordinated with an in-flight mutation.
 await a.query('begin'); assert.ok((await stamp(a)).rows[0].result); done=false;
 const removal=b.query(`delete from merchant_membership_locations where membership_id='m' and merchant_id='a'`).then(x=>{done=true;return x});
 await waitLock(); assert.equal(done,false); await a.query('commit'); await removal;
 assert.equal((await stamp(a)).rows[0].result,null);
 await a.query(`insert into merchant_membership_locations values('m','a')`);
 // Billing cancellation also serializes with the operation.
 await a.query('begin'); await a.query(`update merchant_user_billing set subscription_current_period_end=clock_timestamp()-interval '1 second'`);
 done=false; const expired=stamp(b).then(x=>{done=true;return x}); await waitLock(); assert.equal(done,false); await a.query('commit'); assert.equal((await expired).rows[0].result,null);
 // Expiration during a contact lock wait is rechecked before the ledger call.
 await a.query(`update merchant_user_billing set subscription_current_period_end=clock_timestamp()+interval '1 second'`);
 await a.query('begin'); await a.query('select 1 from crm_contacts where id=$1 for update',[contact]);
 done=false; const expiring=stamp(b).then(x=>{done=true;return x}); await waitLock();
 await observer.query('select pg_sleep(1.2)'); assert.equal(done,false); await a.query('commit');
 assert.equal((await expiring).rows[0].result,null);
 const rollback=await readFile(join(root,'scripts/rollback-loyalty-checkout-1062.sql'),'utf8');
 await assert.rejects(a.query(rollback),/Rollback refusé/); await a.query('rollback');
 assert.ok((await a.query('select count(*)::int n from loyalty_stamp_actors_1062')).rows[0].n>0);
 // The empty-case rollback is tested only after removing synthetic audit rows.
 await a.query('delete from loyalty_stamp_actors_1062'); await a.query(rollback);
 assert.equal((await a.query("select to_regclass('public.loyalty_stamp_actors_1062') is null absent")).rows[0].absent,true);
 assert.equal((await a.query("select has_function_privilege('service_role','public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text)','execute') allowed")).rows[0].allowed,true);
 console.log('P1-11A: idempotence, threshold, scope, billing, ACL and concurrent revocation passed');
} finally {
 if(a) await a.end(); if(b) await b.end(); if(observer) await observer.end();
 if(started) execFileSync(join(dir,'node_modules','@embedded-postgres','windows-x64','native','bin','pg_ctl.exe'),['-D',databaseDir,'-m','fast','stop'],{stdio:'ignore'});
}
