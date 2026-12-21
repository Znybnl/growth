import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { join, isAbsolute } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
if (!process.env.P1051_PG_PACKAGE_DIR || !isAbsolute(process.env.P1051_PG_PACKAGE_DIR)) throw new Error('Absolute P1051_PG_PACKAGE_DIR required');
const localRequire=createRequire(join(process.env.P1051_PG_PACKAGE_DIR,'package.json'));
const {default:EmbeddedPostgres}=await import(pathToFileURL(localRequire.resolve('embedded-postgres')).href);
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const root=process.cwd();
if (process.platform !== 'win32') throw new Error('This fixture currently requires Windows');
const databaseDir=join(tmpdir(), 'okado-p1051-'+randomUUID());
const pg=new EmbeddedPostgres({databaseDir,user:'postgres',password:'local-test',port:56491,persistent:true});
let a,b,observer,started=false;
try {
 await pg.initialise(); await pg.start(); started=true;
 a=pg.getPgClient(); b=pg.getPgClient(); observer=pg.getPgClient(); await a.connect(); await b.connect(); await observer.connect();
 const backend=(await b.query('select pg_backend_pid() as pid')).rows[0].pid;
 const waitForLock=async()=>{
  for(let i=0;i<50;i++) {
   const state=(await observer.query('select wait_event_type from pg_stat_activity where pid=$1',[backend])).rows[0];
   if(state?.wait_event_type==='Lock') return;
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw new Error('Concurrent PostgreSQL lock was not observed');
 };
 await a.query(`create role anon; create role authenticated; create role service_role bypassrls; create table merchant_workspaces(id text primary key); create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id)); insert into merchant_workspaces values ('wa'); insert into merchants values ('a','wa');`);
 for (const f of ['20261219170000_customer_scope_foundation_1022.sql','20261220170000_crm_contacts_1033.sql','20261222100000_loyalty_1051.sql']) await a.query(await readFile(root+'/supabase/migrations/'+f,'utf8'));
 const scope=(await a.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id`)).rows[0].id;
 await a.query(`insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now())`,[scope]);
 const contact=(await a.query(`insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id`,[scope])).rows[0].id;
 const program=(await a.query(`insert into loyalty_programs_1051(workspace_id,scope_id,active,threshold,reward_terms) values ('wa',$1,true,3,'{}') returning id`,[scope])).rows[0].id;
 await a.query(`insert into loyalty_program_sites_1051 values ('wa',$1,$2,'a',true)`,[scope,program]);
 const sql=`select loyalty_stamp_1051('wa',$1,$2,$3,'a',$4) result`;
 const args=key=>[scope,program,contact,key];
 await a.query('begin'); const first=(await a.query(sql,args('same'))).rows[0].result;
 let finished=false; const concurrent=b.query(sql,args('same')).then(x=>{finished=true;return x});
 await waitForLock(); assert.equal(finished,false,'same action must wait');
 await a.query('commit'); assert.equal((await concurrent).rows[0].result.stamp_id,first.stamp_id);
 await a.query('begin'); await a.query(sql,args('two'));
 finished=false; const last=b.query(sql,args('three')).then(x=>{finished=true;return x});
 await waitForLock(); assert.equal(finished,false,'same contact must wait');
 await a.query('commit'); assert.ok((await last).rows[0].result.reward_id);
 const count=(await a.query('select (select count(*)::int from loyalty_stamps_1051) stamps,(select count(*)::int from loyalty_rewards_1051) rewards')).rows[0];
 assert.deepEqual(count,{stamps:3,rewards:1});
 console.log('Concurrent same-action retry and threshold crossing: passed');
} finally {
 if(a) await a.end(); if(b) await b.end(); if(observer) await observer.end();
 const pgCtl=join(process.env.P1051_PG_PACKAGE_DIR,'node_modules','@embedded-postgres','windows-x64','native','bin','pg_ctl.exe');
 if(started) execFileSync(pgCtl,['-D',databaseDir,'-m','fast','stop'],{stdio:'ignore'});
}
