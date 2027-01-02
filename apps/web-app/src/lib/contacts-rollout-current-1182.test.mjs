import assert from 'node:assert/strict';
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { prepareSyntheticContactsB2 } from '../../scripts/contacts-pglite-demo-1091.mjs';

const file = (version, folder = 'migrations') =>
  readFile(new URL('../../../../supabase/' + folder + '/' + version + '.sql',import.meta.url),'utf8');
const bundle = name => file(name,'install/contacts-rollout-1182');
async function passes(db, name) {
  const result = await db.query(await bundle(name));
  assert.ok(result.rows.length === 1 && Object.values(result.rows[0]).every(value => value === true));
}

test('standard Contacts reads current sources and provisions a monosite only after confirmation',async () => {
  const native=process.env.OKADO_CONTACTS_NATIVE_WORKER==='true';
  let db;
  if (native) {
    const { default: pg }=await import('pg');
    const database=process.env.PGDATABASE;
    assert.match(database,/^okado_contacts_rollout_worker_ci[0-9]+$/);
    db=new pg.Pool({host:'127.0.0.1',port:Number(process.env.PGPORT),user:'postgres',database,max:4});
    db.exec=(sql)=>db.query(sql);
  } else db=new PGlite();
  try {
    if (native) {
      const {rows:[marker]}=await db.query("select current_database() as name,current_setting('data_directory') as dir,to_regclass('public.merchants') as merchants");
      assert.equal(marker.name,process.env.PGDATABASE);
      if (process.env.P103_TEST_DATA_DIRECTORY) {
        assert.equal(realpathSync(marker.dir),realpathSync(process.env.P103_TEST_DATA_DIRECTORY));
      } else assert.equal(process.env.GITHUB_ACTIONS,'true');
      assert.equal(marker.merchants,null);
    }
    await prepareSyntheticContactsB2(db);
    await db.exec([
      'alter table public.contacts_projection_capture_1091 add column pilot_location text',
      'alter table public.merchants add column company_name text, add column time_zone text, add column created_at timestamptz not null default now()',
      'alter table public.leads add column pre_game_collected_at timestamptz, add column contact_visit_id uuid, add column phone text, add column action_confirmed boolean, add column redemption_code text, add column reward_available_at timestamptz, add column reward_expires_at timestamptz, add column purchase_verified boolean default false',
      'alter table public.archived_leads add column original_created_at timestamptz, add column campaign_id text, add column merchant_id text, add column first_name text, add column email text, add column phone text, add column marketing_consent boolean, add column consent_timestamp timestamptz, add column prize_id text, add column status text, add column action_confirmed boolean, add column redemption_code text, add column reward_available_at timestamptz, add column reward_expires_at timestamptz, add column redeemed_at timestamptz, add column purchase_verified boolean',
      'alter table public.customer_scopes add column display_name text, add column legal_controller_label text, add column time_zone text, add column verified_config_at timestamptz, alter column id set default gen_random_uuid()',
      "update public.contacts_projection_capture_1091 set pilot_location='merchant-f0059390'",
    ].join(';'));
    const journal=await file('20261231120000_crm_source_recovery_1098');
    await db.exec(journal.slice(0,journal.indexOf('create function public.delete_empty_campaign_1098'))+'commit;');
    const recovery=await file('20261231121000_contacts_source_recovery_1098');
    const pilot=await file('20270101030000_contacts_pilot_queue_1091');
    for (const [source, rx] of [
      [pilot,/create or replace function crm_source_recovery\.contacts_covered\([\s\S]*?\$\$;/],
      [recovery,/create or replace function public\.contacts_history_erasure_unverified_1091\([\s\S]*?\$\$;/],
      [recovery,/create or replace function public\.contacts_history_lead_visible_1091\([\s\S]*?\$\$;/],
      [recovery,/create function public\.crm_legacy_history_available_1098\([\s\S]*?\$\$;/],
    ]) { const definition=source.match(rx)?.[0]; assert.ok(definition, rx.toString()); await db.exec(definition); }

    await passes(db,'01-precontrole');
    const install=(await bundle('02-installation-inactive')).replaceAll('\r\n','\n');
    assert.doesNotMatch(install,/^set okado\./im);
    if (native) {
      const installerRole=process.env.PGDATABASE+'_ddl';
      await db.exec("create role "+installerRole+" nosuperuser; "+
        "do $$ begin execute format('grant %I to %I',current_user,'"+installerRole+"'); end $$");
      const installer=await db.connect();
      try {
        await installer.query('set role '+installerRole);
        assert.equal((await installer.query('show is_superuser')).rows[0].is_superuser,'off');
        const legacy=install.replace(
          'set search_path=pg_catalog\nas $$\ndeclare\n  a record;',
          () => "set search_path=pg_catalog\nset okado.contacts_recovery_1098='' as $$\ndeclare\n  a record;");
        assert.notEqual(legacy,install);
        await assert.rejects(() => installer.query(legacy),{code:'42501'});
        await installer.query('rollback');
        const before=(await installer.query(await bundle('01-precontrole'))).rows[0];
        assert.equal(before.aucune_installation_partielle,true);
        await installer.query(install);
      } finally { await installer.query('rollback; reset role'); installer.release(); }
    } else await db.exec(install);
    await passes(db,'03-postcontrole');
    await assert.rejects(() => db.exec(install),/aucune_installation_partielle/);
    await db.exec('rollback');
    await db.exec(await bundle('04-retour'));
    await db.exec(install);

    await db.exec([
      "insert into public.merchants(id,workspace_id,location_status,company_name,time_zone) values ('new-shop','shared','active','Enseigne fictive','Europe/Paris'),('neighbor','shared','active','Voisin','Europe/Paris')",
      "insert into public.merchant_workspace_memberships values ('member-new','shared','owner-new','owner','active'),('member-other','shared','owner-other','owner','active')",
      "insert into public.merchant_membership_locations values ('member-new','new-shop'),('member-other','neighbor')",
      "insert into public.campaigns(id,merchant_id) values ('new-game','new-shop')",
    ].join(';'));
    const read=async({user='owner-new',site='new-shop',anchor=null,crm=true,source='all'}={}) => (await db.query(
      "select public.contacts_rollout_history_1182($1,'shared',$2,$3) as data",
      [user,site,{p_query:'',p_page:1,p_limit:20,p_crm_verified:crm,p_anchor:anchor,p_source:source,p_marketing:'all',p_sort:'recent'}]
    )).rows[0].data;
    const create=async(controller,user='owner-new',site='new-shop') => (await db.query(
      "select public.contacts_rollout_create_1182($1,'shared',$2,'10000000-0000-4000-8000-000000000001','person@example.test',$3,'Ada','Démo') as data",
      [user,site,controller]
    )).rows[0].data;
    const beforeAggregate=await read();
    const beforeListDefinition=(await db.query(
      "select pg_get_functiondef('crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)'::regprocedure) as definition"
    )).rows[0].definition;
    const standardMigration='20270102140000_contacts_home_standard_r10';
    const checksTrue=async suffix => {
      const {rows:[result]}=await db.query(await file(standardMigration+'_'+suffix,'checks'));
      assert.deepEqual(Object.entries(result).filter(([,value])=>value!==true),[],suffix);
    };
    await checksTrue('pre');
    const standardInstall=await file(standardMigration);
    if (native) {
      const restricted=await db.connect();
      try {
        await restricted.query(`begin;
          grant usage on schema crm_source_recovery to authenticated;
          grant select on public.leads, public.campaigns, public.archived_leads, crm_source_recovery.erasure to authenticated;
          set local role authenticated`);
        const {rows:[access]}=await restricted.query(`select
          has_table_privilege('crm_source_recovery.erasure','select') as can_select,
          row_security_active('crm_source_recovery.erasure') as rows_filtered`);
        assert.deepEqual(access,{can_select:true,rows_filtered:true});
        const {rows:[pre]}=await restricted.query(await file(standardMigration+'_pre','checks'));
        assert.equal(pre.lectures_sans_filtrage_rls,false);
        await assert.rejects(() => restricted.query(standardInstall
          .replace(/^begin;$/im,'').replace(/commit;\s*$/i,'')), /without RLS filtering/);
      } finally { await restricted.query('rollback'); restricted.release(); }
    }
    await db.exec(standardInstall);
    await checksTrue('post');
    await assert.rejects(db.exec(await file(standardMigration)),/Unexpected standard Contacts reader definition/);
    await db.exec('rollback');
    assert.deepEqual(await read(),beforeAggregate);
    const indicator=async({user='owner-new',site='new-shop',crm=true}={}) => (await db.query(
      "select public.contacts_home_standard_indicators_r10($1,'shared',$2,$3) as data",[user,site,crm]
    )).rows[0].data;
    const empty=await indicator();
    assert.equal(empty.total,0);
    assert.equal(empty.scope,'game');
    assert.equal(empty.days.length,30);
    assert.ok(empty.days.every(day=>day.count===null));
    const unavailable={state:'unavailable',scope:null,total:null,timeZone:null,days:[]};
    assert.equal(await indicator({site:'neighbor'}),null);
    const rights=(await db.query("select has_function_privilege('service_role','public.contacts_home_standard_indicators_r10(text,text,text,boolean)','execute') as server, not has_function_privilege('authenticated','public.contacts_home_standard_indicators_r10(text,text,text,boolean)','execute') and not has_function_privilege('anon','public.contacts_home_standard_indicators_r10(text,text,text,boolean)','execute') as private")).rows[0];
    assert.deepEqual(rights,{server:true,private:true});

    const before=(await db.query("select public.crm_legacy_history_available_1098('new-shop',false,null) as ok")).rows[0];
    assert.deepEqual(before,{ok:true});
    assert.equal((await read()).total,0);
    if (native) {
      const caller=await db.connect();
      try {
        await caller.query('begin; set local role service_role');
        const before=['invalid-json','original-workspace'];
        await caller.query("select set_config('okado.contacts_recovery_1098',$1,true),set_config('okado.contacts_workspace_1098',$2,true)",before);
        for (const site of ['new-shop','neighbor']) {
          const {rows:[{data}]}=await caller.query("select public.contacts_rollout_history_1182('owner-new','shared',$1,$2) as data",
            [site,{p_query:'',p_page:1,p_limit:20,p_crm_verified:true,p_source:'all',p_marketing:'all',p_sort:'recent'}]);
          if (site==='new-shop') assert.equal(data.total,0);
          else assert.equal(data,null);
          const {rows:[{data:stock}]}=await caller.query(
            "select public.contacts_home_standard_indicators_r10('owner-new','shared',$1,true) as data",[site]);
          if (site==='new-shop') assert.equal(stock.total,0);
          else assert.equal(stock,null);
          const {rows:[{settings}]}=await caller.query("select array[current_setting('okado.contacts_recovery_1098'),current_setting('okado.contacts_workspace_1098')] as settings");
          assert.deepEqual(settings,before);
        }
      } finally { await caller.query('rollback'); caller.release(); }
    }
    assert.equal(await read({site:'neighbor'}),null);
    assert.equal(await create('Faux responsable','owner-new','neighbor'),null);
    assert.equal((await create(null)).code,'controller_required');
    await db.exec([
      "insert into public.leads(id,campaign_id,email,created_at,status,contact_pending,pre_game_collected_at) values ('first','new-game','person@example.test','2026-03-03',null,true,'2026-03-01'),('erased','new-game','erased@example.test','2026-03-07',null,true,'2026-03-05')",
      "insert into crm_source_recovery.operation(id,revision,generation,previous_receipt,expected_count) select '10000000-0000-4000-8000-000000000020',1,generation,receipt,1 from crm_source_recovery.checkpoint",
      "insert into crm_source_recovery.erasure(source_token,operation_id,observed) select crm_source_recovery.source_key(id,pre_game_collected_at),'10000000-0000-4000-8000-000000000020',true from public.leads where id='erased'",
    ].join(';'));
    const initial=await read();
    assert.equal(initial.total,1);
    assert.equal((await indicator()).total,initial.total);
    assert.equal(initial.rows[0].participations,0);
    assert.match(initial.rows[0].firstSourceAt,/^2026-03-01/);
    assert.equal((await read({anchor:'legacy:erased'})).rows.length,0);
    await db.exec("insert into public.archived_leads(id,original_created_at) values ('first','2026-03-03')");
    assert.equal((await read()).total,0);
    await db.exec("delete from public.archived_leads where id='first'");
    const pending=create('Entreprise fictive');
    const [saved, repeat]=native ? await Promise.all([pending,create('Entreprise fictive')]) : [await pending];
    assert.equal(saved?.code,'saved');
    if (native) assert.deepEqual(repeat,saved);
    assert.deepEqual(await create('Other name'),saved);
    assert.deepEqual((await db.query("select legal_controller_label from public.customer_scopes where workspace_id='shared'")).rows,[{legal_controller_label:'Entreprise fictive'}]);
    assert.deepEqual(new Set((await read()).rows[0].sourceTypes),new Set(['manual','game']));
    assert.equal((await indicator()).scope,'standard');
    assert.equal((await indicator()).total,(await read()).total);
    assert.equal((await indicator({crm:false})).scope,'game');

    assert.equal((await read()).rows[0].firstName,'Ada Démo');
    assert.equal((await read()).rows[0].marketing,'unknown');
    await db.query("insert into public.crm_consent_events(id,workspace_id,scope_id,contact_id,contact_point_id,purpose,action,occurred_at,recorded_at) select gen_random_uuid(),workspace_id,scope_id,contact_id,id,'marketing_email','opposed',now(),now() from public.crm_contact_points where id=$1",[saved.point]);
    await db.exec("update public.leads set marketing_consent=false where id='first'");
    assert.equal((await read()).rows[0].marketing,'opposed');
    await db.query("insert into public.loyalty_identity_contacts_1058 values ('shared',(select scope_id from public.crm_contact_points where id=$1),$2,$3)", [saved.point,'10000000-0000-4000-8000-000000000022',saved.contact]);
    await db.query("insert into public.loyalty_identity_restrictions_1066(workspace_id,scope_id,identity_id) select workspace_id,scope_id,identity_id from public.loyalty_identity_contacts_1058 where contact_id=$1",[saved.contact]);
    assert.deepEqual((await read()).rows[0].sourceTypes,['game']);

    assert.deepEqual((await read({crm:false})).rows[0].sourceTypes,['game']);
    await db.exec("update public.campaigns set merchant_id='neighbor' where id='new-game'");
    assert.equal((await read({site:'neighbor',user:'owner-other'})).total,0);
    await db.exec("insert into public.leads(id,campaign_id,email,created_at,status,contact_pending) values ('new','new-game','new@example.test',now()+interval '1 second',null,true)");
    assert.equal((await read({site:'neighbor',user:'owner-other'})).total,1);
    assert.equal((await indicator({site:'neighbor',user:'owner-other'})).total,1);
    await db.exec(`
      insert into public.merchants(id,workspace_id,location_status,time_zone,created_at)
        values ('r10-site','shared','active','Europe/Paris',now()-interval '90 days');
      insert into public.merchant_workspace_memberships values ('member-r10','shared','owner-r10','owner','active');
      insert into public.merchant_membership_locations values ('member-r10','r10-site');
      insert into public.campaigns(id,merchant_id) values ('r10-game','r10-site');
    `);
    const oldEmpty=await indicator({site:'r10-site',user:'owner-r10'});
    assert.equal(oldEmpty.state,'complete');
    assert.equal(oldEmpty.total,0);
    assert.equal(oldEmpty.days.length,30);
    assert.ok(oldEmpty.days.every(day=>day.count===0));
    await db.exec(`
      with d as (select timezone('Europe/Paris',now())::date as today)
      insert into public.leads(id,campaign_id,email,created_at,contact_pending,pre_game_collected_at,contact_visit_id)
      select id,'r10-game',email,
        timezone('Europe/Paris',(today-offset_days)::timestamp+interval '12 hours'),false,
        case when original_offset is not null then timezone('Europe/Paris',(today-original_offset)::timestamp+interval '12 hours') end,
        visit from d cross join (values
          ('r10-old','old@example.test',45,null::integer,null::uuid),
          ('r10-repeat','old@EXAMPLE.test',1,null,null),
          ('r10-ambiguous','ambiguous@example.test',3,null,gen_random_uuid()),
          ('r10-new','new-r10@example.test',1,2,null)
        ) f(id,email,offset_days,original_offset,visit);
    `);

    await db.exec(`
      insert into public.leads(id,campaign_id,email,created_at,contact_pending,pre_game_collected_at)
        values ('r10-erased-final','r10-game','final@example.test',now()-interval '2 days',false,now()-interval '3 days'),
               ('r10-unobserved','r10-game','old@example.test',now()-interval '1 day',true,null),
               ('r10-archived','r10-game','archive@example.test',now()-interval '1 day',true,null);
      insert into crm_source_recovery.erasure(source_token,operation_id,observed)
        select crm_source_recovery.source_key(id,created_at),'10000000-0000-4000-8000-000000000020',
          id='r10-erased-final'
        from public.leads where id in ('r10-erased-final','r10-unobserved');
      insert into public.archived_leads(id,original_created_at)
        select id,created_at from public.leads where id='r10-archived';
    `);
    const chart=await indicator({site:'r10-site',user:'owner-r10'});
    assert.equal(chart.state,'partial');
    assert.equal(chart.scope,'game');
    assert.equal(chart.total,3);
    assert.equal(chart.days.length,30);
    assert.ok(chart.days.slice(0,-2).every(day=>day.count===null));
    assert.deepEqual(chart.days.slice(-2).map(day=>day.count),[1,0]);
    assert.equal(chart.total,(await read({site:'r10-site',user:'owner-r10'})).total);
    await db.exec("update public.merchants set time_zone='America/Toronto' where id='r10-site'");
    const local=await indicator({site:'r10-site',user:'owner-r10'});
    const {rows:[date]}=await db.query("select (timezone('America/Toronto',now())::date-1)::text yesterday");
    assert.equal(local.timeZone,'America/Toronto');
    assert.equal(local.days.at(-1).date,date.yesterday);
    await db.exec("insert into public.customer_scope_locations(workspace_id,scope_id,location_id,valid_from) select workspace_id,scope_id,'r10-site',now()-interval '2 days' from public.customer_scope_locations where location_id='new-shop'");
    const ambiguous=await indicator({site:'r10-site',user:'owner-r10'});
    assert.equal(ambiguous.scope,'game');
    assert.equal(ambiguous.total,3);
    assert.equal((await read({site:'r10-site',user:'owner-r10'})).crmIncomplete,true);
    await db.exec("update public.merchant_workspace_memberships set status='revoked' where id='member-new'");
    assert.equal(await read(),null);
    assert.equal(await create('Entreprise fictive'),null);
    await db.exec('update crm_source_recovery.checkpoint set armed=true');
    assert.equal(await read({site:'neighbor',user:'owner-other'}),null);
    assert.deepEqual(await indicator({site:'neighbor',user:'owner-other'}),unavailable);
    assert.equal(await indicator({site:'neighbor'}),null);
    await db.exec(await file(standardMigration,'rollback'));
    await checksTrue('pre');
    assert.equal((await db.query("select to_regprocedure('public.contacts_home_standard_indicators_r10(text,text,text,boolean)') as fn")).rows[0].fn,null);
    assert.equal((await db.query(
      "select pg_get_functiondef('crm_source_recovery.contacts_standard_history_1182(text,text,text,text,integer,integer,boolean,text,text,text,text)'::regprocedure) as definition"
    )).rows[0].definition.replaceAll('\r',''),beforeListDefinition.replaceAll('\r',''));
  } finally { if (native) await db.end(); else await db.close(); }
});
