import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { promisify } from 'node:util';
import pg from 'pg';
import { prepareSyntheticContactsB2 } from './contacts-pglite-demo-1091.mjs';

const database = 'okado_contacts_recovery_ci';
if (process.env.PGHOST !== '127.0.0.1' || process.env.PGDATABASE !== database ||
    process.env.OKADO_CONTACTS_CI !== 'true' || (!process.env.P103_TEST_DATA_DIRECTORY && process.env.GITHUB_ACTIONS !== 'true')) {
  throw new Error('Disposable local PostgreSQL database required');
}
const options = { host:'127.0.0.1', port:Number(process.env.PGPORT), database, user:process.env.PGUSER, password:process.env.PGPASSWORD };
const admin = new pg.Pool(options);
const app = new pg.Pool({ ...options, options:'-c role=service_role' });
const exec = (...args) => admin.query(...args);
const script = path => readFile(new URL(`../../../${path}`, import.meta.url), 'utf8');
const release = 'supabase/install/contacts-1098-1100/';
const integration = '20261231121000_contacts_source_recovery_1098.sql';
const request = {
  p_user:'user-a',p_workspace:'wa',p_location:'site-a',p_query:'',p_page:1,p_limit:25,p_crm_verified:true,
  p_anchor:null,p_source:'all',p_marketing:'all',p_sort:'recent',p_event:'all',
  p_loyalty_scope:'00000000-0000-4000-8000-000000000001',p_seed_limit:200,p_work_limit:50,
};
const legacy = {
  loyalty_projection: 'select public.contacts_projection_b2_list_1091($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) result',
  detail: 'select public.contacts_history_detail_b2($1,$2,$3,$4,$5,$6,$7,$8,$9) result',
};
const read = async (op, args, proof, connection = app) => {
  const a={ ...request, ...args };
  const query = proof === undefined ? legacy[op] : 'select public.contacts_with_recovery_1098($1,$2,$3) result';
  const params = proof !== undefined ? [op,a,proof] : op === 'detail'
    ? [a.p_user,a.p_workspace,a.p_location,a.p_page,a.p_limit,a.p_crm_verified,a.p_anchor,a.p_event,a.p_loyalty_scope]
    : [a.p_user,a.p_workspace,a.p_location,a.p_query,a.p_page,a.p_limit,a.p_source,a.p_marketing,a.p_sort,a.p_loyalty_scope];
  return (await connection.query(query, params)).rows[0].result;
};
const postgresTool = promisify(execFile);
const restoreName = 'okado_contacts_recovery_restore_ci';
let temp, restored, restoredApp;
const tool = (program, args, target) => postgresTool(program, args, {
  windowsHide:true, env:{ ...Object.fromEntries(Object.entries(process.env).filter(([name])=>!/^PG/i.test(name))),
    PGHOST:options.host,PGPORT:String(options.port),PGDATABASE:target,PGUSER:options.user,PGPASSWORD:options.password },
});
const stageSql = 'select crm_source_recovery.stage_erasure($1,$2,$3,$4,$5)';
const eraseSql = "delete from public.leads where id='a1'; delete from public.archived_leads where id='archive-case'";
const withExpiry = state => ({ ...state, expiresAt:new Date(Date.now()+60_000).toISOString() });
const median = values => values.sort((a,b)=>a-b)[Math.floor(values.length/2)].toFixed(1);
const series = [
  ['liste','loyalty_projection',{}], ['pagination','loyalty_projection',{p_page:2}],
  ['recherche','loyalty_projection',{p_query:'synthetic-10'}],
  ['ancien_prenom','loyalty_projection',{p_query:'Jean-Pierre'}],
  ['fiche','detail',{p_anchor:'legacy:a2'}], ['export_1000','loyalty_projection',{p_limit:1000}],
];

async function benchmark(label, volume, proof) {
  for (const [operation, route, args] of series) {
    const times=[];
    for (let i=0;i<6;i++) {
      const start=performance.now();
      const result=await read(route,args,proof && withExpiry(proof));
      assert.equal(result.authorized,true);
      assert.equal(result.historicalIncomplete,false);
      if (route==='loyalty_projection') assert.equal(result.ready,true);
      if (i>0) times.push(performance.now()-start);
    }
    console.log(JSON.stringify({ label,volume,operation,medianMs:Number(median(times)) }));
  }
  const check=(await exec("select pg_get_functiondef('public.contacts_projection_leads_current_1091(text,text)'::regprocedure) body")).rows[0].body;
  const body=check.match(/AS \$function\$\r?\n([\s\S]*?)\$function\$/)?.[1];
  assert.ok(body);
  const conn=await admin.connect();
  try {
    await conn.query('begin');
    await conn.query("set local enable_nestloop=off; set local jit=off; set local work_mem='24MB'");
    if (proof) await conn.query("select set_config('okado.contacts_recovery_1098',$1,true)",[JSON.stringify(withExpiry(proof))]);
    const plan=(await conn.query('explain (analyze, buffers, format json) '+body
      .replace(/\bp_workspace\b/g,"'wa'").replace(/\bp_location\b/g,"'site-a'"))).rows[0]['QUERY PLAN'][0];
    const nodes=[];
    function collect(node) {
      nodes.push([node['Node Type'],node['Relation Name'],node['Actual Rows'],node['Actual Loops'],node['Actual Total Time']]);
      for (const child of node.Plans??[]) collect(child);
    }
    collect(plan.Plan);
    console.log(JSON.stringify({label,volume,consistencyExecutionMs:plan['Execution Time'],nodes: nodes.sort((a,b)=>b[4]*b[3]-a[4]*a[3]).slice(0,8)}));
  } finally { await conn.query('rollback'); conn.release(); }
}

async function volumeFixture(lo, hi) {
  // Materialize the deterministic batch to measure reads without measuring a
  // 300,000-row initial queue drain. Incremental latency is measured separately.
  await exec(`
    insert into public.leads(id,campaign_id,first_name,email,created_at,status)
    select 'bulk-'||n,'game-a','Nom synthétique','synthetic-'||(n/10)||'@example.test',
      '2026-04-04','lost' from generate_series(${lo},${hi}) n;
    insert into public.contacts_projection_sources_1091
      (workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
      select 'wa','site-a','lead',id,'email:'||email,1,created_at,first_name,email,campaign_id
      from public.leads where id like 'bulk-%' on conflict do nothing;
    insert into public.contacts_projection_groups_1091
      (workspace_id,location_id,group_key,email,first_name,first_source_at,last_source_at,source_count,participation_count,prize_count,
        representative_id,first_participation_at,last_participation_at)
      select 'wa','site-a',group_key,max(email),max(first_name),min(source_at),max(source_at),count(*),count(*),0,
        'legacy:'||max(source_id),min(source_at),max(source_at)
      from public.contacts_projection_sources_1091 where source_id like 'bulk-%' group by group_key on conflict do nothing;
    delete from public.contacts_projection_pending_1091 where lead_id like 'bulk-%';
    analyze public.leads; analyze public.contacts_projection_sources_1091; analyze public.contacts_projection_groups_1091;
  `);
}

try {
  assert.ok(options.port>0 && options.port<65536);
  const identity=(await exec("select current_database() name,current_setting('data_directory') dir")).rows[0];
  assert.equal(identity.name,database);
  if (process.env.P103_TEST_DATA_DIRECTORY) assert.equal(realpathSync.native(identity.dir),realpathSync.native(process.env.P103_TEST_DATA_DIRECTORY));
  assert.equal((await exec("select count(*)::int n from pg_tables where schemaname='public'")).rows[0].n,0);
  const migrate = path => script(path).then(exec);
  const runRelease = file => migrate(release+file);
  const assertInactiveGameFlow = async () => {
    const client = await admin.connect();
    try {
      await client.query('begin');
      await client.query("insert into public.campaign_events(campaign_id,event_type,metadata,created_at) " +
        "values ('game-a','game_played','{\"sessionId\":\"install-check\"}',now())");
      await client.query("insert into public.leads(id,campaign_id,first_name,email,created_at,prize_id,status) " +
        "values ('install-check','game-a','Fictif','install@example.test',now(),'prize','claimed')");
      const {rows:[won]}=await client.query("update public.leads set redeemed_at=now(),purchase_verified=true " +
        "where id='install-check' returning redeemed_at,purchase_verified");
      assert.ok(won.redeemed_at);
      assert.equal(won.purchase_verified,true);
      assert.equal((await client.query("select count(*)::int as n from public.campaign_participations " +
        "where campaign_id='game-a' and participation_id='lead:install-check'")).rows[0].n,1);
      const {rowCount}=await client.query("delete from public.leads where id='install-check'");
      assert.equal(rowCount,1);
    } finally { await client.query('rollback'); client.release(); }
  };
  await prepareSyntheticContactsB2({ exec, query:exec }, async () => {
  await exec(`
    alter table public.leads add column phone text,add column action_confirmed boolean,
      add column redemption_code text,add column reward_available_at timestamptz,add column reward_expires_at timestamptz,
      add column purchase_verified boolean default false;
    alter table public.archived_leads add column campaign_id text,add column merchant_id text,add column first_name text,
      add column email text,add column phone text,add column marketing_consent boolean,add column consent_timestamp timestamptz,
      add column prize_id text,add column status text,add column action_confirmed boolean,add column redemption_code text,
      add column reward_available_at timestamptz,add column reward_expires_at timestamptz,add column redeemed_at timestamptz,
      add column purchase_verified boolean,add column original_created_at timestamptz,add column purge_after timestamptz;
  `);
  await exec("alter table public.merchants add unique(workspace_id,id),add column company_name text; " +
    "alter table public.customer_scopes add unique(workspace_id,id); " +
    "update public.merchants set company_name='Boutique Démo' where id='site-a'");
  await migrate('supabase/migrations/20261225120000_loyalty_pilot_authorizations_1066.sql');
  const pilotGuard = await script('supabase/migrations/20261225121000_loyalty_pilot_guard_1066.sql');
  await exec(pilotGuard.replace('create function','create or replace function'));

    await exec("alter table public.crm_contacts enable row level security; alter table public.crm_contact_points enable row level security; " +
      "alter table public.crm_contact_points add column created_at timestamptz not null default now(); " +
      "create table public.archived_campaign_events(campaign_id text,event_type text); " +
      "create table public.merchant_team_auth_links(auth_user_id uuid,merchant_user_id text); " +
      "create table public.crm_erasure_journal(id uuid); " +
      "create table public.crm_history_links_1038(contact_id uuid,workspace_id text);");
    await migrate('supabase/migrations/20261229200000_crm_contacts_service_grants_1033.sql');
    const contacts1044=await script('supabase/migrations/20261221000000_contacts_list_1044.sql');
    await exec(contacts1044.match(/create function public\.list_crm_contacts_1044\([\s\S]*?\$\$;/i)[0]);
    const restrictions=await script('supabase/migrations/20261225150000_loyalty_identity_restriction_1066.sql');
    await exec(restrictions.match(/create function public\.loyalty_identity_restricted_1066\([\s\S]*?\$\$;/i)[0]);
    await exec('alter table public.leads add column redeemed_by_user_id text');
    await migrate('supabase/migrations/20261230112000_merchant_prize_mutation_1121.sql');
    const lotA="select pg_get_functiondef('public.mutate_merchant_lead_prize_1121(text,text,text,text,boolean)'::regprocedure) as definition";
    const originalLotA=(await exec(lotA)).rows[0].definition;
    await assertInactiveGameFlow();

    await assert.rejects(app.query("select public.delete_empty_campaign_1098('absent','site-a')"), {code:'42883'});
    const before=(await migrate('scripts/audit-contacts-recovery-1098-1100.sql')).rows;
    const candidateMarkers = before.filter(row=>row.section==='catalogue' && row.version>='20261229190000' &&
      !['20261229200000','20261225120000','20261225121000','20261222100000'].includes(row.version));
    assert.equal(new Set(candidateMarkers.map(row=>row.version)).size,15);
    assert.ok(candidateMarkers.every(row=>row.valeur===false));
    assert.equal(before.find(row=>row.controle==='public.crm_contacts' && row.version==='20261229200000').valeur,true);
    const rejected=async (filename, message) => {
      const conn=await admin.connect();
      try {
        const input=await script(release+filename);
        await assert.rejects(conn.query(input),message);
      } finally { await conn.query('rollback'); conn.release(); }
    };
    await exec('create table public.contacts_projection_pending_1091(temporary_test integer)');
    await rejected('01-contacts-b1-b2.sql',/Catalogue inattendu/);
    assert.equal((await exec("select to_regclass('public.contacts_projection_capture_1091') as capture")).rows[0].capture,null);
    await exec('drop table public.contacts_projection_pending_1091');
    await runRelease('01-contacts-b1-b2.sql');
    await rejected('01-contacts-b1-b2.sql',/Catalogue inattendu/);
    const beforeC=(await exec("select pg_get_functiondef('public.contacts_history_erasure_unverified_1091()'::regprocedure) as body")).rows[0].body;
    await exec("create or replace function public.contacts_history_erasure_unverified_1091() returns boolean language sql stable set search_path=pg_catalog as 'select false'");
    await rejected('02-chantier-c.sql',/Contacts B1 et B2 doivent être installés et inactifs/);
    await exec(beforeC);
    await runRelease('02-chantier-c.sql');
    await rejected('02-chantier-c.sql',/Contacts B1 et B2 doivent être installés et inactifs/);
    const post=await runRelease('03-postcontrole.sql');
    assert.ok(post.rows.length>100);
    assert.deepEqual(post.rows.filter(row=>row.ok!==true),[]);
    assert.equal((await exec(lotA)).rows[0].definition,originalLotA);
    await assertInactiveGameFlow();
    const removeEmpty="select public.delete_empty_campaign_1098($1,$2) as result";
    assert.equal((await exec(removeEmpty,['game-a','site-b'])).rows[0].result,'missing');
    assert.equal((await exec(removeEmpty,['game-a','site-a'])).rows[0].result,'has_history');
    await exec("insert into public.campaigns(id,merchant_id) values ('install-empty','site-a')");
    assert.equal((await exec(removeEmpty,['install-empty','site-a'])).rows[0].result,'deleted');
    await runRelease('04-retour-chantier-c.sql');
    await runRelease('05-retour-contacts-b1-b2.sql');
    assert.equal((await exec("select to_regnamespace('crm_source_recovery') as schema,to_regclass('public.contacts_projection_capture_1091') as capture")).rows[0].schema,null);
    assert.equal((await exec(lotA)).rows[0].definition,originalLotA);
    await runRelease('01-contacts-b1-b2.sql');
    // Supabase's installer owns the schema but cannot store custom GUCs in function metadata.
    await exec("create role okado_contacts_ddl_test nosuperuser; " +
      "do $$ begin execute format('grant %I to okado_contacts_ddl_test', current_user); end $$");
    const installer=await admin.connect();
    try {
      await installer.query('set role okado_contacts_ddl_test');
      assert.equal((await installer.query('show is_superuser')).rows[0].is_superuser,'off');
      await installer.query(await script(release+'02-chantier-c.sql'));
    } finally { await installer.query('rollback; reset role'); installer.release(); }
    assert.deepEqual((await runRelease('03-postcontrole.sql')).rows.filter(row=>row.ok!==true),[]);
    console.log('Contacts SQL: installation, refus d’un état partiel, postcontrôle, rollbacks et réapplication sur PostgreSQL.');
  });
  await exec("insert into public.loyalty_pilot_authorizations_1066(workspace_id,scope_id,location_id,state) " +
    "values ('wa',$1,'site-a','active')",[request.p_loyalty_scope]);
  const queryPilot = (operation,args,connection=app) => connection.query(
    'select public.contacts_pilot_1098($1,$2,$3) result',
    [operation,request.p_loyalty_scope,{...request,...args}]).then(r=>r.rows[0].result);
  // The simplified B2 fixture omits the pre-candidate archive status constraint.
  await exec("update public.archived_leads set status='lost' where status is null; alter table public.archived_leads alter column status set not null");
  const drawSchema=await script('supabase/migrations/20260619_public_draw_sessions.sql');
  await exec(drawSchema.split(';')[0]+'; alter table public.draw_sessions add column visit_id uuid; alter table public.leads add column contact_visit_id uuid');
  for (const [migration,routine] of [
    ['20261227100000_optional_player_marketing_consent_1086.sql','capture_pre_game_contact'],
    ['20261211120000_pre_game_contacts_and_visits_981.sql','finalize_draw_session_and_create_lead'],
    ['20260831_personal_data_lifecycle.sql','purge_personal_data'],
  ]) {
    const source=await script('supabase/migrations/'+migration);
    const definition=source.slice(source.indexOf('create or replace function public.'+routine+'(')).split('$$;')[0]+'$$;';
    assert.ok(definition.startsWith('create or replace function public.'+routine+'('));
    await exec(definition);
  }
  if (process.env.OKADO_CONTACTS_NATIVE_DEMO_PREPARE==='true') {
    if (!process.env.P103_TEST_DATA_DIRECTORY) throw new Error('Disposable local PostgreSQL directory required');
    await migrate('supabase/install/contacts-pilot-1091/02-installation.sql');
    await exec(`update public.contacts_projection_capture_1091 set pilot_location='site-a';
      update public.contacts_projection_capture_1091 set enabled=true,pilot_current_sources=true;
      delete from public.leads where id='demo-erased';
      insert into public.leads(id,campaign_id,first_name,email,created_at,status,contact_pending,marketing_consent,consent_timestamp) values
        ('demo-abandon','game-a','Collecte sans résultat','abandon@example.test','2026-04-01',null,true,false,null),
        ('demo-choice','game-a','Choix conservé','choix@example.test','2026-04-02','lost',false,true,'2026-04-02'),
        ('demo-choice-later','game-a','Choix conservé','choix@example.test','2026-04-03','lost',false,false,null),
        ('demo-homonym-one','game-a','Alex','alex.un@example.test','2026-04-02','lost',false,false,null),
        ('demo-homonym-two','game-a','Alex','alex.deux@example.test','2026-04-02','lost',false,false,null);
      with contacts as (
        insert into public.crm_contacts(workspace_id,scope_id,source,manual_first_name,manual_last_name)
        values ('wa','00000000-0000-4000-8000-000000000001','manual','Manuel','Exemple'),
               ('wa','00000000-0000-4000-8000-000000000001','manual','Opposition','Exemple')
        returning id,scope_id,manual_first_name
      ), addresses as (
        insert into public.crm_contact_points(workspace_id,scope_id,contact_id,kind,value)
        select 'wa',scope_id,id,'email',
          case manual_first_name when 'Manuel' then 'manuel@example.test' else 'opposition@example.test' end
        from contacts returning id,scope_id,contact_id,value
      )
      insert into public.crm_consent_events(id,workspace_id,scope_id,contact_id,contact_point_id,purpose,action,notice_version,source,occurred_at,recorded_at)
      select gen_random_uuid(),'wa',scope_id,contact_id,id,'marketing_email','opposed','demo-1','manual',now(),now()
      from addresses where value='opposition@example.test';`);
    for (let i=0;i<5;i++) await app.query("select public.contacts_projection_pilot_work_1091('site-a',true,null)");
    const {rows:[{result}]}=await app.query("select public.contacts_history_pilot_1091('loyalty_projection',$1,$2,null) result",
      [request.p_loyalty_scope,{...request,p_marketing:'opposed'}]);
    assert.deepEqual(result.rows.map(row=>row.email),['opposition@example.test']);
    await exec("comment on database okado_contacts_recovery_ci is 'Okado Contacts synthetic demo 1091'");
    console.log('Synthetic PostgreSQL template ready for the Contacts development route.');
  } else {
  const confined=await admin.connect();
  try {
    await confined.query('begin');
    const candidate='supabase/install/contacts-pilot-1091/';
    const bundle=async name=>confined.query((await script(candidate+name)).replace(/^begin;$/im,'').replace(/commit;\s*$/i,''));
    assert.deepEqual((await bundle('01-precontrole.sql')).rows.filter(row=>row.ok!==true),[]);
    await bundle('02-installation.sql');
    assert.deepEqual((await bundle('03-postcontrole.sql')).rows.filter(row=>row.ok!==true),[]);
    await bundle('04-retour.sql');
    await bundle('02-installation.sql');
    assert.deepEqual((await bundle('03-postcontrole.sql')).rows.filter(row=>row.ok!==true),[]);
    await confined.query(`update public.contacts_projection_capture_1091 set pilot_location='site-a';
      update public.contacts_projection_capture_1091 set enabled=true;
      set local timezone='UTC';
      insert into public.leads(id,campaign_id,first_name,email,created_at,status,contact_pending,contact_visit_id)
        values ('inside-pilot','game-a','Fixture','inside@example.test','2026-03-01T10:00:00Z',null,true,'00000000-0000-4000-8000-000000109101'),
               ('outside-pilot','game-b','Fixture','outside@example.test',now(),'lost',false,null);`);
    assert.deepEqual((await confined.query("select lead_id from public.contacts_projection_pending_1091 where lead_id like '%-pilot'")).rows,[{lead_id:'inside-pilot'}]);

    const liveRead=(operation,args)=>confined.query(
      'select public.contacts_history_pilot_1091($1,$2,$3,null) result',
      [operation,request.p_loyalty_scope,{...request,...args}]).then(r=>r.rows[0].result);
    const liveTick=(location,maintenance=false)=>confined.query(
      'select public.contacts_projection_pilot_work_1091($1,$2,null) result',
      [location,maintenance]).then(r=>r.rows[0].result);
    assert.equal(await liveRead('loyalty_projection',{}),null);
    assert.equal((await liveTick('site-a')).status,'blocked');
    await confined.query('update public.contacts_projection_capture_1091 set pilot_current_sources=true');
    assert.equal((await liveTick('site-b')).status,'unavailable');
    for (let i=0;i<3;i++) assert.equal((await liveTick('site-a',true)).status,'progress');
    const active=await liveRead('loyalty_projection',{p_query:'inside@example.test'});
    const homeRelease = 'supabase/install/r10-home-1176/';
    const homeBody = async name => (await script(homeRelease + name))
      .replace(/^begin;$/im, '').replace(/commit;\s*$/i, '');
    const homeSql = async name => confined.query(await homeBody(name));
    const checksTrue = async name => {
      const result = (await homeSql(name)).rows[0];
      assert.deepEqual(Object.entries(result).filter(([, value]) => value !== true), [], name);
    };
    assert.equal((await homeSql('01-precontrole.sql')).rows[0].colonnes_requises, false);
    await confined.query("alter table public.merchants add column time_zone text not null default 'Europe/Paris'");
    // Model SQL Editor ownership access without its installer being a PostgreSQL superuser.
    await confined.query('set local role okado_contacts_ddl_test');
    assert.equal((await confined.query('show is_superuser')).rows[0].is_superuser,'off');
    await checksTrue('01-precontrole.sql');
    const fixedHomeSql = await homeBody('02-installation.sql');
    const oldHomeSql = fixedHomeSql.replace(
      /(create function public\.advance_contacts_home_for_pilot_r10[^$]+set lock_timeout='150ms') as \$\$/,
      "$1\nset okado.contacts_recovery_1098=''\nset okado.contacts_workspace_1098='' as $$$$",
    );
    assert.notEqual(oldHomeSql,fixedHomeSql);
    await confined.query('savepoint r10_old_ddl');
    await assert.rejects(() => confined.query(oldHomeSql), { code:'42501', message:/permission denied to set parameter "okado\.contacts_recovery_1098"/ });
    await confined.query('rollback to savepoint r10_old_ddl');
    await checksTrue('01-precontrole.sql');
    await homeSql('02-installation.sql');
    await checksTrue('03-postcontrole.sql');
    assert.deepEqual((await confined.query(`select location_id, verified_at
      from crm_source_recovery.contacts_home_checkpoint_r10`)).rows, [{location_id:'site-a', verified_at:null}]);
    await confined.query('savepoint r10_replay');
    await assert.rejects(() => homeSql('02-installation.sql'), /Installation Accueil R10 refusé/);
    await confined.query('rollback to savepoint r10_replay');
    await checksTrue('03-postcontrole.sql');
    await confined.query('savepoint r10_used');
    await confined.query('update crm_source_recovery.contacts_home_checkpoint_r10 set revision = 1');
    await assert.rejects(() => homeSql('04-retour.sql'), /le certificat a déjà changé/);
    await confined.query('rollback to savepoint r10_used');
    await homeSql('04-retour.sql');
    await checksTrue('01-precontrole.sql');
    await homeSql('02-installation.sql');
    await checksTrue('03-postcontrole.sql');
    await homeSql('04-retour.sql');
    await checksTrue('01-precontrole.sql');
    await confined.query('reset role');
    console.log('R10: reproduced 42501 and verified the corrected SQL pack, grants, replay refusal and protected rollback under a non-superuser.');

    const checkpointVersion='20270101100000_contacts_home_checkpoint_r10.sql';
    const applyR10=async (folder)=>confined.query((await script('supabase/'+folder+'/'+checkpointVersion))
      .replace(/^begin;$/im,'').replace(/commit;\s*$/i,''));
    await applyR10('migrations');
    const r10=(workspace='wa',site='site-a',loyaltyScope=request.p_loyalty_scope)=>confined.query(
      'select * from crm_source_recovery.contacts_home_current_evidence_r10($1,$2,$3,$4)',
      [workspace,site,request.p_loyalty_scope,loyaltyScope]).then(r=>r.rows);
    const refreshR10=(user='user-a')=>confined.query(
      "select public.refresh_contacts_home_checkpoint_r10($1,'wa','site-a',$2) ok",
      [user,request.p_loyalty_scope]).then(r=>r.rows[0].ok);
    assert.deepEqual(await r10(),[]);
    assert.equal(await refreshR10('user-b'),false);
    assert.equal(await refreshR10(),true);
    const refreshConfiguredR10=(site)=>confined.query(
      'select public.refresh_contacts_home_for_pilot_r10($1) ok',[site]).then(r=>r.rows[0].ok);
    assert.equal(await refreshConfiguredR10('site-b'),false);
    const initialWindow=await r10();
    assert.ok(initialWindow[0].first_seen_from instanceof Date && initialWindow[0].first_seen_from<initialWindow[0].verified_at);
    assert.deepEqual(initialWindow[0].first_seen_until,initialWindow[0].verified_at);
    await confined.query('select pg_sleep(0.002)');
    assert.equal(await refreshConfiguredR10('site-a'),true);
    const checkpoint=await r10();
    assert.equal(checkpoint[0].game,'complete');
    assert.ok(checkpoint[0].first_seen_from>=initialWindow[0].first_seen_from);
    assert.ok(checkpoint[0].first_seen_until>checkpoint[0].first_seen_from);
    assert.equal(checkpoint[0].loyalty_applicability,'applies');
    assert.ok(checkpoint[0].stock_version && checkpoint[0].series_version);
    const [withoutLoyalty]=await r10('wa','site-a',null);
    assert.equal(withoutLoyalty.loyalty_applicability,'applies');
    assert.equal(withoutLoyalty.first_seen_from,null);
    assert.equal(withoutLoyalty.stock_version,null);
    assert.deepEqual(withoutLoyalty.standard_first_seen_from,checkpoint[0].first_seen_from);
    assert.deepEqual(withoutLoyalty.standard_first_seen_until,checkpoint[0].first_seen_until);
    assert.ok(withoutLoyalty.standard_stock_version && withoutLoyalty.standard_series_version);
    await confined.query('savepoint no_program');
    await confined.query("update public.loyalty_program_sites_1051 set selected=false where location_id='site-a'");
    const [noProgram]=await r10('wa','site-a',null);
    assert.equal(noProgram.loyalty_applicability,'absent');
    assert.ok(noProgram.first_seen_from instanceof Date && noProgram.stock_version);
    assert.notEqual(noProgram.stock_version,checkpoint[0].stock_version);
    assert.deepEqual((await r10())[0],noProgram);
    await confined.query('rollback to no_program');
    assert.deepEqual(await r10(),checkpoint);
    assert.deepEqual(await r10('wb','site-b'),[]);
    await confined.query('savepoint bad_group');
    await confined.query("update public.contacts_projection_groups_1091 set first_source_at=first_source_at-interval '1 day' where group_key='email:inside@example.test'");
    assert.deepEqual(await r10(),[]);
    assert.equal(await refreshR10(),false);
    await confined.query('rollback to bad_group');
    assert.equal((await confined.query(`select has_function_privilege('service_role',
      'crm_source_recovery.contacts_home_current_evidence_r10(text,text,uuid,uuid)','execute') visible`)).rows[0].visible,false);
    await confined.query("update public.contacts_projection_groups_1091 set first_name=first_name where group_key='email:inside@example.test'");
    assert.deepEqual(await r10(),[]);
    assert.equal(await refreshR10(),true);
    await confined.query(`insert into public.leads(id,campaign_id,first_name,email,created_at,status,contact_pending)
      values ('inside-r10','game-a','Fixture R10','inside-r10@example.test',now(),null,true)`);
    assert.deepEqual(await r10(),[]);
    assert.equal(await refreshR10(),false);
    assert.equal(await refreshConfiguredR10('site-a'),false);
    const advance=(site='site-a')=>confined.query(
      'select public.advance_contacts_home_for_pilot_r10($1) status',[site]).then(r=>r.rows[0].status);
    assert.equal(await advance('site-b'),'unavailable');
    await confined.query('savepoint old_repeat');
    await confined.query(`insert into public.leads(id,campaign_id,email,created_at,status,contact_pending)
      values ('inside-old-first','game-a','older@example.test',now()-interval '41 days',null,true),
        ('inside-old-repeat','game-a','older@example.test',now()-interval '2 days',null,true)`);
    assert.equal(await advance(),'current');
    assert.equal(await refreshR10(),true);
    const [range]=await r10();
    const {rows:[repeat]}=await confined.query(`select first_source_at,source_count
      from public.contacts_projection_groups_1091 where workspace_id='wa' and location_id='site-a'
        and group_key='email:older@example.test'`);
    assert.ok(repeat.first_source_at<range.first_seen_from);
    assert.equal(Number(repeat.source_count),2);
    await confined.query('rollback to old_repeat');
    await confined.query('savepoint old_finalization');
    await confined.query(`insert into public.leads(id,campaign_id,first_name,email,created_at,status,contact_visit_id)
      values ('inside-old-final','game-a','Fixture date inconnue','old-final@example.test',
        now()-interval '10 days','lost','00000000-0000-4000-8000-000000000033')`);
    assert.deepEqual(await r10(),[]);
    assert.equal(await advance(),'current');
    assert.equal((await r10())[0].first_seen_from,null);
    assert.equal(await refreshR10(),true);
    const limited=(await r10())[0];
    const {rows:[legacy]}=await confined.query("select created_at from public.leads where id='inside-old-final'");
    assert.deepEqual(limited.first_seen_from,legacy.created_at);
    await confined.query('rollback to old_finalization');
    const deltaStarted=performance.now();
    await confined.query('set local role service_role');
    try { assert.equal(await advance(),'current'); }
    finally { await confined.query('reset role'); }
    assert.equal((await confined.query("select nullif(current_setting('okado.contacts_recovery_1098',true),'') is null clean")).rows[0].clean,true);
    assert.equal((await r10())[0].stock_pending,false);
    console.log(`R10 delta one collection: ${(performance.now()-deltaStarted).toFixed(1)} ms incl. evidence read`);
    const unfinalized=await liveRead('loyalty_projection',{p_query:'inside-r10@example.test'});
    assert.equal(unfinalized.total,1);
    assert.equal(unfinalized.participations,0);
    await confined.query(`insert into public.leads(id,campaign_id,first_name,email,created_at,status,contact_pending)
      select 'inside-delta-'||n,'game-a','Fixture Delta','delta-'||n||'@example.test',now(),null,true
      from generate_series(1,21) n`);
    assert.deepEqual(await r10(),[]);
    const callerSettings = { recovery:'{"current_sources":false}', workspace:'wb' };
    const advanceWithCallerSettings = async (expected, site='site-a') => {
      await confined.query('set local role service_role');
      await confined.query(`select set_config('okado.contacts_recovery_1098',$1,true),
        set_config('okado.contacts_workspace_1098',$2,true)`, [callerSettings.recovery, callerSettings.workspace]);
      assert.equal(await advance(site),expected);
      assert.deepEqual((await confined.query(`select current_setting('okado.contacts_recovery_1098') recovery,
        current_setting('okado.contacts_workspace_1098') workspace`)).rows[0],callerSettings);
      await confined.query('reset okado.contacts_recovery_1098; reset okado.contacts_workspace_1098; reset role');
    };
    await advanceWithCallerSettings('unavailable','site-b');
    await advanceWithCallerSettings('pending');
    assert.equal((await r10())[0].stock_pending,true);
    assert.equal((await r10())[0].verified_at,null);
    await advanceWithCallerSettings('current');
    assert.equal((await r10())[0].stock_pending,false);
    const {rows:[createdManual]}=await confined.query(`with created as (
      insert into public.crm_contacts(workspace_id,scope_id,source,manual_first_name)
      values ('wa',$1,'manual','R10') returning id,scope_id
    ) insert into public.crm_contact_points(workspace_id,scope_id,contact_id,kind,value)
      select 'wa',scope_id,id,'email','manual-delta@example.test' from created returning contact_id`,
      [request.p_loyalty_scope]);
    assert.deepEqual(await r10(),[]);
    assert.equal(await advance(),'current');
    assert.equal((await liveRead('loyalty_projection',{p_query:'manual-delta@example.test'})).total,1);
    await confined.query("update public.crm_contact_points set value='inside-r10@example.test' where contact_id=$1",
      [createdManual.contact_id]);
    assert.deepEqual(await r10(),[]);
    assert.equal(await advance(),'current');
    assert.equal((await liveRead('loyalty_projection',{p_query:'manual-delta@example.test'})).total,0);
    assert.deepEqual((await liveRead('loyalty_projection',{p_query:'inside-r10@example.test'})).rows[0].sourceTypes.sort(),['game','manual']);
    await confined.query("update public.customer_scopes set status=status where workspace_id='wb'");
    assert.equal((await r10())[0].stock_pending,false);
    await confined.query("update public.customer_scopes set status=status where workspace_id='wa'");
    assert.deepEqual(await r10(),[]);
    assert.equal(await advance(),'unavailable');
    assert.equal(await refreshR10(),true);
    await confined.query('update crm_source_recovery.checkpoint set armed=true,suspended=false');
    assert.equal(await advance(),'unavailable');
    assert.deepEqual(await r10(),[]);
    await confined.query('update crm_source_recovery.checkpoint set armed=false,suspended=true');
    assert.equal(await advance(),'unavailable');
    assert.deepEqual(await r10(),[]);
    assert.equal(await refreshR10(),true);
    await applyR10('rollback');
    assert.equal((await confined.query("select to_regclass('crm_source_recovery.contacts_home_checkpoint_r10') checkpoint")).rows[0].checkpoint,null);
    assert.equal(active.ready,true);
    assert.equal(active.total,1);
    assert.equal(active.participations,0);
    const {verifiedAt,...coverage}=active.projectionEvidence;
    assert.ok(Date.parse(verifiedAt)<=Date.now());
    assert.deepEqual(coverage,{
      workspaceId:'wa',locationId:'site-a',scopeId:request.p_loyalty_scope,
      game:'complete',manual:'complete',loyalty:'complete',firstSeenFrom:null,firstSeenUntil:null,
    });
    const collectionAt=active.rows[0].firstSourceAt;
    await confined.query(`insert into public.draw_sessions(id,campaign_id,expires_at,visit_id)
      values ('inside-pilot-draw','game-a',now()+interval '1 hour','00000000-0000-4000-8000-000000109101');
      update public.leads set created_at=timezone('utc',transaction_timestamp()),status='lost',contact_pending=false
      where id='inside-pilot'`);
    const directAfterDraw=await liveRead('detail',{p_anchor:'legacy:inside-pilot'});
    assert.equal(directAfterDraw.rows[0].firstSourceAt,collectionAt);
    assert.ok(Date.parse(directAfterDraw.rows[0].firstParticipationAt)>Date.parse(collectionAt));
    for (let i=0;i<3;i++) await liveTick('site-a',true);
    const projectedAfterDraw=await liveRead('loyalty_projection',{p_query:'inside@example.test'});
    assert.equal(projectedAfterDraw.rows[0].firstSourceAt,collectionAt);
    assert.equal(projectedAfterDraw.participations,1);
    assert.equal(await liveRead('loyalty_projection',{p_user:'user-b',p_workspace:'wb',p_location:'site-b'}),null);
    assert.equal(await liveRead('loyalty_projection',{p_limit:1000}),null);
    assert.equal((await confined.query(
      'select public.contacts_history_pilot_1091($1,$2,$3,$4) result',
      ['loyalty_projection',request.p_loyalty_scope,request,{current_sources:true}])).rows[0].result,null);
    await confined.query("update public.merchant_workspace_memberships set role='cashier' where id='ma'");
    assert.equal(await liveRead('loyalty_projection',{}),null);
    await confined.query("update public.merchant_workspace_memberships set role='owner' where id='ma'");
    assert.equal(await liveRead('detail',{p_anchor:'legacy:outside-pilot'}).then(r=>r?.rows.length??0),0);
    assert.deepEqual((await confined.query(
      "select public.crm_legacy_history_available_1098(site,false,null) ready from unnest(array['site-a','site-b']) site")).rows,
    [{ready:true},{ready:true}]);
    await confined.query("delete from public.leads where id='inside-pilot'");
    assert.equal(await liveRead('detail',{p_anchor:'legacy:inside-pilot'}).then(r=>r?.rows.length??0),0);
    for (let i=0;i<3;i++) await liveTick('site-a',true);
    assert.equal((await liveRead('loyalty_projection',{p_query:'inside@example.test'})).total,0);
    await confined.query(`update public.contacts_projection_capture_1091 set pilot_current_sources=false;
      insert into public.leads(id,campaign_id,first_name,email,created_at,status,contact_pending)
        values ('inside-pilot','game-a','Fixture','inside@example.test',now(),null,true)`);
    assert.equal(await liveRead('loyalty_projection',{}),null);
    const {rows:[state]}=await confined.query(`update crm_source_recovery.checkpoint set armed=true,suspended=false
      returning generation,revision,receipt`);
    await confined.query("insert into crm_source_recovery.coverage values ('wa','leads','2025-01-01',gen_random_uuid()),('wb','leads','2025-01-01',gen_random_uuid())");
    const tick=(location,maintenance=false)=>confined.query(
      'select public.contacts_projection_pilot_work_1091($1,$2,$3) result',[location,maintenance,withExpiry(state)]).then(r=>r.rows[0].result);
    assert.equal((await tick('site-b')).status,'unavailable');
    assert.equal((await tick('site-a')).status,'progress');
    assert.equal((await confined.query("select count(*)::int as n from public.contacts_projection_sources_1091 where source_id='inside-pilot' and location_id='site-a'")).rows[0].n,1);
    await confined.query("update public.campaigns set merchant_id='site-b' where id='game-a'");
    for (let i=0;i<4;i++) await tick('site-a',true);
    assert.equal((await confined.query("select count(*)::int as n from public.contacts_projection_sources_1091 where location_id='site-b'")).rows[0].n,0);
    assert.equal((await confined.query("select count(*)::int as n from public.contacts_projection_bootstrap_1091 where location_id='site-b'")).rows[0].n,0);
    assert.equal((await confined.query("select count(*)::int as n from public.contacts_projection_sources_1091 where source_id='inside-pilot'")).rows[0].n,0);
  } finally { await confined.query('rollback'); confined.release(); }
  const historyPilotSql='select public.contacts_history_pilot_1091($1,$2,$3,$4) result';
  const historyPilot=(operation,args,proof,connection=app)=>connection.query(historyPilotSql,
    [operation,request.p_loyalty_scope,{...request,...args},proof]).then(r=>r.rows[0].result);
  const historyPilotMigration='20261231230000_contacts_history_pilot_1091.sql';
  assert.ok((await migrate('scripts/precheck-contacts-history-pilot-1091.sql')).rows.every(row=>row.ok===true));
  await migrate('supabase/migrations/'+historyPilotMigration);
  assert.ok((await migrate('scripts/check-contacts-history-pilot-1091.sql')).rows.every(row=>row.ok===true));
  await migrate('supabase/rollback/'+historyPilotMigration);
  await assert.rejects(() => historyPilot('detail',{},null),{code:'42883'});
  await migrate('supabase/migrations/'+historyPilotMigration);
  assert.equal(await historyPilot('detail',{p_anchor:'legacy:a1'},null),null);
  const audit = async () => Object.fromEntries((await migrate('scripts/audit-contacts-recovery-1098-1100.sql')).rows
    .filter(row=>row.section==='protection').map(row=>[row.controle,row.valeur]));
  const scopeAudit=(await migrate('scripts/audit-contacts-recovery-1098-1100.sql')).rows.find(row=>row.section==='recette');
  assert.equal(scopeAudit.valeur,true);
  assert.deepEqual(scopeAudit.details,[{
    location_id:'site-a',workspace_id:'wa',location_active:true,scope_id:request.p_loyalty_scope,
    scope_active:true,scope_single_site:true,loyalty_pilot_active:true,loyalty_active_programs:1,
  }]);
  const historicalBefore = (await exec("select id from public.leads where campaign_id='game-a' order by id")).rows;
  assert.ok(historicalBefore.some(row=>row.id==='a1'));
  assert.deepEqual(await audit(), {
    erasure_copy_index_present:true, copy_discard_trigger_present:true, service_can_call:true,
    anon_can_call:false, authenticated_can_call:false, journal_visible_or_writable:false,
    projection_visible_or_writable:false, pilot_service_can_call:true,
    pilot_anon_can_call:false, pilot_authenticated_can_call:false,
  });
  assert.equal((await app.query("select public.crm_legacy_history_available_1098('site-a',false,null) as ready")).rows[0].ready,true);

  const manual = p_query => queryPilot('list',{p_query,p_source:'manual',p_loyalty_scope:null});
  const save = ({contact=null,point=null,revision=null,first='Fictif'}={}) => queryPilot('save',{
    p_request:randomUUID(),p_contact:contact,p_point:point,p_revision:revision,p_email:'pilot-crm@example.test',
    p_first_name:first,p_last_name:'Exemple',p_confirm_split:false,
  });
  const added=await save();
  assert.equal(added.code,'saved');
  const editing=await queryPilot('editor',{p_contact:added.contact,p_point:added.point});
  assert.equal(editing.firstName,'Fictif');
  assert.equal((await manual('Fictif Exemple')).total,1);
  assert.equal((await save({...added,revision:editing.revision,first:'Modifié'})).code,'saved');
  assert.equal((await manual('Fictif Exemple')).total,0);
  assert.equal((await manual('Modifié Exemple')).rows[0].email,'pilot-crm@example.test');
  await exec("update public.merchant_workspace_memberships set role='manager' where id='ma'");
  assert.equal((await manual('Modifié Exemple')).total,1);
  assert.equal((await save()).code,'unavailable');
  await exec("update public.merchant_workspace_memberships set role='owner' where id='ma'");

  const matches=await queryPilot('list',{p_query:'camille.martin@example.test'});
  assert.equal(matches.total,1);
  assert.equal(matches.uniqueAddresses,1);
  assert.equal(matches.participations,0);
  assert.equal(matches.historicalIncomplete,true);
  assert.deepEqual(matches.rows[0].sourceTypes,['manual','loyalty']);
  assert.equal(matches.rows[0].loyaltyPrograms[0][0].stamps,7);
  assert.equal((await queryPilot('list',{p_query:'Jean-Pierre'})).total,0);
  assert.equal((await queryPilot('list',{p_query:'camille',p_source:'game'})).total,0);
  assert.equal((await queryPilot('list',{p_query:'camille',p_source:'import'})).total,0);
  assert.equal((await queryPilot('list',{p_query:'camille',p_marketing:'opposed'})).total,0);
  assert.equal((await queryPilot('list',{p_query:'camille',p_page:2,p_limit:1})).total,1);
  assert.equal((await queryPilot('list',{p_query:'camille',p_page:2,p_limit:1})).rows.length,0);
  assert.equal(await queryPilot('list',{p_limit:1001}),null);
  assert.equal(await queryPilot('detail',{p_anchor:'legacy:demo-camille'}),null);
  const imported=randomUUID();
  await exec("insert into public.crm_contacts(id,workspace_id,scope_id,source,created_at) values ($1,'wa',$2,'import',now())",
    [imported,request.p_loyalty_scope]);
  await exec("insert into public.crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ('wa',$1,$2,'email','camille.martin@example.test')",
    [request.p_loyalty_scope,imported]);
  const detail=await queryPilot('detail',{p_anchor:matches.rows[0].id});
  assert.equal(detail.rows[0].participations,0);
  assert.equal(detail.rows[0].sources,1);
  assert.ok(detail.history.some(event=>event.kind==='loyalty_stamp'));
  assert.ok(!JSON.stringify(detail).includes(imported));
  assert.ok(detail.history.every(event=>['crm','consent','loyalty_card','loyalty_stamp','loyalty_reward','loyalty_redemption'].includes(event.kind)));
  const caller=await app.connect();
  try {
    await caller.query('begin');
    const settings=['recovery','workspace','pilot_manual_detail'].map(name=>'okado.contacts_'+name+'_1098');
    const sentinel=['invalid-json','original-workspace','original-detail'];
    const readSettings=() => caller.query('select array[ current_setting($1), current_setting($2), current_setting($3) ] as settings',settings)
      .then(r=>r.rows[0].settings);
    for (const [index, setting] of settings.entries()) {
      await caller.query('select set_config($1,$2,true)',[setting,sentinel[index]]);
    }
    assert.deepEqual(await queryPilot('detail',{p_anchor:matches.rows[0].id},caller),detail);
    assert.deepEqual(await readSettings(),sentinel);
    await caller.query('savepoint pilot_error');
    await assert.rejects(queryPilot('unknown',{},caller),/Unknown Contacts pilot operation/);
    await caller.query('rollback to pilot_error');
    assert.deepEqual(await readSettings(),sentinel);
  } finally { await caller.query('rollback'); caller.release(); }
  const cards=await queryPilot('list',{p_query:'louise.robert',p_source:'loyalty'});
  assert.equal(cards.total,1);
  const card=await queryPilot('card',{p_contact:cards.rows[0].id.split(':')[1]});
  assert.equal(card.programs[0].stamps,3);
  assert.equal(card.programs[0].threshold,10);
  assert.ok(card.events.some(event=>event.kind==='loyalty_redemption'));
  await exec("update public.loyalty_pilot_authorizations_1066 set state='suspended' where location_id='site-a'");
  assert.equal(await queryPilot('card',{p_contact:cards.rows[0].id.split(':')[1]}),null);
  const independent=await queryPilot('list',{p_query:'camille'});
  assert.equal(independent.loyaltyAvailable,false);
  assert.deepEqual(independent.rows[0].sourceTypes,['manual']);
  await exec("update public.loyalty_pilot_authorizations_1066 set state='active' where location_id='site-a'");
  assert.equal(await queryPilot('list',{p_workspace:'wb',p_user:'user-b',p_location:'site-b'}),null);
  assert.equal(await queryPilot('card',{p_workspace:'wb',p_user:'user-b',p_location:'site-b',p_contact:cards.rows[0].id.split(':')[1]}),null);
  await exec("insert into public.customer_scope_locations values ($1,'wa','site-b','2000-01-01','2001-01-01')",[request.p_loyalty_scope]);
  assert.equal(await queryPilot('list',{}),null);
  assert.equal(await save(),null);
  await exec("delete from public.customer_scope_locations where workspace_id='wa' and location_id='site-b'");
  await exec("delete from public.crm_contact_points where contact_id=$1",[imported]);
  await exec("delete from public.crm_contacts where id=$1",[imported]);
  await exec("delete from public.crm_contact_points where contact_id=$1",[added.contact]);
  await exec("delete from public.crm_contacts where id=$1",[added.contact]);
  assert.deepEqual((await exec("select id from public.leads where campaign_id='game-a' order by id")).rows,historicalBefore);
  console.log('Contacts pilot: independent sources, targeted site, create/edit, loyalty, totals and missing migrations verified.');
  await exec("delete from public.leads where id='demo-erased'");
  const unproven=await read('loyalty_projection',{},null);
  assert.equal(unproven.historicalIncomplete,true);
  assert.equal(unproven.loyaltyAvailable,true);
  assert.ok(unproven.rows.some(row=>row.sourceTypes.includes('manual')));
  assert.ok(unproven.rows.every(row=>!row.sourceTypes.includes('game')));
  const anon=await admin.connect();
  try {
    await anon.query('set role anon');
    await assert.rejects(anon.query("select public.contacts_with_recovery_1098('history','{}',null)"),{ code:'42501' });
    await assert.rejects(queryPilot('list',{},anon),{ code:'42501' });
  } finally { await anon.query('reset role'); anon.release(); }

  await exec('update public.contacts_projection_capture_1091 set enabled=true');
  const { rows:[initial] }=await exec('update crm_source_recovery.checkpoint set armed=true,suspended=false returning generation,revision,receipt');
  await exec("insert into crm_source_recovery.coverage values ('wa','leads','2025-01-01',gen_random_uuid())");
  const proof=withExpiry(initial);
  assert.equal(await historyPilot('loyalty_projection',{},proof),null);
  assert.equal((await read('loyalty_projection',{},proof)).ready,false); // Existing synthetic source needs reconciliation.
  for (let i=0;i<3;i++) await read('tick',{},proof);
  const shared=await read('loyalty_projection',{p_query:'person@example.test'},proof);
  assert.equal(shared.ready,true);
  assert.equal(shared.rows.length,1);
  assert.equal(shared.rows[0].sources,2);
  assert.equal((await read('history',{p_query:'Jean-Pierre'},proof)).rows[0].firstName,'Jean');
  const pilotHistory=await historyPilot('loyalty_projection',{p_query:'Jean-Pierre'},proof);
  assert.equal(pilotHistory.rows[0].sources,2);
  assert.equal(pilotHistory.historicalIncomplete,false);
  assert.equal((await historyPilot('detail',{p_anchor:'legacy:a2'},proof)).history.filter(event=>event.source==='game').length,2);
  for (const [operation,args,lease] of [
    ['detail',{p_anchor:'legacy:b1'}, {...proof,revision:-1}],
    ['detail',{p_anchor:'legacy:a2',p_user:'user-b'},proof],
    ['detail',{p_anchor:'legacy:a2',p_location:'site-b'},proof],
    ['detail',{p_anchor:'legacy:a2'},{...proof,expiresAt:'2025-01-01'}],
    ['loyalty_projection',{p_limit:101},proof],
    ['loyalty_projection',{p_source:'import'},proof],
    ['tick',{},proof],
  ]) assert.equal(await historyPilot(operation,args,lease),null);
  const unprivileged=await admin.connect();
  try {
    for (const role of ['anon','authenticated']) {
      await unprivileged.query(`set role ${role}`);
      await assert.rejects(()=>historyPilot('detail',{p_anchor:'legacy:a2'},proof,unprivileged),{code:'42501'});
    }
  } finally { await unprivileged.query('reset role'); unprivileged.release(); }
  assert.equal((await read('loyalty_projection',{p_workspace:'wb',p_user:'user-a',p_location:'site-b'},proof)).authorized,false);
  const legacyAvailability = 'select public.crm_legacy_history_available_1098($1,true,$2) as ready';
  assert.equal((await app.query(legacyAvailability,['site-a',proof])).rows[0].ready,true);
  assert.equal((await app.query(legacyAvailability,['site-b',proof])).rows[0].ready,false);
  assert.equal((await app.query("select public.crm_legacy_history_available_1098('site-b',false,null) as ready")).rows[0].ready,false);

  await exec(`insert into public.archived_leads (id,original_created_at,status) values ('archive-case','2018-01-01','lost');`);
  temp=await mkdtemp(join(tmpdir(),'okado-contacts-b2-backup-'));
  const backup=join(temp,'before-erasure.dump');
  const backupAt=new Date().toISOString();
  await tool('pg_dump',['--format=custom','--file',backup],database);
  await exec('update crm_source_recovery.checkpoint set suspended=true');
  const op=randomUUID();
  const tokens=(await exec(`select array[
    crm_source_recovery.source_key(id, created_at),crm_source_recovery.source_key('archive-case','2018-01-01')
  ] keys from public.leads where id='a1'`)).rows[0].keys;
  const intent=[op,initial.generation,initial.revision,initial.receipt,tokens];
  const writer=await admin.connect();
  try {
    await writer.query('begin');
    await writer.query(stageSql,intent);
    await writer.query(eraseSql);
    assert.equal((await read('history',{p_query:'Jean-Pierre'},proof)).historicalIncomplete,true);
    assert.equal(await historyPilot('detail',{p_anchor:'legacy:a1'},proof),null);
    assert.equal((await app.query(legacyAvailability,['site-a',proof])).rows[0].ready,false);
    await writer.query('commit');
  } finally { await writer.query('rollback'); writer.release(); }

  assert.equal((await exec("select count(*)::int n from public.contacts_projection_sources_1091 where source_id='a1'")).rows[0].n,0);
  await exec("update crm_source_recovery.checkpoint set suspended=false");
  const current=withExpiry({ ...initial,receipt:op,revision:'1' });
  assert.equal((await read('history',{},proof)).historicalIncomplete,true);
  assert.equal((await read('history',{p_query:'Jean-Pierre'},current)).total,0);
  assert.equal((await read('detail',{p_anchor:'legacy:a1'},current)).rows.length,0);
  assert.equal((await read('detail',{p_anchor:'legacy:a2'},current)).rows.length,1);
  for (let i=0;i<3;i++) await read('tick',{},current);
  const rebuilt=await read('loyalty_projection',{p_query:'person@example.test'},current);
  assert.equal(rebuilt.ready,true);
  assert.equal(rebuilt.rows[0].sources,1);
  await exec("update public.contacts_projection_sources_1091 set first_name='Copie périmée' where source_id='a2'");
  assert.equal((await read('loyalty_projection',{p_query:'Copie périmée'},current)).ready,false);
  await read('recover',{},current);
  assert.equal((await read('loyalty_projection',{p_query:'person@example.test'},current)).ready,true);
  assert.equal((await read('loyalty_projection',{p_query:'Jean-Pierre',p_limit:1000},current)).total,0);
  assert.equal((await read('loyalty_projection',{},null)).historicalIncomplete,true);

  await exec('create database okado_contacts_recovery_restore_ci');
  await tool('pg_restore',['--exit-on-error','--dbname',restoreName,backup],restoreName);
  restored=new pg.Pool({ ...options,database:restoreName });
  restoredApp=new pg.Pool({ ...options,database:restoreName,options:'-c role=service_role' });
  assert.equal((await read('loyalty_projection',{},current,restoredApp)).historicalIncomplete,true);
  assert.equal((await restoredApp.query(legacyAvailability,['site-a',current])).rows[0].ready,false);
  assert.equal((await restoredApp.query(legacyAvailability,['site-a',withExpiry(initial)])).rows[0].ready,true);
  // The restored checkpoint still agrees with the former external state.
  // The current external state and operator isolation must govern re-entry.
  assert.equal((await restored.query("select count(*)::int n from public.leads where id='a1'")).rows[0].n,1);
  const replayer=await restored.connect();
  const recovered=withExpiry({ ...current,generation:randomUUID(),receipt:randomUUID() });
  const operatorCheck=(await script('scripts/check-contacts-restored-sources-1091.sql')).replace(
    'null::text,null::uuid,null::bigint,null::uuid,null::timestamptz',
    '$1::text,$2::uuid,$3::bigint,$4::uuid,$5::timestamptz');
  const acceptance=[request.p_workspace,recovered.generation,recovered.revision,recovered.receipt,backupAt];
  assert.ok((await restored.query(operatorCheck,acceptance)).rows.every(row=>row.ok===false));
  try {
    await replayer.query('begin');
    await replayer.query('update crm_source_recovery.checkpoint set suspended=true');
    await replayer.query(stageSql,intent);
    await replayer.query(eraseSql);
    await replayer.query('update crm_source_recovery.checkpoint set generation=$1,receipt=$2',
      [recovered.generation,recovered.receipt]);
    await replayer.query('commit');
  } finally { await replayer.query('rollback'); replayer.release(); }
  assert.deepEqual((await restored.query(operatorCheck,acceptance)).rows.filter(row=>row.ok!==true),[]);
  assert.equal((await restoredApp.query(legacyAvailability,['site-a',recovered])).rows[0].ready,false);
  await restored.query('update crm_source_recovery.checkpoint set suspended=false');
  assert.equal((await read('detail',{p_anchor:'legacy:a1'},recovered,restoredApp)).rows.length,0);
  assert.equal((await read('loyalty_projection',{},current,restoredApp)).historicalIncomplete,true);
  for (let i=0;i<3;i++) await read('tick',{},recovered,restoredApp);
  assert.equal((await read('loyalty_projection',{p_query:'person@example.test'},recovered,restoredApp)).rows[0].sources,1);
  await restoredApp.end(); restoredApp=null;
  await restored.end(); restored=null;
  await exec('drop database okado_contacts_recovery_restore_ci');

  if (process.env.OKADO_CONTACTS_RECOVERY_BENCHMARK === 'true') {
    // Restore the exact main readers temporarily for comparison on the same
    // post-erasure data. Keep the candidate journal and proof untouched.
    const snapshot=await exec(`select pg_get_functiondef(p) body from unnest(array[
      'public.contacts_history_erasure_unverified_1091()','public.contacts_history_lead_visible_1091(text,text)',
      'public.contacts_projection_readiness_1091(text,text)','public.contacts_projection_leads_current_1091(text,text)'
    ]::regprocedure[]) p`);
    const main=await script('supabase/rollback/'+integration);
    const oldComparison=main.match(/create or replace function public\.contacts_projection_leads_current_1091\([\s\S]*?\$\$;/i)?.[0];
    assert.ok(oldComparison);
    for (const [lo,hi] of [[0,999],[1000,9999],[10000,99999],[100000,299999]]) {
      await volumeFixture(lo,hi);
      await exec(`
        create or replace function public.contacts_history_erasure_unverified_1091() returns boolean language sql stable as 'select false';
        create or replace function public.contacts_history_lead_visible_1091(p_workspace text,p_lead text) returns boolean language sql stable as 'select true';
        create or replace function public.contacts_projection_readiness_1091(p_workspace text,p_location text) returns boolean language sql stable as 'select true';
        ${oldComparison}`);
      await benchmark('B2',hi+1);
      await exec(snapshot.rows.map(row=>row.body+';').join('\n'));
      await benchmark('B2+C',hi+1,withExpiry(current));
      if (hi===299999 && process.env.OKADO_CONTACTS_COMPARE_JOIN==='true') {
        const definition=snapshot.rows.find(row=>row.body.includes('FUNCTION public.contacts_projection_leads_current_1091')).body;
        const nested=definition.indexOf(') and not exists (');
        assert.ok(nested>0);
        const alternate=definition.slice(0,nested)+`) and not exists (
    select 1 from public.contacts_projection_sources_1091 s
    left join public.leads l on l.id=s.source_id
    left join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    left join public.archived_leads a on a.id=l.id
    where s.workspace_id=p_workspace and s.location_id=p_location and s.source_kind='lead'
      and (l.id is null or c.id is null or a.id is not null
        or l.campaign_id is distinct from s.source_parent_id
        or l.first_name is distinct from s.first_name or l.email is distinct from s.email
        or l.created_at is distinct from s.source_at or not isfinite(l.created_at) or btrim(l.id)='')
  )
$function$;`;
        const protectedProof=withExpiry(current);
        const before=await read('loyalty_projection',{p_query:'synthetic-10'},protectedProof);
        try {
          await exec(alternate);
          assert.deepEqual(await read('loyalty_projection',{p_query:'synthetic-10'},protectedProof),before);
          await exec("update public.contacts_projection_sources_1091 set email=null where source_id='bulk-0'");
          assert.equal((await read('loyalty_projection',{},protectedProof)).ready,false);
          await exec("update public.contacts_projection_sources_1091 set email='synthetic-0@example.test' where source_id='bulk-0'");
          await benchmark('B2+C-LEFT-JOIN',hi+1,withExpiry(current));
        } finally { await exec(definition); }
      }
      const start=performance.now();
      await exec(`insert into public.leads(id,campaign_id,first_name,email,created_at,status)
        values ($1,'game-a','Fraîcheur',$2,now(),'lost')`,[`fresh-${hi}`,`fresh-${hi}@example.test`]);
      await read('tick',{},withExpiry(current));
      const fresh=await read('loyalty_projection',{p_query:`fresh-${hi}`},withExpiry(current));
      assert.ok(fresh.ready && fresh.total===1);
      console.log(JSON.stringify({volume:hi+1,operation:'insert-tick-query',elapsedMs:Number((performance.now()-start).toFixed(1))}));
    }
  }
  console.log('Contacts B2 uses the candidate journal, checkpoint, reads and queue workers on PostgreSQL.');
  }
} finally {
  await Promise.all([admin.end(),app.end(),restored?.end(),restoredApp?.end()]);
  if (temp) await rm(temp,{recursive:true,force:true});
}
