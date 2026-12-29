import { execFile } from 'node:child_process';
import { mkdtemp, rm, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import pg from 'pg';
import { createPostgresHistoryBridge } from '../src/lib/crm-history-bridge-postgres.mjs';
import { calculateErasureHead } from '../src/lib/crm-history-erasure-guard.mjs';
import { reconcileRestoredErasureJournal } from '../src/lib/crm-history-erasure-recovery.mjs';
import { createPostgresErasureJournal, historyTokenKeyId } from '../src/lib/crm-history-erasure-postgres.mjs';

const database = 'okado_crm_history_ci';
const port = Number(process.env.PGPORT);
if (process.env.PGHOST !== '127.0.0.1' || process.env.PGDATABASE !== database ||
  process.env.OKADO_HISTORY_TEST !== 'true' || !Number.isInteger(port) || port < 1 || port > 65535 ||
  (!process.env.P103_TEST_DATA_DIRECTORY && process.env.GITHUB_ACTIONS !== 'true')) {
  throw new Error('Disposable local PostgreSQL database required');
}
const options = { host: '127.0.0.1', port, database, user: process.env.PGUSER, password: process.env.PGPASSWORD };
const admin = new pg.Pool({ ...options, application_name: 'crm-history-test-admin' });
const app = new pg.Pool({ ...options, application_name: 'crm-history-test-bridge', options: '-c role=service_role' });
const sql = (statement, values) => admin.query(statement, values);
const restoreName = 'okado_crm_history_restore_ci';
const execute = promisify(execFile);
const temp = await mkdtemp(join(tmpdir(), 'okado-crm-history-snapshot-'));
const backup = join(temp, 'before-erasure.dump');
let restored;
let restoredApp;
async function postgresTool(program, args, target) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^PG/i.test(name)));
  try {
    await execute(program, args, {
      windowsHide: true,
      env: { ...clean, PGHOST: '127.0.0.1', PGPORT: String(port), PGDATABASE: target,
        PGUSER: options.user, PGPASSWORD: options.password },
    });
  } catch {
    throw new Error('Disposable PostgreSQL backup or restore failed');
  }
}
const fixture = file => readFile(new URL(`../../../${file}`, import.meta.url), 'utf8');
const integrityKey = Buffer.alloc(32, 1);
const tokenKey = Buffer.alloc(32, 2);
let outside = { revision: 0, entries: [] };
let head = { ...calculateErasureHead({ journal: outside, integrityKey }), tokenKeyId: historyTokenKeyId(tokenKey) };
const witness = {
  async readHead() { return head; },
  async appendDurably({ entry, expectedHead, nextHead }) {
    assert.deepEqual(expectedHead, head);
    outside = { revision: entry.revision, entries: [...outside.entries, entry] };
    head = nextHead;
  },
};
const bridge = createPostgresHistoryBridge({ pool: app, witness, integrityKey, tokenKey, locked: false });
const scope = '00000000-0000-4000-8000-000000000001';
const other = '00000000-0000-4000-8000-000000000002';
const input = { actorId: 'owner', workspaceId: 'workspace', locationId: 'shop', scopeId: scope, sourceId: 'source' };
const factQuery = "select jsonb_agg(to_jsonb(l) order by id) as facts from leads l";
const apply = migration => fixture(`supabase/migrations/${migration}.sql`).then(body => sql(body));

async function setup() {
  const identity = await sql("select current_database() as db, current_setting('data_directory') as dir");
  assert.equal(identity.rows[0].db, database);
  if (process.env.P103_TEST_DATA_DIRECTORY) {
    assert.equal(realpathSync.native(identity.rows[0].dir), realpathSync.native(process.env.P103_TEST_DATA_DIRECTORY));
  }
  assert.equal((await sql("select count(*)::int as n from pg_tables where schemaname='public'")).rows[0].n, 0);
  await sql(`
    do $$ begin
      if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if;
      if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
      if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role bypassrls; end if;
    end $$;
    create table merchant_workspaces(id text primary key);
    create table merchants(id text primary key,workspace_id text not null,location_status text not null);
    create table merchant_workspace_memberships(id text primary key,workspace_id text not null,merchant_user_id text not null,role text,status text);
    create table merchant_membership_locations(membership_id text references merchant_workspace_memberships, merchant_id text references merchants, primary key(membership_id,merchant_id));
    create table campaigns(id text primary key,merchant_id text not null references merchants);
    create table leads(id text primary key,campaign_id text not null references campaigns,email text not null,created_at timestamptz not null,status text,redeemed_at timestamptz);
    create table archived_leads(id text primary key);
    create table preview_participations(id text primary key);
    create table draw_sessions(id text primary key,campaign_id text,lead_id text,status text);
    create table loyalty_presentations_1062(id uuid primary key);
    grant select,update on leads,campaigns to service_role;
    grant select on merchants,archived_leads,preview_participations to service_role;
  `);
  for (const migration of [
    '20261219170000_customer_scope_foundation_1022','20261220170000_crm_contacts_1033',
    '20261220180000_crm_consent_1033','20261220190000_crm_erasure_journal_1038',
    '20261220210000_crm_erasure_idempotent_1038','20261220220000_crm_lead_qualification_1038',
    '20261220230000_crm_server_provenance_1038','20261221000000_contacts_list_1044',
    '20261221130000_loyalty_identity_1049','20261225150000_loyalty_identity_restriction_1066',
  ]) await apply(migration);
  const pre = await sql(await fixture('scripts/precheck-crm-history-bridge-1038.sql'));
  assert.ok(Object.values(pre.rows[0]).every(Boolean));
  await apply('20261229170000_crm_history_bridge_1038');
  const post = await sql(await fixture('scripts/check-crm-history-bridge-1038.sql'));
  assert.ok(Object.values(post.rows[0]).every(Boolean));
  await sql(`
    insert into merchant_workspaces values ('workspace'),('other');
    insert into merchants values ('shop','workspace','active'),('sister','workspace','active'),('foreign','other','active');
    insert into merchant_workspace_memberships values ('member','workspace','owner','owner','active');
    insert into merchant_membership_locations values ('member','shop');
    insert into campaigns values ('game','shop'),('sistergame','sister'),('foreigngame','foreign');
    insert into customer_scopes(id,workspace_id,display_name,legal_controller_label,status,verified_config_at)
      values ('${scope}','workspace','fixture','fixture','active',now()),('${other}','other','fixture','fixture','active',now());
    insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from)
      values ('workspace','${scope}','shop','2024-01-01'),('workspace','${scope}','sister','2024-01-01'),
      ('other','${other}','foreign','2024-01-01');
    insert into leads values
      ('source','game','Fixture@EXAMPLE.TEST','2025-01-01T00:00:00.000321Z','redeemed','2025-01-02'),
      ('foreign','foreigngame','Fixture@example.test','2025-01-01','won',null),
      ('collision-a','game','Collision@example.test','2025-01-01','won',null),
      ('collision-b','sistergame','collision@example.test','2025-01-01','lost',null),
      ('restricted','game','restriction@example.test','2025-01-01','lost',null),
      ('retry','game','interrupted@example.test','2025-01-01','lost',null),
      ('revoked','game','revocation@example.test','2025-01-01','lost',null);
    insert into crm_lead_qualification(lead_id,workspace_id,qualification,evidence_ref,recorded_by)
      select id,case when id='foreign' then 'other' else 'workspace' end,'reviewed_real','fixture','reviewer' from leads;
  `);
}

async function race(write, operation) {
  const writer = await admin.connect();
  let reader;
  try {
    await writer.query('begin');
    await write(writer);
    reader = operation();
    // Observe the separate backend actually waiting for the writer.
    for (let attempt = 0; attempt < 50; attempt++) {
      const waiting = (await sql("select 1 from pg_stat_activity where application_name='crm-history-test-bridge' and wait_event_type='Lock'")).rowCount;
      if (waiting) {
        await writer.query('commit');
        return await reader;
      }
      await delay(50);
    }
    throw new Error('Independent PostgreSQL lock was not observed');
  } finally {
    await writer.query('rollback');
    writer.release();
    await reader?.catch(() => undefined);
  }
}

try {
  await setup();
  const before = (await sql(factQuery)).rows;
  assert.equal((await bridge.process(input)).state, 'hold_unauthorized');
  await sql("insert into merchant_membership_locations values ('member','sister')");
  assert.equal((await bridge.process({ ...input, workspaceId: 'other', locationId: 'foreign', scopeId: other })).state, 'hold_unauthorized');
  assert.equal((await bridge.process({ ...input, sourceId: 'foreign' })).state, 'hold_source');
  assert.equal((await bridge.process({ ...input, sourceId: 'collision-a', materialize: true })).state, 'hold_source_collision');
  const wrongKey = createPostgresHistoryBridge({ pool: app, witness, integrityKey, tokenKey: Buffer.alloc(32, 3), locked: false });
  assert.equal((await wrongKey.process(input)).state, 'hold_recovery');
  assert.equal((await bridge.process(input)).state, 'eligible');
  assert.equal((await bridge.qualify({ ...input, qualification: 'reviewed_real', evidenceRef: 'review-fixture' })).state, 'qualified');
  assert.equal((await sql('select count(*)::int n from crm_contacts')).rows[0].n, 0);

  const concurrent = await Promise.all([bridge.process({ ...input, materialize: true }), bridge.process({ ...input, materialize: true })]);
  assert.deepEqual(concurrent.map(result => result.state).sort(), ['already_materialized', 'materialized']);
  const list = await app.query("select public.list_crm_contacts_1044('owner','workspace','shop',$1,'','all','all',1,25) as result", [scope]);
  assert.deepEqual(list.rows[0].result, { authorized: true, rows: [], total: 0 });
  assert.equal((await app.query("select has_table_privilege('authenticated','public.crm_history_links_1038','select') as exposed")).rows[0].exposed, false);

  const identity = await sql("insert into loyalty_identities(workspace_id,scope_id,email) values ('workspace',$1,'restriction@example.test') returning id", [scope]);
  const restricted = await race(
    writer => writer.query("select loyalty_restrict_identity_1066('workspace',$1,$2)", [scope, identity.rows[0].id]),
    () => bridge.process({ ...input, sourceId: 'restricted', materialize: true }),
  );
  assert.equal(restricted.state, 'hold_restricted');
  const revoked = await race(
    writer => writer.query("update merchant_workspace_memberships set status='suspended' where id='member'"),
    () => bridge.process({ ...input, sourceId: 'revoked', materialize: true }),
  );
  assert.equal(revoked.state, 'hold_unauthorized');
  await sql("update merchant_workspace_memberships set status='active' where id='member'");

  await sql(`create function test_interrupt() returns trigger language plpgsql as $$begin raise exception 'test interruption'; end$$;
    create trigger test_interrupt before insert on crm_history_links_1038 for each row execute function test_interrupt()`);
  const retry = { ...input, sourceId: 'retry', materialize: true };
  await assert.rejects(bridge.process(retry), /transaction unconfirmed/);
  assert.equal((await sql('select count(*)::int n from crm_contacts')).rows[0].n, 1);
  await sql('drop trigger test_interrupt on crm_history_links_1038');
  assert.equal((await bridge.process(retry)).state, 'materialized');

  const rollback = await fixture('supabase/rollback/20261229170000_crm_history_bridge_1038.sql');
  const rollbackClient = await admin.connect();
  try {
    await assert.rejects(rollbackClient.query(rollback), /Bridge links present/);
    await rollbackClient.query('rollback');
  } finally {
    rollbackClient.release();
  }
  await postgresTool('pg_dump', ['--format=custom', '--file', backup], database);
  // The erase transaction owns both locks when its independent append is paused.
  let entered;
  const arrived = new Promise(resolve => { entered = resolve; });
  let release;
  const pause = new Promise(resolve => { release = resolve; });
  const slowWitness = { ...witness, async appendDurably(value) {
    entered();
    await pause;
    await witness.appendDurably(value);
  } };
  const eraser = createPostgresHistoryBridge({ pool: app, witness: slowWitness, integrityKey, tokenKey, locked: false });
  const erase = eraser.eraseProjection(input);
  let replay;
  try {
    await Promise.race([arrived, erase.then(() => assert.fail('Erasure did not reach independent append'))]);
    replay = bridge.process({ ...input, materialize: true });
    let observed = false;
    for (let attempt = 0; attempt < 50 && !observed; attempt++) {
      observed = (await sql("select 1 from pg_stat_activity where application_name='crm-history-test-bridge' and wait_event_type='Lock'")).rowCount > 0;
      if (!observed) await delay(50);
    }
    assert.equal(observed, true);
  } finally {
    release();
    await erase.catch(() => undefined);
    await replay?.catch(() => undefined);
  }
  assert.equal((await erase).state, 'erased_projection');
  assert.equal((await replay).state, 'hold_erased');
  assert.deepEqual((await sql(factQuery)).rows, before);
  assert.equal((await sql('select count(*)::int n from crm_consent_events')).rows[0].n, 0);

  // Restore a genuine pg_dump into a distinct, newly created local database.
  await sql('create database okado_crm_history_restore_ci');
  await postgresTool('pg_restore', ['--exit-on-error', '--dbname', restoreName, backup], restoreName);
  restored = new pg.Pool({ ...options, database: restoreName });
  restoredApp = new pg.Pool({ ...options, database: restoreName, options: '-c role=service_role' });
  const restoredBridge = createPostgresHistoryBridge({ pool: restoredApp, witness, integrityKey, tokenKey, locked: false });
  assert.equal((await restoredBridge.process(input)).state, 'hold_recovery');
  assert.equal((await restoredBridge.reconcile(input)).state, 'hold_recovery');
  const primary = createPostgresErasureJournal({ query: restoredApp.query.bind(restoredApp) });
  await reconcileRestoredErasureJournal({ primary, archive: { read: async () => outside }, protectedHead: head, integrityKey });
  assert.equal((await restoredBridge.reconcile(input)).state, 'hold_reconciliation');
  assert.deepEqual(await restoredBridge.reconcile({ ...input, removeErased: true }), { state: 'reconciled', consistent: 1, erased: 1, incomplete: 0 });
  assert.equal((await restoredBridge.process(input)).state, 'hold_erased');
  await restored.query("delete from crm_contact_points where contact_id=(select contact_id from crm_history_links_1038 where source_id='retry')");
  assert.equal((await restoredBridge.reconcile(input)).state, 'hold_reconciliation');
  assert.equal((await restoredBridge.process(retry)).state, 'hold_reconciliation');
  assert.deepEqual((await restored.query(factQuery)).rows, before);
  console.log('PostgreSQL: authorization, concurrency, rollback, restore, collision and erasure checks passed.');
} finally {
  await Promise.all([admin.end(), app.end(), restored?.end(), restoredApp?.end()]);
  await rm(backup, { force: true });
  await rmdir(temp);
}
