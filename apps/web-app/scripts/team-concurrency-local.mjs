import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, realpathSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

// Dedicated loopback-only throwaway PostgreSQL. Never reads .env or a DB URL.
const bin = process.env.P106_POSTGRES_BIN;
if (!bin || !isAbsolute(bin) || !resolve(bin).endsWith(`${sep}pgsql${sep}bin`)) throw new Error("Absolute PostgreSQL bin directory required");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const cache = resolve(root, "node_modules", ".cache");
mkdirSync(cache, { recursive:true });
const cacheReal = realpathSync(cache);
const data = mkdtempSync(join(cacheReal, "p106-pg-"));
const dataReal = realpathSync(data);
const rel = relative(cacheReal, dataReal);
if (!rel.startsWith("p106-pg-") || rel.includes(sep) || rel.startsWith("..")) throw new Error("Unexpected disposable directory");
const port = await new Promise((resolvePort, reject) => {
  const server = createServer(); server.on("error", reject); server.listen(0, "127.0.0.1", () => {
    const address = server.address(); if (!address || typeof address === "string") return reject(new Error("No local port"));
    server.close(() => resolvePort(address.port));
  });
});
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key) && !key.startsWith("P106_")));
Object.assign(env, { PGHOST:"127.0.0.1", PGPORT:String(port), PGUSER:"p106_fixture", PGDATABASE:"postgres" });
const exe = name => join(bin, `${name}.exe`);
function run(name, args, extra = {}) {
  const child = spawn(exe(name), args, { env:{ ...env, ...extra }, windowsHide:true,
    stdio:name === "pg_ctl" ? ["ignore","ignore","ignore"] : ["ignore","pipe","pipe"] });
  let out = ""; child.stdout?.on("data", c => { out += c.toString(); }); child.stderr?.resume();
  return new Promise((ok, fail) => { child.on("error", fail); child.on("close", code => ok({ code, out:out.trim() })); });
}
async function must(name, args, extra) { const result = await run(name, args, extra); if (result.code !== 0) throw new Error(`${name} failed on disposable database`); return result.out; }
function sql(query, name = "p106-check", database = "p106_fixture") { return run("psql", ["-X","-v","ON_ERROR_STOP=1","-qAt","-c",query], { PGDATABASE:database, PGAPPNAME:name }); }
async function check(query) { const r = await sql(query); if (r.code !== 0) throw new Error("Local fixture query failed"); return r.out; }
async function waitFor(query) { for (let i=0;i<80;i++) { if (await check(query) === "1") return; await delay(100); } throw new Error("Expected local lock not observed"); }
let started = false;
try {
  await must("initdb", ["-D",dataReal,"-U","p106_fixture","-A","trust","--no-locale","--encoding=UTF8"]);
  await must("pg_ctl", ["-D",dataReal,"-l",join(dataReal,"server.log"),"-o",`-h 127.0.0.1 -p ${port}`,"-w","start"]); started = true;
  const created = await sql("create database p106_fixture", "p106-create", "postgres"); if (created.code !== 0) throw new Error("Cannot create local fixture database");
  await check(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key);
    create table merchant_workspaces(id text primary key);
    create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text not null,company_name text not null);
    create table merchant_users(id text primary key,email text not null,merchant_id text,first_name text not null default '',last_name text not null default '',password_hash text not null default 'fixture',created_at timestamptz not null default now());
    create table merchant_workspace_memberships(id text primary key,workspace_id text not null,merchant_user_id text not null,role text not null,status text not null,created_at timestamptz not null default now(),unique(workspace_id,merchant_user_id));
    create table merchant_membership_locations(membership_id text not null,merchant_id text not null);
    insert into auth.users values ('11111111-1111-4111-8111-111111111111');
    insert into merchant_workspaces values ('wa'); insert into merchants values ('site-a','wa','active','Site A');
    insert into merchant_users(id,email) values ('owner','owner@example.test'),('recipient','recipient@example.test'),('race-user','race@example.test');
    insert into merchant_workspace_memberships(id,workspace_id,merchant_user_id,role,status) values ('owner-membership','wa','owner','owner','active');
    insert into merchant_membership_locations values ('owner-membership','site-a');`);
  await must("psql", ["-X","-v","ON_ERROR_STOP=1","-q","-f",join(root,"supabase","migrations","20261222000000_team_invitations_1048.sql")], { PGDATABASE:"p106_fixture" });
  const issue = hash => `select issue_team_invitation_1048('owner','wa','recipient@example.test','cashier',array['site-a'],repeat('${hash}',64))`;
  const first = await check(issue("a"));
  async function race(writerSql, readerSql, expectedReaderSuccess = false) {
    const writer = sql(`begin; ${writerSql}; select pg_sleep(2); commit;`, "p106-writer");
    await waitFor("select count(*) from pg_stat_activity where application_name='p106-writer' and wait_event='PgSleep'");
    const reader = sql(readerSql, "p106-reader");
    await waitFor("select count(*) from pg_stat_activity where application_name='p106-reader' and wait_event_type='Lock'");
    const [w,r] = await Promise.all([writer,reader]);
    assert.equal(w.code, 0); assert.equal(r.code === 0, expectedReaderSuccess);
  }
  await race(`select revoke_team_invitation_1048('owner','wa','${first}')`, `select accept_team_invitation_1048('${first}',repeat('a',64),'recipient')`);
  assert.equal(await check("select count(*) from merchant_workspace_memberships where merchant_user_id='recipient'"), "0");
  const second = await check(issue("b"));
  await race(`select accept_team_invitation_1048('${second}',repeat('b',64),'recipient')`, `select accept_team_invitation_1048('${second}',repeat('b',64),'recipient')`);
  assert.equal(await check("select count(*) from merchant_workspace_memberships where merchant_user_id='recipient'"), "1");
  await race("update merchant_workspace_memberships set status='suspended' where id='owner-membership'", "select issue_team_invitation_1048('owner','wa','other@example.test','cashier',array['site-a'],repeat('c',64))");
  assert.equal(await check("select count(*) from merchant_team_invitations where email='other@example.test'"), "0");
  await check("update merchant_workspace_memberships set status='active' where id='owner-membership'");
  const third = await check("select issue_team_invitation_1048('owner','wa','new@example.test','manager',array['site-a'],repeat('d',64))");
  const newAcceptance = `select accept_new_team_invitation_1048('${third}',repeat('d',64),'11111111-1111-4111-8111-111111111111','new@example.test')`;
  await race(newAcceptance, newAcceptance);
  assert.equal(await check("select count(*) from merchant_users where email='new@example.test'"), "1");
  assert.equal(await check("select count(*) from merchant_team_auth_links"), "1");
  await race("update merchant_workspace_memberships set status='suspended' where id='owner-membership'", "select change_team_access_1048('owner','wa','recipient','suspend',null,array[]::text[])");
  assert.equal(await check("select status from merchant_workspace_memberships where merchant_user_id='recipient'"), "active");
  await check("update merchant_workspace_memberships set status='active' where id='owner-membership'");
  const fourth = await check("select issue_team_invitation_1048('owner','wa','race@example.test','cashier',array['site-a'],repeat('e',64))");
  const writer = sql("begin; select 1 from merchant_workspace_memberships where id='owner-membership' for update; select pg_sleep(2); select issue_team_invitation_1048('owner','wa','race@example.test','cashier',array['site-a'],repeat('f',64)); commit;", "p106-writer");
  await waitFor("select count(*) from pg_stat_activity where application_name='p106-writer' and wait_event='PgSleep'");
  const reader = sql(`select accept_team_invitation_1048('${fourth}',repeat('e',64),'race-user')`, "p106-reader");
  await waitFor("select count(*) from pg_stat_activity where application_name='p106-reader' and wait_event_type='Lock'");
  const [reissue, acceptance] = await Promise.all([writer, reader]);
  assert.notEqual(reissue.code === 0, acceptance.code === 0);
  const membershipCount = await check("select count(*) from merchant_workspace_memberships where merchant_user_id='race-user'");
  const pendingCount = await check("select count(*) from merchant_team_invitations where email='race@example.test' and revoked_at is null and accepted_at is null");
  assert.deepEqual([membershipCount,pendingCount], reissue.code === 0 ? ["0","1"] : ["1","0"]);
  process.stdout.write("Six two-session races passed: revoke/accept, double acceptance, suspension/issuance, double provisioning, suspension/access change, and reissue/accept.\n");
} finally {
  if (started) await must("pg_ctl", ["-D",dataReal,"-m","fast","-w","stop"]);
  const verified = realpathSync(dataReal);
  if (verified !== dataReal || relative(cacheReal, verified) !== rel) throw new Error("Disposable directory changed; manual cleanup required");
  process.stdout.write("Disposable database stopped; its local cache directory is retained.\n");
}
