import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

// Only a disposable CI service: never accept a remote host or production DB.
if (process.env.PGHOST !== "127.0.0.1" || process.env.PGDATABASE !== "okado_loyalty_ci" || process.env.OKADO_LOYALTY_CI !== "true") throw new Error("Disposable local loyalty CI database required");
const psql = (sql, name) => {
  const child = spawn("psql", ["-X","-qAt","-v","ON_ERROR_STOP=1"], { env: {...process.env, PGAPPNAME:name}, stdio:["pipe","pipe","pipe"], windowsHide:true });
  let out=""; child.stdout.on("data", c=>out+=c); child.stderr.resume(); child.stdin.end(sql);
  return new Promise((resolve,reject) => { child.on("error",reject); child.on("close",code=> code===0 ? resolve(out.trim()) : reject(new Error("Synthetic PostgreSQL operation failed"))); });
};
const check = sql => psql(sql,"loyalty-check");
if (await check("select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'") !== "0") throw new Error("CI database is not empty");
await check(`create role anon; create role authenticated; create role service_role bypassrls;
create table customer_scopes(id uuid primary key,workspace_id text not null,status text not null,unique(workspace_id,id));
insert into customer_scopes values ('00000000-0000-4000-8000-000000000001','fixture','active');`);
await check(readFileSync(new URL("../../../supabase/migrations/20261221130000_loyalty_identity_1049.sql", import.meta.url),"utf8"));
const scope="00000000-0000-4000-8000-000000000001", id="00000000-0000-4000-8000-000000000002", a="a".repeat(64), b="b".repeat(64), c="c".repeat(64);
await check(`insert into loyalty_challenges(id,workspace_id,scope_id,email,code_digest,expires_at) values ('${id}','fixture','${scope}','test@example.test','${a}',now()+interval '10 minutes')`);
const first=psql(`begin; select consume_loyalty_challenge('${id}','${scope}','${a}','${b}'); select pg_sleep(5); commit;`,"loyalty-first");
let running=false;
for(let i=0;i<80;i++){ if(await check("select count(*) from pg_stat_activity where application_name='loyalty-first' and wait_event='PgSleep'")==="1"){running=true;break;} await delay(100); }
if (!running) throw new Error("First verification did not acquire its lock");
const second=psql(`select consume_loyalty_challenge('${id}','${scope}','${a}','${c}');`,"loyalty-second");
let waiting=false;
for(let i=0;i<35;i++){ if(await check("select count(*) from pg_stat_activity where application_name='loyalty-second' and wait_event_type='Lock'")==="1"){waiting=true;break;} await delay(100); }
const results=await Promise.all([first,second]);
if (!waiting || results[0].split("\n")[0] !== "t" || results[1] !== "f" || await check("select count(*) from loyalty_sessions") !== "1") throw new Error("Atomic verification invariant failed");
const issue = (id2) => `select issue_loyalty_challenge('${id2}','${scope}','rate@example.test','${a}');`;
await check(issue("00000000-0000-4000-8000-000000000003"));
await check(issue("00000000-0000-4000-8000-000000000004"));
const issued=await Promise.all([psql(issue("00000000-0000-4000-8000-000000000005"),"loyalty-issue-a"),psql(issue("00000000-0000-4000-8000-000000000006"),"loyalty-issue-b")]);
if (issued.sort().join(",") !== "f,t" || await check("select count(*) from loyalty_challenges where email='rate@example.test'") !== "3") throw new Error("Concurrent issuance limit failed");
console.log("Independent PostgreSQL sessions: lock observed, single consumption and persistent issuance limit verified.");
