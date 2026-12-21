import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import { join, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const dir = process.env.P1058_PG_PACKAGE_DIR;
if (!dir || !isAbsolute(dir) || process.platform !== "win32") throw new Error("Absolute P1058_PG_PACKAGE_DIR and Windows required");
const localRequire = createRequire(join(dir,"package.json"));
const { default: EmbeddedPostgres } = await import(pathToFileURL(localRequire.resolve("embedded-postgres")).href);
const databaseDir = join(tmpdir(),`okado-p1058-${randomUUID()}`);
const pg = new EmbeddedPostgres({ databaseDir, user:"postgres", password:"local-test", port:56493, persistent:true });
let a,b,observer,started=false;
try {
  await pg.initialise(); await pg.start(); started=true;
  a=pg.getPgClient(); b=pg.getPgClient(); observer=pg.getPgClient(); await a.connect(); await b.connect(); await observer.connect();
  await a.query("create role anon; create role authenticated; create role service_role bypassrls; create table merchant_workspaces(id text primary key); create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text,company_name text); grant select on merchants to service_role; create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,status text,role text); create table merchant_membership_locations(membership_id text,merchant_id text); insert into merchant_workspaces values ('a')");
  for (const name of ["20261219170000_customer_scope_foundation_1022.sql","20261220170000_crm_contacts_1033.sql","20261221130000_loyalty_identity_1049.sql","20261222100000_loyalty_1051.sql","20261222110000_loyalty_configuration_1054.sql","20261222111000_loyalty_configuration_access_1054.sql","20261222112000_loyalty_identity_grants_1056.sql"]) await a.query(await readFile(`supabase/migrations/${name}`,"utf8"));
  const check=async path=>{const result=await a.query(await readFile(path,"utf8")); const results=Array.isArray(result)?result:[result]; const row=results.find(item=>item.rows?.length)?.rows[0]; assert.ok(row && Object.values(row).every(value=>value===true),JSON.stringify(row));};
  await check("scripts/precheck-loyalty-1058.sql");
  await a.query(await readFile("supabase/migrations/20261223170000_loyalty_identity_contact_1058.sql","utf8"));
  await check("scripts/check-loyalty-1058.sql");
  await a.query("insert into customer_scopes(id,workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('00000000-0000-0000-0000-000000000001','a','A','A','active',now())");
  const scope="00000000-0000-0000-0000-000000000001", first=randomUUID(), second=randomUUID(), digest="a".repeat(64);
  for (const id of [first,second]) await a.query("insert into loyalty_challenges(id,workspace_id,scope_id,email,code_digest,expires_at) values ($1,'a',$2,'synthetic@example.test',$3,now()+interval '5 minutes')",[id,scope,digest]);
  const pid=(await b.query("select pg_backend_pid() pid")).rows[0].pid;
  await a.query("begin");
  await a.query("select consume_loyalty_challenge($1,$2,$3,$4)",[first,scope,digest,"b".repeat(64)]);
  let finished=false;
  const concurrent=b.query("select consume_loyalty_challenge($1,$2,$3,$4) ok",[second,scope,digest,"c".repeat(64)]).then(result=>{finished=true;return result});
  let locked=false;
  for (let i=0;i<100;i++) { if ((await observer.query("select wait_event_type from pg_stat_activity where pid=$1",[pid])).rows[0]?.wait_event_type === "Lock") { locked=true; break; } await new Promise(resolve=>setTimeout(resolve,100)); }
  assert.ok(locked); assert.equal(finished,false);
  await a.query("commit"); assert.equal((await concurrent).rows[0].ok,true);
  const counts=(await a.query("select (select count(*)::int from loyalty_identity_contacts_1058) links,(select count(*)::int from crm_contacts) contacts,(select count(*)::int from loyalty_sessions) sessions")).rows[0];
  assert.deepEqual(counts,{links:1,contacts:1,sessions:2});
  console.log("Concurrent verified challenges serialize and preserve one contact: passed");
} finally {
  if(a) await a.end(); if(b) await b.end(); if(observer) await observer.end();
  if(started) execFileSync(join(dir,"node_modules","@embedded-postgres","windows-x64","native","bin","pg_ctl.exe"),["-D",databaseDir,"-m","fast","stop"],{stdio:"ignore"});
}
