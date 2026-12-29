import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { join, isAbsolute } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
if (!process.env.P1051_PG_PACKAGE_DIR || !isAbsolute(process.env.P1051_PG_PACKAGE_DIR)) throw new Error('Absolute P1051_PG_PACKAGE_DIR required');
if (process.platform !== 'win32') throw new Error('This fixture currently requires Windows');
const localRequire=createRequire(join(process.env.P1051_PG_PACKAGE_DIR,'package.json'));
const {default:EmbeddedPostgres}=await import(pathToFileURL(localRequire.resolve('embedded-postgres')).href);
const databaseDir=join(tmpdir(),'okado-p1054-'+randomUUID());
const pg=new EmbeddedPostgres({databaseDir,user:'postgres',password:'local-test',port:56492,persistent:true});
let a,b,observer,started=false;
try {
 await pg.initialise(); await pg.start(); started=true;
 a=pg.getPgClient(); b=pg.getPgClient(); observer=pg.getPgClient(); await a.connect(); await b.connect(); await observer.connect();
 const backend=(await b.query('select pg_backend_pid() pid')).rows[0].pid;
 const waitForLock=async()=>{for(let i=0;i<50;i++){if((await observer.query('select wait_event_type from pg_stat_activity where pid=$1',[backend])).rows[0]?.wait_event_type==='Lock') return; await new Promise(resolve=>setTimeout(resolve,100));} throw new Error('Concurrent PostgreSQL lock was not observed');};
 await a.query(`create role anon; create role authenticated; create role service_role bypassrls;
 create table merchant_workspaces(id text primary key);
 create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text,company_name text);
 create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,status text,role text);
 create table merchant_membership_locations(membership_id text,merchant_id text);
 insert into merchant_workspaces values ('wa'); insert into merchants values ('a','wa','active','A'),('b','wa','active','B');
 insert into merchant_workspace_memberships values ('m','wa','u','active','owner'); insert into merchant_membership_locations values ('m','a');`);
 const root=process.cwd();
 for(const name of ['20261219170000_customer_scope_foundation_1022.sql','20261220170000_crm_contacts_1033.sql']) await a.query(await readFile(join(root,'supabase/migrations',name),'utf8'));
 await a.query(await readFile(process.env.P1051_MIGRATION_PATH || join(root,'supabase/migrations/20261222100000_loyalty_1051.sql'),'utf8'));
 const readChecks=async name=>{
  const results=await a.query(await readFile(join(root,'scripts',name),'utf8'));
  const row=(Array.isArray(results)?results:[results]).find(result=>result.rows?.length)?.rows[0];
  assert.ok(row,`Missing results from ${name}`);
  return row;
 };
 const verifyChecks=async name=>{
  const row=await readChecks(name);
  assert.ok(Object.entries(row).filter(([,value])=>typeof value==='boolean').every(([,value])=>value),JSON.stringify(row));
 };
 await verifyChecks('precheck-loyalty-1054.sql');
 await a.query('alter default privileges in schema public grant execute on functions to service_role');
 await a.query(await readFile(join(root,'supabase/migrations/20261222110000_loyalty_configuration_1054.sql'),'utf8'));
 assert.equal((await readChecks('check-loyalty-1054.sql')).droits_execution_conformes,false);
 const correction=await readFile(join(root,'supabase/migrations/20261222111000_loyalty_configuration_access_1054.sql'),'utf8');
 await a.query(correction); await a.query(correction);
 await verifyChecks('check-loyalty-1054.sql');
 const scope=(await a.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id`)).rows[0].id;
 await a.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now())`,[scope]);
 const save=client=>client.query(`select loyalty_save_1054('u','wa','a',$1,null,10,'Café','',array['a']) id`,[scope]);
 // A revocation begun first must complete before the authorization reads role.
 await a.query('begin'); await a.query(`update merchant_workspace_memberships set role='manager' where id='m'`);
 let done=false; const revoked=save(b).then(result=>{done=true;return result});
 await waitForLock(); assert.equal(done,false); await a.query('commit');
 assert.equal((await revoked).rows[0].id,null,'revoked user must not save');
 await a.query(`update merchant_workspace_memberships set role='owner' where id='m'`);
 // While a configuration holds its scope lock, a new link must wait, so its
 // authorization and writes cannot race an unseen site joining the scope.
 await a.query('begin'); assert.ok((await save(a)).rows[0].id);
 done=false; const link=b.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'b',now())`,[scope]).then(result=>{done=true;return result});
 await waitForLock(); assert.equal(done,false); await a.query('commit'); await link;
 assert.equal((await save(a)).rows[0].id,null,'unshared site must deny subsequent access');
 console.log('Concurrent role revocation and scope-link insertion: passed');
} finally {
 if(a) await a.end(); if(b) await b.end(); if(observer) await observer.end();
 const pgCtl=join(process.env.P1051_PG_PACKAGE_DIR,'node_modules','@embedded-postgres','windows-x64','native','bin','pg_ctl.exe');
 if(started) execFileSync(pgCtl,['-D',databaseDir,'-m','fast','stop'],{stdio:'ignore'});
}
