import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { join, isAbsolute } from 'node:path';
import { tmpdir } from 'node:os';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const dir = process.env.P1051_PG_PACKAGE_DIR;
if (!dir || !isAbsolute(dir) || process.platform !== 'win32') throw new Error('Absolute P1051_PG_PACKAGE_DIR and Windows required');
const req = createRequire(join(dir, 'package.json'));
const { default: EmbeddedPostgres } = await import(pathToFileURL(req.resolve('embedded-postgres')).href);
const databaseDir = join(tmpdir(), 'okado-p1066-' + randomUUID());
const pg = new EmbeddedPostgres({ databaseDir, user: 'postgres', password: 'local-test', port: 56506, persistent: true });
let db, started = false;
try {
  await pg.initialise(); await pg.start(); started = true;
  db = pg.getPgClient(); await db.connect();
  await db.query(`create role anon; create role authenticated; create role service_role bypassrls;
    create table public.merchant_workspaces(id text primary key);
    create table public.merchants(id text primary key,workspace_id text not null references public.merchant_workspaces(id));
    create unique index on public.merchants(workspace_id,id);
    create table public.customer_scopes(id uuid primary key,workspace_id text not null references public.merchant_workspaces(id),unique(workspace_id,id));
    insert into public.merchant_workspaces values ('wa'),('wb');
    insert into public.merchants values ('a','wa'),('b','wb');
    insert into public.customer_scopes values ('00000000-0000-4000-8000-000000000001','wa');`);
  async function file(path) { return readFile(join(process.cwd(), path), 'utf8'); }
  async function checks(path) { const result = await db.query(await file(path)); assert.ok(Object.values(result.rows[0]).every(Boolean), JSON.stringify(result.rows[0])); }
  await checks('scripts/precheck-loyalty-pilot-1066.sql');
  await db.query('alter default privileges in schema public grant all on tables to service_role');
  await db.query(await file('supabase/migrations/20261225120000_loyalty_pilot_authorizations_1066.sql'));
  await checks('scripts/check-loyalty-pilot-1066.sql');
  const scope = '00000000-0000-4000-8000-000000000001';
  await assert.rejects(db.query(`insert into public.loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id) values ('wa',$1,'b')`, [scope]), /foreign key/);
  await db.query(`insert into public.loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id) values ('wa',$1,'a')`, [scope]);
  assert.equal((await db.query('select state from public.loyalty_pilot_authorizations_1066')).rows[0].state, 'suspended');
  await db.query('set role service_role');
  await assert.rejects(db.query('select * from public.loyalty_pilot_authorizations_1066'), /permission denied/);
  await db.query('reset role');
  await assert.rejects(db.query(await file('scripts/rollback-loyalty-pilot-1066.sql')), /Rollback refusé/);
  await db.query('rollback');
  await db.query('delete from public.loyalty_pilot_authorizations_1066');
  await db.query(await file('scripts/rollback-loyalty-pilot-1066.sql'));
  assert.equal((await db.query("select to_regclass('public.loyalty_pilot_authorizations_1066') is null as absent")).rows[0].absent, true);
  console.log('Pilot authorization foundation: isolated PostgreSQL ACL, isolation, default and rollback passed');
} finally {
  if (db) await db.end();
  if (started) execFileSync(join(dir, 'node_modules', '@embedded-postgres', 'windows-x64', 'native', 'bin', 'pg_ctl.exe'), ['-D', databaseDir, '-m', 'fast', 'stop'], { stdio: 'ignore' });
}
