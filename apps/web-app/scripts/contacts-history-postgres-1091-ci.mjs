import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import {verifySyntheticSourceContract1091} from './contacts-source-contract-fixture-1091.mjs';

// This runner deliberately refuses anything except its dedicated ephemeral CI
// database. It never accepts a supplied production connection string.
if (process.env.GITHUB_ACTIONS !== 'true' || process.env.OKADO_CONTACTS_CI !== 'true' ||
    process.env.PGHOST !== '127.0.0.1' || process.env.PGDATABASE !== 'okado_contacts_1091_ci') {
  throw new Error('Dedicated synthetic GitHub Actions database required');
}
const pool = new pg.Pool({host:'127.0.0.1',port:Number(process.env.PGPORT),user:process.env.PGUSER,
  password:process.env.PGPASSWORD,database:process.env.PGDATABASE,max:3});
const file = path => readFile(new URL(`../../../${path}`,import.meta.url),'utf8');
const query = (text, values) => pool.query(text,values);
const list = `select public.contacts_history_list_1091($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) result`;
const params = ['user-a','wa','site-a','',1,25,true,null,'all','all','recent'];
try {
  // The runner connects through loopback, while the PostgreSQL service sees
  // its own Docker-network address. The latter is not the connection target.
  const identity = await query("select current_database() name");
  assert.equal(identity.rows[0].name,'okado_contacts_1091_ci');
  assert.equal((await query("select count(*)::int n from pg_tables where schemaname='public'")).rows[0].n,0);
  await query(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
  const metrics = await file('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
  const view = metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];
  const consent = await file('supabase/migrations/20261220180000_crm_consent_1033.sql');
  const consentView = consent.match(/create view public\.crm_consent_preferences[\s\S]*?grant select on public\.crm_consent_preferences to service_role;/i)?.[0];
  assert.ok(view && consentView);
  await query(view); await query(consentView);
  const migration = await file('supabase/migrations/20261229190000_contacts_history_read_1091.sql');
  await query(migration);
  let planSql=migration.match(/as \$\$\s*(with permitted[\s\S]*?)\$\$;/i)?.[1];
  assert.ok(planSql);
  ['p_user','p_workspace','p_location','p_query','p_page','p_limit','p_crm_verified','p_anchor','p_source','p_marketing','p_sort'].forEach((name,index)=>{
    planSql=planSql.replace(new RegExp(`\\b${name}\\b`,'g'),()=>`$${index+1}`);
  });
  const service=await pool.connect();
  const second=await pool.connect();
  try {
    await service.query('set role service_role');
    assert.equal((await service.query(list,params)).rows[0].result.authorized,true);
    const outsider=[...params]; outsider[2]='site-b';
    assert.equal((await service.query(list,outsider)).rows[0].result.authorized,false);
    await service.query('reset role'); await service.query('set role anon');
    await assert.rejects(() => service.query(list,params),{code:'42501'});
    await service.query('reset role');

    // Independent sessions: an authorized read holds its membership lock
    // until transaction end, so a concurrent revocation cannot pass it.
    await service.query('begin');
    await service.query(list,params);
    await second.query('begin'); await second.query("set local lock_timeout='300ms'");
    await assert.rejects(() => second.query("update merchant_workspace_memberships set status='suspended' where id='ma'"),{code:'55P03'});
    await second.query('rollback'); await service.query('rollback');
    await second.query("update merchant_workspace_memberships set status='suspended' where id='ma'");
    assert.equal((await service.query(list,params)).rows[0].result.authorized,false);
    await second.query("update merchant_workspace_memberships set status='active' where id='ma'");
  } finally { service.release(); second.release(); }
  const mailFixture=await pool.connect();
  try {
    await mailFixture.query('begin');
    await mailFixture.query("insert into reward_email_deliveries values ('mail-sent','game-a','a2','2026-03-01'),('mail-not-sent','game-a','a1',null),('mail-other','game-b','b1','2026-03-01')");
    const detail=[...params];detail[7]='legacy:a1';
    const sent=(await mailFixture.query(list,detail)).rows[0].result;
    assert.equal(sent.history.filter(event=>event.kind==='email').length,1);
    assert.equal(sent.history.find(event=>event.kind==='email').status,'sent');
    assert.ok(!JSON.stringify(sent.history).includes('mail-not-sent'));assert.ok(!JSON.stringify(sent.history).includes('mail-other'));
    await mailFixture.query("insert into archived_leads values ('a2')");
    assert.ok((await mailFixture.query(list,detail)).rows[0].result.history.every(event=>event.kind!=='email'));
    await mailFixture.query('rollback');
  } finally {mailFixture.release();}
  // Real PostgreSQL with the #1106 SQL fixture, on synthetic data only.
  // Its ready result is not operational evidence or a production reader.
  await verifySyntheticSourceContract1091(query);
  const beforeLoyalty=(await query(list,params)).rows[0].result;
  await query(`insert into customer_scopes values ('00000000-0000-4000-8000-000000000091','wa','active');
    insert into customer_scope_locations values ('00000000-0000-4000-8000-000000000091','wa','site-a','2020-01-01',null);
    insert into crm_contacts values ('00000000-0000-4000-8000-000000000092','wa','00000000-0000-4000-8000-000000000091','loyalty','2026-05-01');
    insert into crm_contact_points values ('00000000-0000-4000-8000-000000000093','wa','00000000-0000-4000-8000-000000000091','00000000-0000-4000-8000-000000000092','email','person@example.test');`);
  const afterLoyalty=(await query(list,params)).rows[0].result;
  assert.equal(afterLoyalty.loyaltyIncomplete,true);
  assert.equal(afterLoyalty.total,beforeLoyalty.total);assert.equal(afterLoyalty.sources,beforeLoyalty.sources);
  assert.ok(afterLoyalty.rows.every(row=>!row.sourceTypes.includes('loyalty')));
  await query("delete from crm_contact_points where id='00000000-0000-4000-8000-000000000093'; delete from crm_contacts where id='00000000-0000-4000-8000-000000000092'; delete from customer_scope_locations where scope_id='00000000-0000-4000-8000-000000000091'; delete from customer_scopes where id='00000000-0000-4000-8000-000000000091'");
  // Candidate capture stays disabled by default. This is a disposable CI
  // database; no worker, erasure proof, or production access is exercised.
  const queuePre=await file('scripts/precheck-contacts-projection-queue-1091.sql');
  const queuePost=await file('scripts/check-contacts-projection-queue-1091.sql');
  assert.ok(Object.values((await query(queuePre)).rows[0]).every(Boolean));
  await query(await file('supabase/migrations/20261229210000_contacts_projection_queue_1091.sql'));
  assert.ok(Object.values((await query(queuePost)).rows[0]).every(Boolean));
  await query("insert into leads(id,campaign_id,first_name,email,created_at,status) values ('queue-1091','game-a','Fictif','queue@example.test',now(),'lost')");
  assert.equal((await query('select count(*)::int n from contacts_projection_pending_1091')).rows[0].n,0);
  await query('update contacts_projection_capture_1091 set enabled=true');
  const queueFirst=await pool.connect(),queueSecond=await pool.connect();
  try {
    await queueFirst.query('begin');
    await queueFirst.query("update leads set first_name='Modification fictive' where id='queue-1091'");
    await queueSecond.query('begin'); await queueSecond.query("set local lock_timeout='300ms'");
    await assert.rejects(()=>queueSecond.query("update leads set first_name='Concurrent' where id='queue-1091'"),{code:'55P03'});
    await queueSecond.query('rollback'); await queueFirst.query('rollback');
    await queueSecond.query("update leads set first_name='Validé' where id='queue-1091'");
    const queued=(await queueSecond.query("select revision::int r from contacts_projection_pending_1091 where lead_id='queue-1091' and campaign_id='game-a'")).rows[0];
    assert.ok(queued.r>0);
    assert.equal((await queueSecond.query("delete from contacts_projection_pending_1091 where lead_id='queue-1091' and revision=$1 returning lead_id",[queued.r])).rowCount,1);
    await queueSecond.query("update leads set first_name='Nouvelle révision' where id='queue-1091'");
    const recreated=(await queueSecond.query("select revision::int r from contacts_projection_pending_1091 where lead_id='queue-1091' and campaign_id='game-a'")).rows[0];
    assert.ok(recreated.r>queued.r);
    assert.equal((await queueSecond.query("delete from contacts_projection_pending_1091 where lead_id='queue-1091' and revision=$1 returning lead_id",[queued.r])).rowCount,0);
  } finally {queueFirst.release();queueSecond.release();}
  await query("delete from leads where id='queue-1091'");
  await query('update contacts_projection_capture_1091 set enabled=false');
  await query('delete from contacts_projection_pending_1091');
  await query(await file('supabase/rollback/20261229210000_contacts_projection_queue_1091.sql'));
  assert.ok(Object.values((await query(queuePre)).rows[0]).every(Boolean));
  const projectionClient=await pool.connect();
  try {
    const pre=await file('scripts/precheck-contacts-projection-storage-1091.sql');
    const post=await file('scripts/check-contacts-projection-storage-1091.sql');
    assert.ok(Object.values((await projectionClient.query(pre)).rows[0]).every(Boolean));
    await projectionClient.query(await file('supabase/migrations/20261229220000_contacts_projection_storage_1091.sql'));
    assert.ok(Object.values((await projectionClient.query(post)).rows[0]).every(Boolean));
    await projectionClient.query("insert into contacts_projection_groups_1091 values ('wa','site-a','group-fictif',null,'Camille','2026-01-01','2026-01-02',1,1,0)");
    await projectionClient.query('set role service_role');
    await assert.rejects(()=>projectionClient.query('select * from contacts_projection_groups_1091'),{code:'42501'});
    await projectionClient.query('reset role');
    const rollback=await file('supabase/rollback/20261229220000_contacts_projection_storage_1091.sql');
    await assert.rejects(()=>projectionClient.query(rollback),/Reconcile and preserve projection data/);
    await projectionClient.query('rollback');
    await projectionClient.query('delete from contacts_projection_groups_1091');
    await projectionClient.query(rollback);
    assert.ok(Object.values((await projectionClient.query(pre)).rows[0]).every(Boolean));
  } finally {projectionClient.release();}
  // Candidate production-table ingestion, only on the dedicated synthetic CI
  // database. The guard override models a proof and is never shipped as one.
  await query(await file('supabase/migrations/20261229210000_contacts_projection_queue_1091.sql'));
  await query(await file('supabase/migrations/20261229220000_contacts_projection_storage_1091.sql'));
  await query(await file('supabase/migrations/20261229230000_contacts_projection_lead_ingest_1091.sql'));
  const guard=migration.match(/create function public\.contacts_history_erasure_unverified_1091\(\)[\s\S]*?\$\$;/i)?.[0];
  assert.ok(guard);
  try {
    await query('create or replace function public.contacts_history_erasure_unverified_1091() returns boolean language sql stable as $$ select true $$');
    assert.equal((await query('select public.contacts_projection_ingest_lead_1091() result')).rows[0].result,'blocked');
    assert.equal((await query("select public.contacts_projection_seed_leads_1091('site-a',null,2) result")).rows[0].result.status,'blocked');
    await query('create or replace function public.contacts_history_erasure_unverified_1091() returns boolean language sql stable as $$ select false $$');
    const seed=async(cursor)=>(await query("select public.contacts_projection_seed_leads_1091('site-a',$1,2) result",[cursor])).rows[0].result;
    assert.deepEqual(await seed(null),{status:'seeded',count:2,cursor:'a2'});
    assert.deepEqual(await seed(null),{status:'seeded',count:2,cursor:'a2'});
    const first=await pool.connect(),second=await pool.connect();
    try {
      await first.query('begin');
      assert.equal((await first.query('select public.contacts_projection_ingest_lead_1091() result')).rows[0].result,'processed');
      await second.query('begin');await second.query("set local lock_timeout='300ms'");
      await assert.rejects(()=>second.query('select public.contacts_projection_ingest_lead_1091()'),{code:'55P03'});
      await second.query('rollback');
      await first.query('commit');
      assert.equal((await second.query('select public.contacts_projection_ingest_lead_1091() result')).rows[0].result,'processed');
    } finally {first.release();second.release();}
    assert.equal((await query("select count(*)::int n from contacts_projection_sources_1091 where workspace_id='wa' and location_id='site-a'")).rows[0].n,2);
    assert.deepEqual((await query("select source_count::int sources,participation_count::int plays,prize_count::int prizes from contacts_projection_groups_1091 where workspace_id='wa' and location_id='site-a'")).rows,[{sources:2,plays:2,prizes:1}]);
    await query('update contacts_projection_capture_1091 set enabled=true');
    assert.ok(Object.values((await query(await file('scripts/precheck-contacts-projection-event-capture-1091.sql'))).rows[0]).every(Boolean));
    await query(await file('supabase/migrations/20261229270000_contacts_projection_event_capture_1091.sql'));
    assert.ok(Object.values((await query(await file('scripts/check-contacts-projection-event-capture-1091.sql'))).rows[0]).every(Boolean));
    const eventClient=await pool.connect();
    try {
      await eventClient.query('begin');
      await eventClient.query("insert into campaign_events values ('synthetic-play','game-a',null,'game_played','{\"sessionId\":\"session-2\"}','2026-03-01')");
      assert.deepEqual((await eventClient.query('select lead_id,campaign_id,priority from contacts_projection_pending_1091')).rows,[{lead_id:'a2',campaign_id:'game-a',priority:0}]);
      assert.equal((await eventClient.query('select public.contacts_projection_ingest_lead_1091() result')).rows[0].result,'processed');
      await eventClient.query("insert into archived_leads values ('a2')");
      assert.equal((await eventClient.query('select public.contacts_projection_ingest_lead_1091() result')).rows[0].result,'processed');
      assert.equal((await eventClient.query("select count(*)::int n from contacts_projection_sources_1091 where source_id='a2'")).rows[0].n,0);
      await eventClient.query('rollback');
      const measurements={disabled:[],enabled:[]};
      for (const [label,enabled] of [['disabled',false],['enabled',true]]) for(let i=0;i<3;i++) {
        await eventClient.query('begin');await eventClient.query('update contacts_projection_capture_1091 set enabled=$1',[enabled]);
        const start=performance.now();
        await eventClient.query(`insert into campaign_events(id,campaign_id,lead_id,event_type,metadata,created_at)
          select 'synthetic-overhead-'||n,'game-a',null,'game_played',jsonb_build_object('sessionId','unlinked-'||n),now() from generate_series(1,100) n`);
        measurements[label].push(Math.round((performance.now()-start)*10)/10);await eventClient.query('rollback');
      }
      console.log(JSON.stringify({operation:'synthetic_event_capture_100',milliseconds:measurements,
        note:'isolated inserts only; not end-to-end game latency or a freshness measurement'}));
    } finally {eventClient.release();}
    await query(await file('supabase/migrations/20261229240000_contacts_projection_reader_1091.sql'));
    await query(await file('supabase/migrations/20261229260000_contacts_projection_wake_1091.sql'));
    assert.ok(Object.values((await query(await file('scripts/precheck-contacts-projection-reconcile-1091.sql'))).rows[0]).every(Boolean));
    await query(await file('supabase/migrations/20261229280000_contacts_projection_reconcile_1091.sql'));
    assert.ok(Object.values((await query(await file('scripts/check-contacts-projection-reconcile-1091.sql'))).rows[0]).every(Boolean));
    const projectionList=async(user,workspace,site,q='')=>(await query('select public.contacts_projection_list_1091($1,$2,$3,$4,1,25) result',[user,workspace,site,q])).rows[0].result;
    assert.equal((await projectionList('user-a','wa','site-a')).ready,false);
    await query('create or replace function public.contacts_projection_readiness_1091(p_workspace text,p_location text) returns boolean language sql stable as $$ select true $$');
    assert.equal((await projectionList('user-a','wa','site-a')).ready,false);
    await query("insert into contacts_projection_bootstrap_1091(workspace_id,location_id,scan_complete) values ('wa','site-a',true)");
    const projected=await projectionList('user-a','wa','site-a','Jean-Pierre');
    assert.equal(projected.ready,true);assert.equal(projected.total,1);assert.equal(projected.rows[0].firstName,'Jean');
    assert.equal(projected.crmIncomplete,true);assert.equal(projected.loyaltyIncomplete,true);
    assert.equal((await projectionList('user-b','wb','site-a')).authorized,false);
    await query("update contacts_projection_capture_1091 set enabled=false; update leads set first_name='Modification non capturée' where id='a1'; update contacts_projection_capture_1091 set enabled=true");
    assert.equal((await projectionList('user-a','wa','site-a')).ready,false);
    await query("update contacts_projection_capture_1091 set enabled=false; update leads set first_name='Jean-Pierre' where id='a1'; update contacts_projection_capture_1091 set enabled=true");
    await query("update contacts_projection_bootstrap_1091 set scan_complete=true where location_id='site-a'");
    assert.equal((await projectionList('user-a','wa','site-a')).ready,true);
    await query("insert into contacts_projection_bootstrap_1091(workspace_id,location_id,scan_complete) values ('wb','site-b',true)");
    await query("update campaigns set merchant_id='site-b' where id='game-a'");
    assert.equal((await projectionList('user-a','wa','site-a')).ready,false);
    assert.deepEqual((await query('select scan_complete from contacts_projection_bootstrap_1091 order by location_id')).rows.map(row=>row.scan_complete),[false,false]);
    await query("update campaigns set merchant_id='site-a' where id='game-a'");
    await query("delete from contacts_projection_bootstrap_1091 where location_id='site-b'; update contacts_projection_bootstrap_1091 set scan_complete=true where location_id='site-a'");
    await query("insert into archived_leads values ('a1')");
    assert.equal((await projectionList('user-a','wa','site-a')).ready,false);
    assert.equal((await projectionList('user-a','wa','site-a')).total,0);
    await query("delete from archived_leads where id='a1'");
    await query("update merchant_workspace_memberships set status='suspended' where id='ma'");
    assert.equal((await projectionList('user-a','wa','site-a')).authorized,false);
    await query("update merchant_workspace_memberships set status='active' where id='ma'");
    await query('delete from contacts_projection_bootstrap_1091');
    const wakeFirst=await pool.connect(),wakeSecond=await pool.connect();
    try {
      await wakeFirst.query('begin');
      assert.equal((await wakeFirst.query("select public.contacts_projection_tick_1091('site-a',2,1) result")).rows[0].result.status,'progress');
      assert.equal((await wakeSecond.query('select public.contacts_projection_recover_1091(2,1) result')).rows[0].result.status,'idle');
      await wakeSecond.query('begin');await wakeSecond.query("set local lock_timeout='300ms'");
      await assert.rejects(()=>wakeSecond.query("select public.contacts_projection_tick_1091('site-a',2,1)"),{code:'55P03'});
      await wakeSecond.query('rollback');await wakeFirst.query('rollback');
      assert.equal((await wakeSecond.query("select public.contacts_projection_tick_1091('site-a',2,1) result")).rows[0].result.processed,1);
    } finally {wakeFirst.release();wakeSecond.release();}
    const gap=await pool.connect();
    try {
      await gap.query('begin');
      await gap.query("update contacts_projection_capture_1091 set enabled=false; update leads set first_name='Changement pendant interruption' where id='a1'; delete from leads where id='a2'; update contacts_projection_capture_1091 set enabled=true");
      const resumed=(await gap.query("select public.contacts_projection_tick_1091('site-a',100,50) result")).rows[0].result;
      assert.equal(resumed.status,'progress');
      assert.equal((await gap.query("select first_name from contacts_projection_sources_1091 where source_id='a1'")).rows[0].first_name,'Changement pendant interruption');
      assert.equal((await gap.query("select count(*)::int n from contacts_projection_sources_1091 where source_id='a2'")).rows[0].n,0);
      await gap.query('rollback');
    } finally {gap.release();}
    // B1 on PostgreSQL server with an isolated #1106 witness fixture.
    const manualClient=await pool.connect(),revoker=await pool.connect();
    try {
      await manualClient.query('begin');
      const manualSql=(await file('supabase/migrations/20261229290000_contacts_projection_crm_queue_1091.sql')).replace(/^begin;\s*/i,'').replace(/commit;\s*$/i,'');
      await manualClient.query(manualSql);
      await manualClient.query((await file('supabase/migrations/20261230010000_contacts_projection_b1_list_1091.sql')).replace(/^begin;\s*/i,'').replace(/commit;\s*$/i,''));
      await manualClient.query(`alter table crm_contacts alter column id set default gen_random_uuid(), alter column created_at set default now();
        alter table crm_contact_points alter column id set default gen_random_uuid(),
          add constraint crm_contact_points_kind_check check (kind='email');`);
      const b2Name='20261230110000_contacts_manual_editor_b2.sql';
      const insideTransaction=text=>text.replace(/^begin;\s*/i,'').replace(/commit;\s*$/i,'');
      const preEditor=await file('scripts/precheck-contacts-manual-editor-b2.sql');
      const postEditor=await file('scripts/check-contacts-manual-editor-b2.sql');
      const editorSql=insideTransaction(await file(`supabase/migrations/${b2Name}`));
      const rollbackEditor=insideTransaction(await file(`supabase/rollback/${b2Name}`));
      assert.ok(Object.values((await manualClient.query(preEditor)).rows[0]).every(Boolean));
      await manualClient.query(editorSql);
      assert.ok(Object.values((await manualClient.query(postEditor)).rows[0]).every(Boolean));
      await manualClient.query(rollbackEditor);
      assert.ok(Object.values((await manualClient.query(preEditor)).rows[0]).every(Boolean));
      await manualClient.query(editorSql);
      const tick=()=>manualClient.query("select public.contacts_projection_tick_1091('site-a',100,50)");
      const read=async(q='',source='all',marketing='all',user='user-a')=>(await manualClient.query(
        "select public.contacts_projection_b1_list_1091($1,'wa','site-a',$2,1,25,$3,$4,'recent') r",[user,q,source,marketing])).rows[0].r;

      const sc='00000000-0000-4000-8000-000000000121',contact='00000000-0000-4000-8000-000000000122',point='00000000-0000-4000-8000-000000000123';
      await manualClient.query("insert into customer_scopes values ($1,'wa','active')",[sc]);
      await manualClient.query("insert into customer_scope_locations values ($1,'wa','site-a','2020-01-01',null)",[sc]);
      await manualClient.query("insert into crm_contacts values ($1,'wa',$2,'manual',now())",[contact,sc]);
      await manualClient.query("insert into crm_contact_points values ($1,'wa',$2,$3,'email','person@example.test')",[point,sc,contact]);
      assert.equal((await read()).ready,false);
      await tick();
      const mixed=await read('Jean-Pierre','manual');
      assert.equal(mixed.ready,true);assert.equal(mixed.total,1);assert.equal(mixed.sources,3);assert.equal(mixed.participations,2);
      assert.deepEqual(mixed.rows[0].sourceTypes,['game','manual']);
      assert.equal((await read('','all','all','user-b')).total,0);
      await revoker.query('begin');await revoker.query("set local lock_timeout='300ms'");
      await assert.rejects(()=>revoker.query("update merchant_workspace_memberships set status='suspended' where id='ma'"),{code:'55P03'});
      await revoker.query('rollback');
      await manualClient.query("insert into crm_consent_events(id,workspace_id,scope_id,contact_id,contact_point_id,purpose,action,occurred_at) values(gen_random_uuid(),'wa',$1,$2,$3,'marketing_email','opposed',now())",[sc,contact,point]);
      assert.equal((await read('person@example.test','all','opposed')).rows[0].marketing,'opposed');
      await manualClient.query("update crm_contact_points set value='changed@example.test' where id=$1",[point]);
      assert.equal((await read()).total,0);
      await tick();
      assert.deepEqual((await read('changed@example.test')).rows[0].sourceTypes,['manual']);
      assert.deepEqual((await read('Jean-Pierre')).rows[0].sourceTypes,['game']);
      assert.equal((await read('Jean-Pierre','all','opposed')).total,0);
      await manualClient.query(await file('apps/web-app/scripts/crm-source-recovery-fixture.sql'));
      await manualClient.query(`insert into crm_source_recovery_fixture.checkpoint values(true,'00000000-0000-4000-8000-000000000011',1,'00000000-0000-4000-8000-000000000012');
        insert into crm_source_recovery_fixture.coverage values('wa','leads');
        insert into crm_source_recovery_fixture.historical_row
          select l.id,'wa','leads',case when l.id='a1' then repeat('a',64) else repeat('b',64) end,l.email
          from public.leads l where l.campaign_id='game-a' and l.email is not null;
        create or replace function public.contacts_history_erasure_unverified_1091() returns boolean language sql stable as $proof$
          select crm_source_recovery_fixture.segment_state('wa','leads','00000000-0000-4000-8000-000000000011',1,'00000000-0000-4000-8000-000000000012','2099-01-01')<>'ready'
        $proof$;
        create or replace function public.contacts_history_lead_visible_1091(p_workspace text,p_lead text) returns boolean language sql stable as $proof$
          select crm_source_recovery_fixture.source_erased(h.source_token) is false from crm_source_recovery_fixture.historical_row h
          where h.workspace_id=p_workspace and h.id=p_lead and h.segment='leads'
        $proof$;
        insert into crm_source_recovery_fixture.erasure values(repeat('a',64),1);
        create table public.crm_history_links_1038(contact_id uuid);
        create table public.loyalty_identity_contacts_1058(workspace_id text,scope_id uuid,identity_id uuid,contact_id uuid);
        create table public.loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid)`);
      assert.equal((await read('Jean-Pierre')).ready,false);
      await tick();
      assert.equal((await read('Jean-Pierre')).ready,true);assert.equal((await read('Jean-Pierre')).total,0);
      assert.equal((await read('person@example.test')).sources,1);
      await manualClient.query("insert into loyalty_identity_contacts_1058 values('wa',$1,$2,$2)",[sc,contact]);
      await manualClient.query("insert into loyalty_identity_restrictions_1066 values('wa',$1,$2)",[sc,contact]);
      assert.equal((await read()).ready,false);
      await tick();assert.equal((await read('changed@example.test')).total,0);
      await manualClient.query('delete from public.loyalty_identity_restrictions_1066');
      await tick();assert.equal((await read('changed@example.test')).total,1);
      await manualClient.query('insert into public.crm_history_links_1038 values($1)',[contact]);
      assert.equal((await read()).ready,false);
      await tick();assert.equal((await read('changed@example.test')).total,0);
      await manualClient.query("update contacts_projection_capture_1091 set enabled=false; delete from public.crm_history_links_1038");
      await manualClient.query("update crm_contact_points set value='resumed@example.test' where id=$1",[point]);
      await manualClient.query('update contacts_projection_capture_1091 set enabled=true');
      assert.equal((await read()).ready,false);
      await tick();assert.equal((await read('resumed@example.test')).total,1);
      assert.equal((await read('Jean-Pierre')).total,0,'seed replay cannot revive a covered erased source');
      await manualClient.query('delete from crm_contact_points where id=$1',[point]);
      await manualClient.query('delete from crm_contacts where id=$1',[contact]);
      await tick();assert.equal((await read('resumed@example.test')).total,0);
      const save=async args=>(await manualClient.query(
        'select public.contacts_manual_save_b2($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) result',args)).rows[0].result;
      const create=['user-a','wa','site-a',sc,randomUUID(),null,null,null,'person@example.test','Agnès','Clément',false];
      const b2Start=performance.now(),saved=await save(create);
      assert.equal(saved.code,'saved');
      assert.deepEqual(await save(create),saved);
      assert.equal((await save(['user-b',...create.slice(1)])).code,'unavailable');
      assert.equal((await read('Agnès')).ready,false);
      await tick();
      const named=await read('Agnès');
      assert.equal(named.ready,true);
      assert.deepEqual(named.rows[0].sourceTypes,['game','manual']);
      assert.equal(named.rows[0].firstName,'Agnès Clément');
      assert.equal(named.participations,1,'covered erasure stays excluded with named manual CRM');
      const b2Detail=[...params];b2Detail[7]=`crm:${saved.contact}:${saved.point}`;
      const editorDetail=(await manualClient.query(list,b2Detail)).rows[0].result;
      assert.equal(editorDetail.rows[0].firstName,named.rows[0].firstName);
      assert.ok(editorDetail.rows[0].crmCreatedAt);
      const exported=(await manualClient.query(
        "select public.contacts_projection_b1_list_1091('user-a','wa','site-a','Agnès',1,1001,'all','all','recent') result")).rows[0].result;
      assert.equal(exported.rows[0].id,named.rows[0].id);
      process.stdout.write(`B2 CRM synthetic PostgreSQL save, worker and reads: ${Math.round(performance.now()-b2Start)} ms\n`);
      await manualClient.query("insert into crm_consent_events(id,workspace_id,scope_id,contact_id,contact_point_id,purpose,action,occurred_at) values(gen_random_uuid(),'wa',$1,$2,$3,'marketing_email','withdrawn',now())",[sc,saved.contact,saved.point]);
      const change=[...create.slice(0,4),randomUUID(),saved.contact,saved.point,1,'nouvelle@example.test','Agnès','Clément',false];
      assert.equal((await save(change)).code,'split');
      change[11]=true;
      const moved=await save(change);
      assert.equal(moved.code,'saved');assert.notEqual(moved.point,saved.point);
      assert.equal((await save([...change.slice(0,4),randomUUID(),...change.slice(5)])).code,'conflict');
      await tick();
      assert.equal((await read('nouvelle@example.test')).rows[0].marketing,'unknown');
      assert.equal((await read('person@example.test')).rows[0].sources,1);
      assert.equal((await manualClient.query("select kind from crm_contact_points where id=$1",[saved.point])).rows[0].kind,'retired_email');
      assert.equal((await manualClient.query("select count(*)::int n from crm_consent_events where contact_point_id=$1",[saved.point])).rows[0].n,1);
      await manualClient.query('savepoint b2_protected_rollback');
      await assert.rejects(()=>manualClient.query(rollbackEditor),/Contacts editor contains data/);
      await manualClient.query('rollback to savepoint b2_protected_rollback');
      await manualClient.query(await file('apps/web-app/src/lib/fixtures/contacts-loyalty-b2-synthetic.sql'));
      const loyaltyB2='20261230111000_contacts_loyalty_reader_b2.sql';
      const cardSql=insideTransaction(await file(`supabase/migrations/${loyaltyB2}`));
      const cardRollback=insideTransaction(await file(`supabase/rollback/${loyaltyB2}`));
      await manualClient.query(cardSql);
      await manualClient.query(cardRollback);
      await manualClient.query(cardSql);
      const cardContact=randomUUID(),identity=randomUUID(),program=randomUUID(),cycle=randomUUID();
      await manualClient.query("insert into crm_contacts(id,workspace_id,scope_id,source) values($1,'wa',$2,null)",[cardContact,sc]);
      await manualClient.query("insert into loyalty_identities(id,workspace_id,scope_id,email) values ($1,'wa',$2,'person@example.test')",[identity,sc]);
      await manualClient.query("insert into loyalty_identity_contacts_1058 values ('wa',$1,$2,$3)",[sc,identity,cardContact]);
      await manualClient.query("insert into loyalty_programs_1051 values ($1,'wa',$2,true,12,'{\"reward\":\"Nouvelle offre\"}')",[program,sc]);
      await manualClient.query("insert into loyalty_program_sites_1051 values ('wa',$1,$2,'site-a',true,true)",[sc,program]);
      await manualClient.query("insert into loyalty_cycles_1051 values ($1,'wa',$2,$3,$4,10,'{\"reward\":\"Offre du cycle\"}',now(),null)",[cycle,sc,program,cardContact]);
      await manualClient.query("insert into loyalty_stamps_1051(workspace_id,scope_id,program_id,contact_id,cycle_id) values ('wa',$1,$2,$3,$4)",[sc,program,cardContact,cycle]);
      await tick();
      const readB2=async(source,user='user-a')=>(await manualClient.query(
        "select public.contacts_projection_b2_list_1091($1,'wa','site-a','person@example.test',1,25,$2,'all','recent',$3) r",
        [user,source,sc])).rows[0].r;
      const sameAddress=await readB2('all');
      assert.equal(sameAddress.ready,true);
      assert.equal(sameAddress.total,2,'shared address does not attribute a card to a game participant');
      assert.equal(sameAddress.uniqueAddresses,1);
      const cardResult=await readB2('loyalty');
      assert.deepEqual(cardResult.rows[0].sourceTypes,['loyalty']);
      assert.deepEqual(cardResult.rows[0].loyaltyPrograms[0][0],{active:true,threshold:10,stamps:1,reward:'Offre du cycle',availableRewards:0});
      assert.equal((await readB2('loyalty','user-b')).total,0);
      const cardDetail=async(user='user-a')=>(await manualClient.query(
        "select public.contacts_loyalty_card_b2($1,'wa','site-a',$2,$3,1,25) r",[user,sc,cardContact])).rows[0].r;
      assert.equal((await cardDetail()).historyTotal,2);
      assert.equal(await cardDetail('user-b'),null);
      const groupMigration='20270102120000_contacts_loyalty_presentation_groups.sql';
      const installGroups=insideTransaction(await file(`supabase/migrations/${groupMigration}`));
      const restoreGroups=insideTransaction(await file(`supabase/rollback/${groupMigration}`));
      await manualClient.query(installGroups);
      const visualGroup=await readB2('all');
      assert.equal(visualGroup.total,1);
      assert.equal(visualGroup.uniqueAddresses,1);
      assert.deepEqual(visualGroup.rows[0].sourceTypes,['game','loyalty']);
      assert.equal(visualGroup.rows[0].id,'legacy:a2');
      assert.equal((await readB2('loyalty')).rows[0].id,visualGroup.rows[0].id);
      const history=(await manualClient.query(
        "select public.contacts_history_detail_b2('user-a','wa','site-a',1,25,true,$1,'loyalty',$2) r",
        [visualGroup.rows[0].id,sc])).rows[0].r;
      assert.equal(history.historyTotal,2);
      assert.equal((await cardDetail()).historyTotal,2);
      await manualClient.query(restoreGroups);
      assert.deepEqual(await readB2('all'),sameAddress);
      await manualClient.query(installGroups);
      await manualClient.query("insert into loyalty_identity_restrictions_1066 values ('wa',$1,$2)",[sc,identity]);
      assert.equal((await readB2('loyalty')).total,0);
      assert.equal(await cardDetail(),null);
      const projectedDetail=(await manualClient.query(
        "select public.contacts_history_detail_b2('user-a','wa','site-a',1,25,true,'legacy:a2','game',$1) r",[sc])).rows[0].r;
      assert.equal(projectedDetail.detailProjected,true);
      assert.equal(projectedDetail.rows[0].participations,1);
      assert.ok(projectedDetail.history.every(event=>event.id!=='legacy:a1'));
      await manualClient.query("delete from loyalty_identity_restrictions_1066 where workspace_id='wa' and scope_id=$1 and identity_id=$2",[sc,identity]);
      await manualClient.query('update crm_source_recovery_fixture.checkpoint set revision=2');
      assert.equal((await read()).ready,false,'stale reconciliation proof closes the projected list');
      const partialCards=await readB2('loyalty');
      assert.equal(partialCards.ready,false);
      assert.equal(partialCards.historicalIncomplete,true);
      assert.equal(partialCards.total,1,'coverage of the game segment is independent of the verified card ledger');
      assert.equal(partialCards.participations,0);
    } finally {await revoker.query('rollback').catch(()=>{});await manualClient.query('rollback').catch(()=>{});revoker.release();manualClient.release();}
    await query("update leads set first_name='Prénom synthétique modifié' where id='a1'");
    assert.equal((await query('select public.contacts_projection_ingest_lead_1091() result')).rows[0].result,'processed');
    assert.equal((await query("select first_name from contacts_projection_sources_1091 where source_id='a1'")).rows[0].first_name,'Prénom synthétique modifié');
    await query("update leads set first_name='Jean-Pierre' where id='a1'; update contacts_projection_capture_1091 set enabled=false");
    const denied=await pool.connect();try {await denied.query('set role service_role');await assert.rejects(()=>denied.query('select public.contacts_projection_ingest_lead_1091()'),{code:'42501'});await denied.query('reset role');} finally {denied.release();}
  } finally {
    await query('update contacts_projection_capture_1091 set enabled=false; delete from contacts_projection_pending_1091');
    if ((await query("select to_regprocedure('public.contacts_projection_campaign_move_1091()') is not null present")).rows[0].present) {
      await query(await file('supabase/rollback/20261229280000_contacts_projection_reconcile_1091.sql'));
      assert.ok(Object.values((await query(await file('scripts/precheck-contacts-projection-reconcile-1091.sql'))).rows[0]).every(Boolean));
    }
    if ((await query("select to_regclass('public.contacts_projection_bootstrap_1091') is not null present")).rows[0].present) {
      await query('delete from public.contacts_projection_bootstrap_1091');
      await query(await file('supabase/rollback/20261229260000_contacts_projection_wake_1091.sql'));
    }
    if ((await query("select to_regprocedure('public.contacts_projection_list_1091(text,text,text,text,integer,integer)') is not null present")).rows[0].present)
      await query(await file('supabase/rollback/20261229240000_contacts_projection_reader_1091.sql'));
    await query(guard.replace(/^create function/i,'create or replace function'));
    await query('update contacts_projection_capture_1091 set enabled=false');
    await query('delete from contacts_projection_groups_1091; delete from contacts_projection_sources_1091; delete from contacts_projection_pending_1091');
    if ((await query("select to_regprocedure('public.contacts_projection_capture_event_1091()') is not null present")).rows[0].present) {
      await query(await file('supabase/rollback/20261229270000_contacts_projection_event_capture_1091.sql'));
      assert.ok(Object.values((await query(await file('scripts/precheck-contacts-projection-event-capture-1091.sql'))).rows[0]).every(Boolean));
    }
    await query(await file('supabase/rollback/20261229230000_contacts_projection_lead_ingest_1091.sql'));
    await query(await file('supabase/rollback/20261229220000_contacts_projection_storage_1091.sql'));
    await query(await file('supabase/rollback/20261229210000_contacts_projection_queue_1091.sql'));
  }
  // Isolated prototype only: no game trigger, production reader or real
  // erasure witness is wired. Exercise replay and locking on real PostgreSQL.
  await query(await file('apps/web-app/src/lib/fixtures/contacts-hybrid-prototype-1091.sql'));
  const apply='select contacts_hybrid_fixture_1091.apply_fact($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) result';
  const synthetic=['wa','site-a','game','fixture-source','fixture-event',1,'Nom','person@example.test','2026-01-01','unknown',false,true];
  const firstClient=await pool.connect(),secondClient=await pool.connect();
  try {
    await firstClient.query('begin');
    assert.equal((await firstClient.query(apply,synthetic)).rows[0].result,'applied');
    const later=[...synthetic];later[4]='fixture-event-next';later[5]=2;
    await secondClient.query('begin');await secondClient.query("set local lock_timeout='300ms'");
    await assert.rejects(()=>secondClient.query(apply,later),{code:'55P03'});
    await secondClient.query('rollback');await firstClient.query('commit');
    assert.equal((await secondClient.query(apply,later)).rows[0].result,'applied');
    assert.equal((await secondClient.query(apply,synthetic)).rows[0].result,'stale');
    const erase=[...later];erase[4]='fixture-erasure';erase[5]=3;erase[10]=true;
    assert.equal((await secondClient.query(apply,erase)).rows[0].result,'erased');
    const replay=[...later];replay[4]='fixture-replay';replay[5]=4;
    assert.equal((await secondClient.query(apply,replay)).rows[0].result,'hold_erased');
    await secondClient.query(`insert into contacts_hybrid_fixture_1091.synthetic_leads
      (workspace_id,location_id,source_id,revision,event_id,first_name,email,happened_at,marketing_state)
      values ('wa','site-b','fixture-queued',1,'fixture-queue-event','Nom','queued@example.test','2026-01-01','unknown')`);
    await firstClient.query('begin');
    await firstClient.query("select id from contacts_hybrid_fixture_1091.pending where location_id='site-b' for update");
    assert.equal((await secondClient.query("select contacts_hybrid_fixture_1091.process_synthetic_next('wa','site-b',true) result")).rows[0].result,'idle');
    await firstClient.query('rollback');
    assert.equal((await secondClient.query("select contacts_hybrid_fixture_1091.process_synthetic_next('wa','site-b',true) result")).rows[0].result,'applied');
    assert.equal((await secondClient.query("select contacts_hybrid_fixture_1091.process_synthetic_next('wa','site-b',true) result")).rows[0].result,'idle');
    await secondClient.query(`insert into contacts_hybrid_fixture_1091.synthetic_leads
      (workspace_id,location_id,source_id,revision,event_id,first_name,email,happened_at,marketing_state)
      select 'wa','site-c','batch-'||n,1,'batch-event-'||n,'Client','batch-'||n||'@example.test','2026-01-01','unknown' from generate_series(1,3) n`);
    const batch=async(covered,limit)=>(await secondClient.query("select contacts_hybrid_fixture_1091.process_synthetic_batch('wa','site-c',$1,$2) result",[covered,limit])).rows[0].result;
    assert.deepEqual(await batch(false,2),{processed:0,status:'hold_coverage'});
    assert.deepEqual(await batch(true,2),{processed:2,status:'limit'});
    assert.deepEqual(await batch(true,2),{processed:1,status:'idle'});
    assert.deepEqual(await batch(true,2),{processed:0,status:'idle'});
    assert.equal((await secondClient.query("select count(*)::int n from contacts_hybrid_fixture_1091.groups where location_id='site-c'")).rows[0].n,3);
    await firstClient.query('set role service_role');
    await assert.rejects(()=>firstClient.query('select * from contacts_hybrid_fixture_1091.sources'),{code:'42501'});
    await firstClient.query('reset role');
  } finally {firstClient.release();secondClient.release();}
  const insert = async (lo,hi) => query(`insert into leads(id,campaign_id,first_name,email,created_at,status)
    select 'volume-'||n,'game-a','Nom synthétique','synthetic-'||(n/10)||'@example.test',
      '2026-01-01'::timestamptz,'lost' from generate_series($1::int,$2::int) n`,[lo,hi]);
  for (const [lo,hi,expected] of [[0,9999,1003],[10000,99999,10003]]) {
    await insert(lo,hi); await query('analyze leads; analyze campaign_events; analyze campaigns');
    const start=performance.now();
    const first=(await query(list,params)).rows[0].result;
    assert.equal(first.total,expected); assert.equal(first.rows.length,25);
    const later=[...params]; later[4]=2;
    const page=(await query(list,later)).rows[0].result;
    assert.equal(page.total,expected); assert.equal(page.rows.length,25);
    assert.notEqual(page.rows[0].id,first.rows[0].id);
    const searched=[...params]; searched[3]='Nom synthétique';
    assert.equal((await query(list,searched)).rows[0].result.total,expected-3);
    searched[3]='Jean-Pierre';
    const formerName=(await query(list,searched)).rows[0].result;
    assert.equal(formerName.total,1); assert.equal(formerName.rows[0].firstName,'Jean');
    const exportArgs=[...params]; exportArgs[5]=1001;
    const exportResult=(await query(list,exportArgs)).rows[0].result;
    assert.equal(exportResult.total,expected); assert.equal(exportResult.rows.length,1001);
    const plan=(await query(`explain (analyze, buffers, format json) ${planSql}`,params)).rows[0]['QUERY PLAN'][0];
    const nodes=[];
    function collect(node) {
      nodes.push({node:node['Node Type'],relation:node['Relation Name'],rows:node['Actual Rows'],loops:node['Actual Loops'],
        elapsedMs:Math.round((node['Actual Total Time']??0)*(node['Actual Loops']??0)),sharedHits:node['Shared Hit Blocks']});
      for (const child of node.Plans??[]) collect(child);
    }
    collect(plan.Plan);
    console.log(JSON.stringify({volume:hi+1,rows:first.total,elapsedMs:Math.round(performance.now()-start),
      explainExecutionMs:plan['Execution Time'],explainPlanningMs:plan['Planning Time'],
      nodes:nodes.sort((a,b)=>b.elapsedMs-a.elapsedMs).slice(0,8)}));
  }
  // Isolated two-connection test for the actual summary SQL. The access and
  // restriction adapters below are synthetic; their production counterparts
  // have separate checkout and restriction concurrency coverage.
  assert.equal((await query("select to_regnamespace('auth') is null and to_regclass('public.loyalty_programs_1051') is null ok")).rows[0].ok,true);
  await query(`create schema auth;create table auth.users(id uuid primary key,raw_app_meta_data jsonb);
    create table merchant_team_auth_links(auth_user_id uuid,merchant_user_id text);
    create table loyalty_identity_contacts_1058(workspace_id text,scope_id uuid,identity_id uuid,contact_id uuid);
    create table loyalty_programs_1051(id uuid primary key,workspace_id text,scope_id uuid,active boolean,threshold int,reward_terms jsonb);
    create table loyalty_program_sites_1051(workspace_id text,scope_id uuid,program_id uuid,location_id text,selected boolean);
    create table loyalty_cycles_1051(id uuid,workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,threshold int,reward_terms jsonb,completed_at timestamptz);
    create table loyalty_stamps_1051(id uuid default gen_random_uuid(),workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,cycle_id uuid,created_at timestamptz default now());
    create table loyalty_rewards_1051(id uuid,workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,reward_terms jsonb default '{"reward":"Récompense fictive"}',awarded_at timestamptz default now());
    create table loyalty_reward_redemptions_1062(reward_id uuid,workspace_id text,scope_id uuid,used_at timestamptz default now());
    create table contacts_test_access(allowed boolean,restricted boolean);insert into contacts_test_access values(true,false);
    create function public.loyalty_checkout_access_1062(text,text,text,uuid) returns boolean language plpgsql as $$
      declare ok boolean;begin select allowed into ok from contacts_test_access for share;return ok and $1='user-a' and $2='wa' and $3='site-a';end $$;
    create function public.loyalty_identity_restricted_1066(text,uuid,uuid) returns boolean language sql as $$select restricted from contacts_test_access$$;
    insert into auth.users values ('00000000-0000-4000-8000-000000000001','{"merchant_user_id":"user-a"}');
    insert into customer_scopes values ('00000000-0000-4000-8000-000000000003','wa','active');
    insert into customer_scope_locations values ('00000000-0000-4000-8000-000000000003','wa','site-a','2020-01-01',null);
    insert into crm_contacts(id,workspace_id,scope_id,source,created_at) values
      ('00000000-0000-4000-8000-000000000002','wa','00000000-0000-4000-8000-000000000003','manual',now()),
      ('00000000-0000-4000-8000-000000000009','wa','00000000-0000-4000-8000-000000000003','manual',now());
    insert into loyalty_identity_contacts_1058 values ('wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002');
    insert into loyalty_programs_1051 values ('00000000-0000-4000-8000-000000000005','wa','00000000-0000-4000-8000-000000000003',true,3,'{"reward":"Récompense fictive"}');
    insert into loyalty_program_sites_1051 values ('wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000005','site-a',true);
    insert into loyalty_cycles_1051 values ('00000000-0000-4000-8000-000000000006','wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000002',3,'{"reward":"Récompense fictive"}',null);
    insert into loyalty_stamps_1051(workspace_id,scope_id,program_id,contact_id,cycle_id) select 'wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000006' from generate_series(1,2);
    insert into loyalty_rewards_1051(id,workspace_id,scope_id,program_id,contact_id) values ('00000000-0000-4000-8000-000000000007','wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000002');`);
  await query(await file('supabase/migrations/20261229250000_contacts_loyalty_summary_1091.sql'));
  const summary='select public.contacts_loyalty_summary_1091($1,$2,$3,$4,$5) result';
  const summaryArgs=['00000000-0000-4000-8000-000000000001','wa','site-a','00000000-0000-4000-8000-000000000002',null];
  const reader=await pool.connect(),revoker=await pool.connect();
  try {
    await reader.query('begin');
    const loyalty=(await reader.query(summary,summaryArgs)).rows[0].result;
    assert.deepEqual(loyalty.programs,[{active:true,threshold:3,stamps:2,reward:'Récompense fictive',availableRewards:1}]);
    assert.equal(loyalty.timelineIncomplete,false);assert.equal(loyalty.events.length,3);
    await revoker.query('begin');await revoker.query("set local lock_timeout='300ms'");
    await assert.rejects(()=>revoker.query('update contacts_test_access set allowed=false'),{code:'55P03'});
    await revoker.query('rollback');await reader.query('commit');
    await revoker.query("insert into loyalty_reward_redemptions_1062(reward_id,workspace_id,scope_id) values ('00000000-0000-4000-8000-000000000007','wa','00000000-0000-4000-8000-000000000003')");
    const redeemed=(await reader.query(summary,summaryArgs)).rows[0].result;
    assert.equal(redeemed.programs[0].availableRewards,0);assert.equal(redeemed.events.filter(event=>event.kind==='loyalty_redemption').length,1);
    await revoker.query('delete from loyalty_reward_redemptions_1062');
    const unlinked=[...summaryArgs];unlinked[3]='00000000-0000-4000-8000-000000000009';
    assert.equal((await reader.query(summary,unlinked)).rows[0].result,null);
    await revoker.query("insert into crm_contact_points values ('00000000-0000-4000-8000-000000000010','wa','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','email','person@example.test')");
    const sharedAddress=[...summaryArgs];sharedAddress[4]='00000000-0000-4000-8000-000000000010';
    assert.equal((await reader.query(summary,sharedAddress)).rows[0].result,null);
    await revoker.query("delete from crm_contact_points where id='00000000-0000-4000-8000-000000000010'");
    await revoker.query('update contacts_test_access set restricted=true');assert.equal((await reader.query(summary,summaryArgs)).rows[0].result,null);
    await revoker.query('update contacts_test_access set restricted=false,allowed=false');assert.equal((await reader.query(summary,summaryArgs)).rows[0].result,null);
    await reader.query('set role anon');await assert.rejects(()=>reader.query(summary,summaryArgs),{code:'42501'});await reader.query('reset role');
  } finally {reader.release();revoker.release();}
  await query(await file('supabase/rollback/20261229250000_contacts_loyalty_summary_1091.sql'));
  await query(await file('supabase/rollback/20261229190000_contacts_history_read_1091.sql'));
  assert.equal((await query("select to_regprocedure('public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)') is null ok")).rows[0].ok,true);
  console.log('Synthetic PostgreSQL Contacts checks completed.');
} finally { await pool.end(); }
