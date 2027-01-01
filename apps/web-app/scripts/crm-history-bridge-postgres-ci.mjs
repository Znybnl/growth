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
import { prepareSourceRecoveryFixture, testSourceRecoveryFixture } from './crm-source-recovery-fixture.mjs';
import { prepareSourceOperations, testSourceOperations } from './crm-source-recovery-operations-ci.mjs';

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
const sourceWitness = join(temp, 'source-recovery-proof.json');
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
let readSourceLease;
const bridge = createPostgresHistoryBridge({
  pool: app, witness, integrityKey, tokenKey, locked: false, readSourceLease: () => readSourceLease(),
});
const scope = '00000000-0000-4000-8000-000000000001';
const other = '00000000-0000-4000-8000-000000000002';
const input = { actorId: 'owner', workspaceId: 'workspace', locationId: 'shop', scopeId: scope, sourceId: 'source' };
const factQuery = "select jsonb_agg(to_jsonb(l) order by id) as facts from leads l";
const apply = migration => fixture(`supabase/migrations/${migration}.sql`).then(body => sql(body));

const contactsList = "select public.list_crm_contacts_1044('owner','workspace','shop',$1,'','all','all',1,25) as result";
const unifiedList = "select public.contacts_history_list_1091('owner','workspace','shop','',1,25,true,null,'all','all','recent') as result";
const optional1091 = process.env.P103_LOCAL_1091_SQL;
const reverse1091 = process.env.P103_LOCAL_1091_AFTER_BRIDGE === 'true';
const rollout = async () => (await sql(await fixture('scripts/audit-crm-history-delivery-1038.sql'))).rows[0];
const definition = async name => (await sql(
  "select pg_get_functiondef(oid) as body from pg_proc where proname=$1 and pronamespace='public'::regnamespace",
  [name],
)).rows[0]?.body;

async function installGameRpcs() {
  const games = await fixture('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
  const metrics = games.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/)?.[0];
  const finish = games.match(/create or replace function public\.finalize_draw_session_and_create_lead\([\s\S]*?\n\$\$;/)?.[0];
  const legacy = await fixture('supabase/migrations/20260712_game_flow_integrity.sql');
  const redeem = legacy.match(/create or replace function public\.redeem_campaign_lead_prize\([\s\S]*?\n\$\$;/)?.[0];
  assert.ok(metrics && finish && redeem);
  await sql(metrics);
  await sql(finish);
  await sql(redeem);
  await sql(`
    revoke all on function public.finalize_draw_session_and_create_lead(text,text,text,text,boolean),
      public.redeem_campaign_lead_prize(text) from public,anon,authenticated;
    grant execute on function public.finalize_draw_session_and_create_lead(text,text,text,text,boolean),
      public.redeem_campaign_lead_prize(text) to service_role;
  `);
}

async function playAndRedeem(id) {
  await sql("insert into draw_sessions(id,campaign_id,status,prize_id) values ($1,'game','pending','fixture-prize')", [`draw-${id}`]);
  const { rows: [win] } = await app.query(
    'select prize_id, status, marketing_consent, redemption_code is not null as code from public.finalize_draw_session_and_create_lead($1,$2,$3,$4,false)',
    [`draw-${id}`, id, 'Fixture', `${id}@example.test`],
  );
  const { rows: [redemption] } = await app.query('select prize_id,status from public.redeem_campaign_lead_prize($1)', [id]);
  const { rows: [state] } = await sql(`select
    (select count(*)::int from campaign_participations where participation_id=$1) as plays,
    array(select event_type from campaign_events where lead_id=$2 order by event_type) as events,
    (select remaining_quantity from prizes where id='fixture-prize') as stock`, [`session:draw-${id}`, id]);
  return { win, redemption, state };
}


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
    -- Reproduce the seven default privileges observed on hosted Supabase.
    alter default privileges in schema public
      grant select, insert, update, delete, truncate, references, trigger on tables to service_role;
    create table merchant_workspaces(id text primary key);
    create table merchants(id text primary key,workspace_id text not null,location_status text not null);
    create table merchant_workspace_memberships(id text primary key,workspace_id text not null,merchant_user_id text not null,role text,status text);
    create table merchant_membership_locations(membership_id text references merchant_workspace_memberships, merchant_id text references merchants, primary key(membership_id,merchant_id));
    create table campaigns(id text primary key,merchant_id text not null references merchants,
      title text default 'Fixture', is_active boolean default true, campaign_local_settings jsonb default '{}',
      available_after_hours integer default 0, availability_duration_days integer default 20);
    create table prizes(id text primary key,campaign_id text not null references campaigns,label text,remaining_quantity integer);
    create table campaign_events(id text primary key,campaign_id text references campaigns on delete cascade,lead_id text,event_type text,metadata jsonb,created_at timestamptz);
    create table leads(id text primary key,campaign_id text not null references campaigns on delete cascade,email text not null,created_at timestamptz not null,status text,redeemed_at timestamptz,
      first_name text, prize_id text, contact_pending boolean default false, contact_visit_id uuid,
      prize_label_snapshot text, phone text, marketing_consent boolean, consent_timestamp timestamptz,
      action_confirmed boolean, redemption_code text, reward_available_at timestamptz, reward_expires_at timestamptz,
      purchase_verified boolean not null default false);
    create schema auth;
    create function auth.role() returns text language sql stable as 'select current_user::text';
    create table cashier_redemption_audits(id text, merchant_id text, campaign_id text, lead_id text,
      redemption_code text, operator_user_id text, status text, purchase_verified boolean,
      idempotency_key text, reason text, created_at timestamptz);
    create table reward_email_deliveries(id text primary key,campaign_id text,lead_id text,sent_at timestamptz);
    create table preview_participations(id text primary key);
    create table draw_sessions(id text primary key,campaign_id text,lead_id text,status text,prize_id text,
      expires_at timestamptz default (now()+interval '1 hour'),completed_at timestamptz,visit_id uuid);
    create table loyalty_presentations_1062(id uuid primary key);
    grant select,update on leads,campaigns to service_role;
    grant select on merchants,preview_participations to service_role;
  `);
  for (const migration of [
    '20260831_personal_data_lifecycle',
    '20261219170000_customer_scope_foundation_1022','20261220170000_crm_contacts_1033',
    '20261220180000_crm_consent_1033','20261220190000_crm_erasure_journal_1038',
    '20261221000000_contacts_list_1044',
    '20261221130000_loyalty_identity_1049','20261223170000_loyalty_identity_contact_1058',
    '20261225150000_loyalty_identity_restriction_1066',
  ]) await apply(migration);
  await sql('grant select on archived_leads to service_role');
  await sql(`
    insert into merchant_workspaces values ('workspace'),('other');
    insert into merchants values ('shop','workspace','active'),('sister','workspace','active'),('foreign','other','active');
    insert into merchant_workspace_memberships values ('member','workspace','owner','owner','active');
    insert into merchant_membership_locations values ('member','shop');
    insert into campaigns(id,merchant_id) values ('game','shop'),('sistergame','sister'),('foreigngame','foreign');
    insert into prizes values ('fixture-prize','game','Fixture',3);
    insert into customer_scopes(id,workspace_id,display_name,legal_controller_label,status,verified_config_at)
      values ('${scope}','workspace','fixture','fixture','active',now()),('${other}','other','fixture','fixture','active',now());
    insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from)
      values ('workspace','${scope}','shop','2024-01-01'),('workspace','${scope}','sister','2024-01-01'),
      ('other','${other}','foreign','2024-01-01');
    insert into leads(id,campaign_id,email,created_at,status,redeemed_at) values
      ('source','game','Fixture@EXAMPLE.TEST','2025-01-01T00:00:00.000321Z','redeemed','2025-01-02'),
      ('foreign','foreigngame','Fixture@example.test','2025-01-01','won',null),
      ('collision-a','game','Collision@example.test','2025-01-01','won',null),
      ('collision-b','sistergame','collision@example.test','2025-01-01','lost',null),
      ('restricted','game','restriction@example.test','2025-01-01','lost',null),
      ('retry','game','interrupted@example.test','2025-01-01','lost',null),
      ('revoked','game','revocation@example.test','2025-01-01','lost',null);

  `);
  await installGameRpcs();
  const baseline = await rollout();
  assert.equal(baseline['20261220190000_journal'], 'présent');
  assert.equal(baseline['20261229170000_bridge'], 'absent');
  assert.equal(baseline.grants_service_contacts_1033_conformes, false);
  assert.ok(baseline.tables_private && baseline.rpc_private && baseline.grants_service_conformes && baseline.dependances_presentes && baseline.role_sql_peut_preparer);

  await sql("insert into merchant_membership_locations values ('member','sister')");
  const { rows: [manual] } = await app.query(
    "select public.create_crm_contact_1044('owner','workspace','shop',$1,'manual@example.test') as id", [scope],
  );
  assert.ok(manual.id);
  const oldList = (await app.query(contactsList, [scope])).rows[0].result;
  assert.equal(oldList.total, 1);
  const oldGame = await playAndRedeem('okado-before');
  assert.equal(oldGame.win.status, 'claimed');
  assert.equal(oldGame.win.marketing_consent, false);
  assert.equal(oldGame.redemption.status, 'redeemed');
  assert.equal(oldGame.state.plays, 1);
  const retained = ['create_crm_contact_1044', 'finalize_draw_session_and_create_lead',
    'redeem_campaign_lead_prize', 'loyalty_identity_restricted_1066'];
  const existingDefinitions = await Promise.all(retained.map(definition));
  assert.ok(existingDefinitions.every(Boolean));
  await sql(`insert into loyalty_identities(workspace_id,scope_id,email) values ('workspace','${scope}','loyalty-before@example.test')`);
  const installUnified = async () => sql(await readFile(optional1091, 'utf8'));
  if (optional1091 && !reverse1091) await installUnified();
  const olderContacts = optional1091 && !reverse1091 ? (await app.query(unifiedList)).rows[0].result : null;
  const olderUnifiedBody = await definition('contacts_history_list_1091');
  const versions = [
    ['20261220210000_crm_erasure_idempotent_1038','20261220210000_append_idempotent'],
    ['20261220220000_crm_lead_qualification_1038','20261220220000_qualification'],
    ['20261220230000_crm_server_provenance_1038','20261220230000_provenance'],
  ];
  for (const [migration, state] of versions) {
    assert.equal((await rollout())[state], 'absent');
    await apply(migration);
    const current = await rollout();
    assert.equal(current[state], 'présent');
    assert.ok(current.tables_private && current.rpc_private);
    assert.equal(current.grants_service_conformes, state === '20261220210000_append_idempotent');
  }
  const pre = await sql(await fixture('scripts/precheck-crm-history-bridge-1038.sql'));
  assert.ok(Object.values(pre.rows[0]).every(Boolean));
  const listSignature = 'public.list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)';
  const migration = await fixture('supabase/migrations/20261229170000_crm_history_bridge_1038.sql');
  const migrationClient = await admin.connect();
  try {
    await migrationClient.query(`alter function ${listSignature} set search_path to public`);
    await assert.rejects(migrationClient.query(migration), /Unexpected Contacts definition or permissions/);
    await migrationClient.query('rollback');
    await migrationClient.query(`alter function ${listSignature} set search_path to pg_catalog, public`);
  } finally {
    migrationClient.release();
  }
  await sql(migration);
  const post = await sql(await fixture('scripts/check-crm-history-bridge-1038.sql'));
  assert.ok(Object.values(post.rows[0]).every(Boolean));
  assert.equal((await rollout())['20261229170000_bridge'], 'présent');
  const qualificationCheck = await fixture('scripts/check-crm-lead-qualification-grants-1038.sql');
  const qualificationGrants = async () => (await sql(qualificationCheck)).rows[0];
  assert.deepEqual(await qualificationGrants(), {
    qualification_present: true, rls_enabled: true, service_select: true, service_insert: true, service_update: true,
    service_without_delete: false, service_without_truncate: false,
    service_without_references: false, service_without_trigger: false,
  });
  const grantFix = '20261229180000_crm_lead_qualification_grants_1038';
  await apply(grantFix);
  const corrected = await qualificationGrants();
  assert.ok(Object.values(corrected).every(Boolean));
  await apply(grantFix);
  assert.deepEqual(await qualificationGrants(), corrected);
  assert.equal((await rollout()).grants_service_conformes, true);
  assert.equal((await rollout()).grants_service_contacts_1033_conformes, false);
  await assert.rejects(app.query("delete from public.crm_lead_qualification where false"), { code: '42501' });
  await assert.rejects(app.query('truncate public.crm_lead_qualification'), { code: '42501' });
  for (const [privilege, check] of [['REFERENCES', 'service_without_references'], ['TRIGGER', 'service_without_trigger']]) {
    await sql(`grant ${privilege} on public.crm_lead_qualification to service_role`);
    assert.equal((await rollout()).grants_service_conformes, false);
    assert.equal((await qualificationGrants())[check], false);
    await apply(grantFix);
  }
  assert.equal((await rollout()).grants_service_conformes, true);
  console.log('Qualification default privileges reproduced; exact REVOKE is idempotent and drift is detected.');
  if (optional1091 && reverse1091) await installUnified();
  const unifiedBeforeRollback = await definition('contacts_history_list_1091');
  await sql(await fixture('supabase/rollback/20261229170000_crm_history_bridge_1038.sql'));
  assert.equal((await rollout())['20261229170000_bridge'], 'absent');
  assert.equal(await definition('contacts_history_list_1091'), unifiedBeforeRollback);
  assert.deepEqual((await app.query(contactsList, [scope])).rows[0].result, oldList);
  await sql(migration);
  if (optional1091) {
    const unified = (await app.query(unifiedList)).rows[0].result;
    assert.equal(unified.authorized, true);
    assert.ok(unified.rows.some(row => row.email === 'manual@example.test'));
    if (await definition('contacts_history_erasure_unverified_1091')) {
      assert.equal(unified.historicalIncomplete, true);
      assert.equal(unified.rows.some(row => row.sourceTypes.includes('game')), false);
    }
    if (olderContacts) {
      assert.deepEqual(unified, olderContacts);
      assert.equal(await definition('contacts_history_list_1091'), olderUnifiedBody);
    }
    const unauthorized = await app.query(unifiedList.replace("'shop'","'foreign'"));
    assert.equal(unauthorized.rows[0].result.authorized, false);
    assert.equal((await sql(`select has_function_privilege('authenticated',
      'public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)','execute') as exposed`)).rows[0].exposed, false);
    console.log(`#1091 and #1043 coexist with #1091 applied ${reverse1091 ? 'after' : 'before'} the bridge migration.`);
  }
  assert.deepEqual((await app.query(contactsList, [scope])).rows[0].result, oldList);
  assert.deepEqual(await Promise.all(retained.map(definition)), existingDefinitions);
  assert.deepEqual(await playAndRedeem('okado-after'), oldGame);
  assert.equal((await sql("select qualification from crm_lead_qualification where lead_id='okado-after'")).rows[0].qualification, 'server_participation');
  assert.equal((await sql("select count(*)::int n from crm_history_links_1038")).rows[0].n, 0);
  assert.equal((await sql("select count(*)::int n from crm_consent_events")).rows[0].n, 0);
  await sql('delete from crm_contact_points where contact_id=$1', [manual.id]);
  await sql('delete from crm_contacts where id=$1', [manual.id]);
  await sql("delete from merchant_membership_locations where merchant_id='sister'");
  await sql(`insert into crm_lead_qualification(lead_id,workspace_id,qualification,evidence_ref,recorded_by)
    select id,case when id='foreign' then 'other' else 'workspace' end,'reviewed_real','fixture','reviewer'
    from leads where id not like 'okado-%'`);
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
  await apply('20261229200000_crm_contacts_service_grants_1033');
  assert.equal((await rollout()).grants_service_contacts_1033_conformes, true);
  await apply('20261231120000_crm_source_recovery_1098');
  const checkCandidate = await fixture('scripts/check-crm-source-recovery-1098.sql');
  const rollbackCandidate = await fixture('supabase/rollback/20261231120000_crm_source_recovery_1098.sql');
  assert.deepEqual((await sql(checkCandidate)).rows[0], {
    candidate_present: true, archive_present: true, archived_events_present: true,
    lifecycle_present: true, campaign_delete_present: true, source_guards: '6',
    browser_schema_access: false, service_can_stage: false, service_can_confirm_absence: false,
    service_can_access_journal: false,
    service_can_check_segment: true, anon_can_delete_campaign: false,
  });
  await sql(rollbackCandidate);
  assert.equal((await sql(checkCandidate)).rows[0].candidate_present, false);
  await apply('20261231120000_crm_source_recovery_1098');
  const preGame = await admin.connect();
  try {
    await preGame.query(`begin;
      set local timezone='UTC';
      alter table leads alter column created_at set default now();
      alter table leads alter column action_confirmed set default false;
      alter table campaign_events alter column created_at set default now();
      alter table campaigns add column goal_type text;
      create table campaign_actions(campaign_id text, kind text);
      create unique index on leads(campaign_id,contact_visit_id) where contact_visit_id is not null;
      update campaigns set campaign_local_settings='{"emailCaptureEnabled":true}' where id='game';`);
    const capture = await fixture('supabase/migrations/20261227100000_optional_player_marketing_consent_1086.sql');
    await preGame.query(capture.replace(/^begin;/i,'').replace(/commit;\s*$/i,''));
    const visit='00000000-0000-4000-8000-000000109101';
    const count=async()=> (await preGame.query("select count(*)::int n from campaign_participations where campaign_id='game'")).rows[0].n;
    const before=await count();
    const collect="select public.capture_pre_game_contact('game',$1,$2,'Fixture','continuity@example.test',$3)";
    await preGame.query(collect,[visit,'continuity',null]);
    await preGame.query(collect,[visit,'continuity-retry',false]);
    assert.deepEqual((await preGame.query("select status,contact_pending,marketing_consent from leads where contact_visit_id=$1",[visit])).rows,
      [{status:null,contact_pending:true,marketing_consent:false}]);
    assert.equal(await count(),before);
    const contact='00000000-0000-4000-8000-000000109102';
    const point='00000000-0000-4000-8000-000000109103';
    await preGame.query("insert into crm_contacts(id,workspace_id,scope_id) values ($1,'workspace',$2)",[contact,scope]);
    await preGame.query("insert into crm_contact_points(id,workspace_id,scope_id,contact_id,kind,value) values ($1,'workspace',$2,$3,'email','continuity@example.test')",[point,scope,contact]);
    const preference=()=>preGame.query("select latest_action,to_char(latest_occurred_at,'YYYY-MM-DD') as day,has_opposition from crm_consent_preferences where contact_point_id=$1",[point]).then(r=>r.rows);
    assert.deepEqual(await preference(),[]);
    const record=(n,action,day,evidence)=>preGame.query("select public.record_crm_consent_1033($1,'workspace',$2,$3,$4,$5,'fixture-v1','fixture',$6,$7)",
      ['00000000-0000-4000-8000-00000010910'+n,scope,contact,point,action,evidence,`2026-01-${day}T00:00:00Z`]);
    await record(5,'granted','05','fixture-grant');
    await preGame.query(collect,['00000000-0000-4000-8000-000000109110','collect-after-grant',false]);
    await preGame.query(collect,['00000000-0000-4000-8000-000000109115','collect-after-grant-2',null]);
    assert.deepEqual(await preference(),[{latest_action:'granted',day:'2026-01-05',has_opposition:false}]);
    await record(6,'opposed','20',null);
    await preGame.query(collect,['00000000-0000-4000-8000-000000109125','collect-after-opt-out',false]);
    assert.deepEqual(await preference(),[{latest_action:'opposed',day:'2026-01-20',has_opposition:true}]);
    await record(7,'granted','26','fixture-later-grant');
    assert.deepEqual(await preference(),[{latest_action:'granted',day:'2026-01-26',has_opposition:true}]);
    await preGame.query("update leads set created_at=now()-interval '1 minute' where id='continuity'");
    await preGame.query(collect,['00000000-0000-4000-8000-000000109134','archive-pending',false]);
    await preGame.query(collect,['00000000-0000-4000-8000-000000109136','expire-pending',false]);
    await preGame.query(`update leads set created_at=now()-interval '4 years' where id='archive-pending';
      update leads set created_at=now()-interval '6 years' where id='expire-pending';`);
    const provenance = await fixture('supabase/migrations/20270101010000_crm_pregame_provenance_1091.sql');
    await preGame.query(provenance.replace(/^begin;/i,'').replace(/commit;\s*$/i,''));
    const choices=await fixture('supabase/migrations/20270101020000_crm_game_email_choice_1091.sql');
    await preGame.query(choices.replace(/^begin;/i,'').replace(/commit;\s*$/i,''));
    await preGame.query("insert into draw_sessions(id,campaign_id,status,visit_id) values ('continuity-draw','game','pending',$1)",[visit]);
    const finalize=()=>preGame.query("select status from public.finalize_draw_session_and_create_lead('continuity-draw','unused','Fixture','continuity@example.test',false)");
    await preGame.query('savepoint before_arm');
    assert.equal((await finalize()).rows[0].status,'lost');
    assert.equal(await count(),before+1);
    await preGame.query('rollback to before_arm');
    await preGame.query("update crm_source_recovery.checkpoint set armed=true; update draw_sessions set prize_id='fixture-prize' where id='continuity-draw'");
    assert.equal((await finalize()).rows[0].status,'claimed');
    assert.equal(await count(),before+1);
    assert.deepEqual((await preGame.query(`select pre_game_collected_at=now()-interval '1 minute' as collected,
      created_at=now() as finalized, created_at<reward_expires_at as expires
      from leads where id='continuity'`)).rows,[{collected:true,finalized:true,expires:true}]);
    await preGame.query('savepoint immutable');
    await assert.rejects(preGame.query("update leads set pre_game_collected_at=now() where id='continuity'"),/Source provenance is immutable/);
    await preGame.query('rollback to immutable');

    const {rows:[state]}=await preGame.query('select generation,revision,receipt from crm_source_recovery.checkpoint');
    const {rows:[source]}=await preGame.query(`select crm_source_recovery.source_tokens(id,created_at,pre_game_collected_at)
      as tokens from leads where id='continuity'`);
    const intent="select crm_source_recovery.stage_erasure('00000000-0000-4000-8000-000000109130',$1,$2,$3,$4)";
    assert.equal(source.tokens.length,2);
    await preGame.query('savepoint partial_intent');
    await preGame.query(intent,[state.generation,state.revision,state.receipt,source.tokens.slice(0,1)]);
    await assert.rejects(preGame.query("delete from leads where id='continuity'"),/Source erasure requires a staged intent/);
    await preGame.query('rollback to partial_intent');
    await preGame.query(intent,[state.generation,state.revision,state.receipt,source.tokens]);
    await preGame.query("delete from leads where id='continuity'; set constraints all immediate");
    const {rows:[observed]}=await preGame.query("select count(*)::int as n from crm_source_recovery.erasure where observed");
    assert.equal(observed.n,2);

    // Replay the same external intent from the earlier pending state.
    await preGame.query('rollback to before_arm');
    await preGame.query('update crm_source_recovery.checkpoint set armed=true');
    await preGame.query(intent,[state.generation,state.revision,state.receipt,source.tokens]);
    await preGame.query("delete from leads where id='continuity'");
    const {rows:[absence]}=await preGame.query("select crm_source_recovery.confirm_restored_absence('00000000-0000-4000-8000-000000109130') as missing");
    assert.equal(Number(absence.missing),1);
    await preGame.query('set constraints all immediate; set constraints all deferred');

    const {rows:[plan]}=await preGame.query(`select generation,revision,receipt,crm_source_recovery.plan_personal_data_purge() as tokens
      from crm_source_recovery.checkpoint`);
    const {rows:[expired]}=await preGame.query(`select crm_source_recovery.source_key(id, created_at) as token
      from leads where id='expire-pending'`);
    assert.ok(plan.tokens.includes(expired.token));
    await preGame.query(intent.replace('109130','109131'),[plan.generation,plan.revision,plan.receipt,plan.tokens]);
    await preGame.query('select public.purge_personal_data(); set constraints all immediate');
    assert.deepEqual((await preGame.query("select status from archived_leads where id='archive-pending'")).rows,[{status:null}]);
    assert.deepEqual((await preGame.query("select observed from crm_source_recovery.erasure where source_token=$1",[expired.token])).rows,[{observed:true}]);

    const notice='okado-game-email-2027-01';
    const choice="select public.capture_pre_game_choice_1091('game',$1,$2,'Fixture','choice@example.test',$3,$4)";
    const choiceVisit='00000000-0000-4000-8000-000000109140';
    await preGame.query('savepoint browser_denied; set local role authenticated');
    await assert.rejects(preGame.query(choice,[choiceVisit,'positive-choice',true,notice]),{code:'42501'});
    await preGame.query('rollback to browser_denied; set local role service_role');
    await preGame.query(choice,[choiceVisit,'positive-choice',true,notice]);
    await preGame.query(choice,[choiceVisit,'retry-choice',true,notice]);
    await preGame.query(choice,['00000000-0000-4000-8000-000000109141','unchecked-choice',false,notice]);
    await preGame.query('reset role');
    const {rows:[evidence]}=await preGame.query("select game_email_choice as evidence from leads where id='positive-choice'");
    assert.equal(evidence.evidence.notice_version,notice);
    assert.equal(evidence.evidence.location_id,'shop');
    assert.equal(evidence.evidence.email,'choice@example.test');
    assert.equal(evidence.evidence.source,'pre_game_form');
    assert.ok(Date.parse(evidence.evidence.occurred_at));
    assert.deepEqual((await preGame.query("select game_email_choice from leads where id='unchecked-choice'")).rows,[{game_email_choice:null}]);
    assert.deepEqual((await preGame.query("select distinct kind from crm_source_recovery.marketing_email_register_1091 order by kind")).rows,
      [{kind:'crm_consent'},{kind:'game_choice'}]);
    assert.equal((await preGame.query("select count(*)::int as n from leads where id='retry-choice'")).rows[0].n,0);
    await preGame.query("insert into draw_sessions(id,campaign_id,status) values ('positive-draw','game','pending')");
    const {rows:[draw]}=await preGame.query(
      "select lead_id,status from public.finalize_draw_choice_1091('positive-draw','positive-draw-lead','Fixture','draw@example.test',true,$1)",[notice]);
    assert.deepEqual(draw,{lead_id:'positive-draw-lead',status:'lost'});
    assert.equal((await preGame.query("select game_email_choice->>'source' as source from leads where id='positive-draw-lead'")).rows[0].source,'draw_form');
    await preGame.query('savepoint consent_immutable');
    await assert.rejects(preGame.query("update leads set game_email_choice=null where id='positive-choice'"),/is immutable/);
    await preGame.query('rollback to consent_immutable');
  } finally { await preGame.query('rollback'); preGame.release(); }
  readSourceLease = await prepareSourceOperations(admin);
  const rollbackAttempt = await admin.connect();
  try {
    await assert.rejects(rollbackAttempt.query(rollbackCandidate), /preserve the journal/);
  } finally {
    await rollbackAttempt.query('rollback');
    rollbackAttempt.release();
  }
  const { rows: [sourceCatalogue] } = await sql(await fixture('scripts/audit-crm-source-recovery-1098.sql'));
  assert.equal(sourceCatalogue.leads_present, true);
  assert.equal(sourceCatalogue.archives_present, true);
  assert.equal(sourceCatalogue.archive_id_is_primary_key, true);
  assert.equal(sourceCatalogue.projection_journal_present, true);
  assert.equal(sourceCatalogue.purge_present, true);
  assert.equal(sourceCatalogue.campaign_delete_cascades_to_leads, true);
  assert.ok(sourceCatalogue.inbound_foreign_keys.some(key =>
    key.label === 'campaigns' && key.referencing_table === 'leads' && key.on_delete === 'cascade'));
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
  if (optional1091) {
    const { rows: [{ result }] } = await app.query(unifiedList);
    const group = result.rows.find(row => row.email.toLowerCase() === 'fixture@example.test');
    if (await definition('contacts_history_erasure_unverified_1091')) {
      assert.equal(group, undefined);
      assert.equal(result.historicalIncomplete, true);
      console.log('Protected #1091 omits bridge projections and flags unavailable history when the journal exists.');
    } else {
      assert.equal(group.sources, 2);
      console.log('Initial #1091 counts the bridge projection when deliberately materialized in fixtures.');
    }
  }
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
  const sourceCheckpoint = await prepareSourceRecoveryFixture(admin);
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
  const restoredBridge = createPostgresHistoryBridge({
    pool: restoredApp, witness, integrityKey, tokenKey, locked: false, readSourceLease,
  });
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
  await testSourceRecoveryFixture({
    admin, app, restored, restoredApp, checkpoint: sourceCheckpoint, witnessFile: sourceWitness,
  });
  await testSourceOperations({ admin, app, restored, restoredApp, initial: await readSourceLease() });
  console.log('PostgreSQL: source filtering, historical availability and recovery leases verified on synthetic rows.');
  console.log('PostgreSQL: authorization, concurrency, rollback, restore, collision and erasure checks passed.');
} finally {
  await Promise.all([admin.end(), app.end(), restored?.end(), restoredApp?.end()]);
  await rm(backup, { force: true });
  await rm(sourceWitness, { force: true });
  await rmdir(temp);
}
