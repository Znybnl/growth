import assert from 'node:assert/strict';
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { prepareSyntheticContactsB2 } from '../../scripts/contacts-pglite-demo-1091.mjs';

const file = path => readFile(new URL(`../../../../${path}`, import.meta.url), 'utf8');
const enabled = process.env.OKADO_CONTACTS_ROLLOUT_WORKLOAD === 'true';
const database = process.env.PGDATABASE;

test('native PostgreSQL: mixed-site historical sources, collections and real projection groups', { skip: !enabled }, async () => {
  const { default: pg } = await import('pg');
  const port = Number(process.env.PGPORT);
  const fixtureDirectory = process.env.P103_TEST_DATA_DIRECTORY;
  assert.ok(fixtureDirectory && port > 1024 && port < 65536 && /^okado_contacts_rollout_workload_ci[0-9]*$/.test(database??''));
  const pool = new pg.Pool({ host:'127.0.0.1', port, database, user:'postgres', max:18, connectionTimeoutMillis:4000 });
  const sql = (statement, args) => pool.query(statement, args);
  let barrier;
  try {
    const { rows:[identity] } = await sql("select current_database() name,current_setting('data_directory') dir");
    assert.equal(identity.name,database);
    assert.equal(realpathSync.native(identity.dir),realpathSync.native(fixtureDirectory));
    assert.equal((await sql("select count(*)::int n from pg_tables where schemaname='public'")).rows[0].n,0);
    await prepareSyntheticContactsB2({ exec:sql, query:sql });
    await sql(`
      create schema crm_source_recovery;
      create or replace function public.contacts_history_lead_visible_1091(p_workspace text,p_lead text)
      returns boolean language sql stable as $fixture$
        select exists(select 1 from public.leads l join public.campaigns c on c.id=l.campaign_id
          join public.merchants m on m.id=c.merchant_id where l.id=p_lead and m.workspace_id=p_workspace)
          and not exists(select 1 from demo_erased_leads e where e.id=p_lead)
      $fixture$;
      alter table public.leads add column pre_game_collected_at timestamptz;
      insert into public.merchants select 'fixture-'||lpad(n::text,4,'0'),'rollout-'||(n%140),'active'
        from generate_series(1,420) n;
      insert into public.campaigns(id,merchant_id)
        select 'campaign-'||id,id from public.merchants where id like 'fixture-%';
      create index fixture_workload_leads_page on public.leads(campaign_id,id);
      insert into public.merchant_workspace_memberships
        select 'member-'||id,workspace_id,'owner-'||id,'owner','active' from public.merchants where id like 'fixture-%';
      insert into public.merchant_membership_locations
        select 'member-'||id,id from public.merchants where id like 'fixture-%';
      insert into public.leads(id,campaign_id,email,created_at,status,contact_pending,pre_game_collected_at)
        select c.id||'-'||lpad(n::text,6,'0'),c.id,'local-'||(n%2)||'@example.test',
          now()-interval '2 days',null,true,now()-interval '35 days'
        from public.campaigns c cross join lateral generate_series(1,case when merchant_id='fixture-0001' then 6000 else 4 end) n
        where c.merchant_id like 'fixture-%';
      insert into public.leads(id,campaign_id,email,created_at,status) values
        ('fixture-erased','campaign-fixture-0002','fixture-erased@example.test',now(),'lost');
      insert into demo_erased_leads values ('fixture-erased');
    `);
    const officialWorker = await file('supabase/migrations/20270101030000_contacts_pilot_queue_1091.sql');
    const groupFunction = officialWorker.match(/create or replace function public\.contacts_projection_refresh_lead_group_1091\([\s\S]*?end \$\$;/i)?.[0];
    assert.ok(groupFunction);
    await sql(groupFunction);
    await sql(await file('supabase/migrations/20270102010000_contacts_rollout_scheduler_1182.sql'));
    await sql("update crm_source_recovery.contacts_rollout_control_1182 set mode='all'");
    for (let page=0;page<5;page++) await sql('select public.contacts_rollout_discover_1182(100)');
    await sql('update public.contacts_projection_capture_1091 set enabled=true');

    // The test feeds site-scoped source rows to the same grouping function used by Contacts.
    // The production scheduler has no source consumer yet.
    const writes = `
      with batch as materialized (
        select l.* from public.leads l join public.campaigns c on c.id=l.campaign_id
        join public.merchants m on m.id=c.merchant_id and m.workspace_id=$1 and m.id=$2
        where public.contacts_history_lead_visible_1091($1,l.id)
          and not exists(select 1 from public.archived_leads a where a.id=l.id)
          and not exists(select 1 from public.contacts_projection_sources_1091 s
            where (s.workspace_id,s.location_id,s.source_kind,s.source_id)=($1,$2,'lead',l.id))
        order by l.id limit 1000
      )
      insert into public.contacts_projection_sources_1091
        (workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
      select $1,$2,'lead',l.id,'email:'||public.contacts_history_email_1091(l.email),
        nextval('public.contacts_projection_revision_1091'),l.created_at,l.first_name,l.email,l.campaign_id
      from batch l returning source_id,source_parent_id,group_key`;
    const grouped = `select public.contacts_projection_refresh_lead_group_1091($1,$2,k)
      from unnest($3::text[]) k`;
    const sizes = [];
    async function consume(connection, work) {
      const started = performance.now();
      const bounds = [work.workspace_id,work.location_id];
      const { rows:facts } = await connection.query(writes,bounds);
      const groups = [...new Set(facts.map(fact=>fact.group_key))];
      if (groups.length) {
        await connection.query(grouped,[...bounds,groups]);
        await connection.query(`delete from public.contacts_projection_pending_1091 q
          where (q.lead_id,q.campaign_id) in (select * from unnest($1::text[],$2::text[]))`,
          [facts.map(fact=>fact.source_id),facts.map(fact=>fact.source_parent_id)]);
      }
      const { rows: revoked } = await connection.query(`
        delete from public.contacts_projection_sources_1091 s using demo_erased_leads e
        where (s.workspace_id,s.location_id,s.source_kind)=($1,$2,'lead') and s.source_id=e.id
        returning s.group_key`,bounds);
      if (revoked.length) await connection.query(grouped,[...bounds,revoked.map(fact=>fact.group_key)]);
      await connection.query(`delete from public.contacts_projection_pending_1091 q
        using demo_erased_leads e,public.campaigns c,public.merchants m
        where q.lead_id=e.id and q.campaign_id=c.id and c.merchant_id=m.id
          and (m.workspace_id,m.id)=($1,$2)`,bounds);
      const { rows:[{ done }] } = await connection.query(
        'select public.contacts_rollout_finish_1182($1,$2,$3,$4,$5) done',
        [...bounds,work.lease_id,facts.length<1000,facts.length===1000]);
      assert.equal(done,true);
      if (work.location_id.startsWith('fixture-')) {
        sizes.push({ site:work.location_id, count:facts.length, started,ended:performance.now(),ms:performance.now()-started });
      }
    }

    async function worker() {
      const c = await pool.connect();
      try {
        for (;;) {
          await c.query('begin');
          try {
            const { rows:[work] } = await c.query('select * from public.contacts_rollout_claim_1182(1)');
            if (work) await consume(c,work);
            await c.query('commit');
            if (!work) return;
          } catch (error) {
            await c.query('rollback');
            throw error;
          }
        }
      } finally { c.release(); }
    }

    barrier = await pool.connect();
    await barrier.query("begin; select 1 from crm_source_recovery.contacts_rollout_work_1182 where location_id='fixture-0001' for update");
    const start = performance.now();
    const collections = Promise.all(Array.from({ length:8 },(_,i)=>sql(`
      insert into public.leads(id,campaign_id,email,created_at,status,contact_pending)
      values ($1,$2,$3,now(),null,true)`,
      [`simultaneous-${i}`,`campaign-fixture-${String(i+2).padStart(4,'0')}`,`new-${i}@example.test`])));
    await Promise.all([collections,...Array.from({ length:12 },()=>worker())]);
    assert.equal(new Set(sizes.map(site=>site.site)).size,419);
    assert.ok(!sizes.some(entry=>entry.site==='fixture-0001'));
    const coldCompletedMs=performance.now()-start;
    await barrier.query('rollback');
    barrier.release();
    barrier=undefined;

    // Replay the active sites receiving concurrent arrivals and every bounded hot page.
    await sql(`update crm_source_recovery.contacts_rollout_work_1182 w set available_at=statement_timestamp()
      where w.location_id='fixture-0001' or exists (select 1 from public.contacts_projection_pending_1091 q
        join public.campaigns c on c.id=q.campaign_id where c.merchant_id=w.location_id)`);
    for (let page=0;page<7;page++) {
      await worker();
      await sql(`update crm_source_recovery.contacts_rollout_work_1182 set available_at=statement_timestamp()
        where location_id='fixture-0001'`);
    }
    const hot = sizes.filter(entry=>entry.site==='fixture-0001');
    assert.equal(hot.reduce((n,entry)=>n+entry.count,0),6000);
    assert.ok(hot.every(entry=>entry.count<=1000));
    const { rows:[totals] } = await sql(`select count(distinct location_id)::int sites,count(*)::int groups,
      sum(source_count)::int facts,min(first_source_at)<now()-interval '34 days' as preserved_date
      from public.contacts_projection_groups_1091 where location_id like 'fixture-%'`);
    assert.deepEqual(totals,{sites:420,groups:848,facts:7684,preserved_date:true});
    const { rows:[left] } = await sql("select count(*)::int n from public.contacts_projection_pending_1091 where campaign_id like 'campaign-fixture-%'");
    assert.equal(left.n,0);
    assert.equal((await sql("select count(*)::int n from public.contacts_projection_sources_1091 where source_id='fixture-erased'")).rows[0].n,0);
    // Materialize a manual contact on selected synthetic scopes through the canonical fact reader.
    await sql(`
      with sites as (
        select id,workspace_id,gen_random_uuid() scope from public.merchants
        where id between 'fixture-0002' and 'fixture-0025' order by id
      ), scopes as (
        insert into public.customer_scopes select scope,workspace_id,'active' from sites returning id
      ), links as (
        insert into public.customer_scope_locations
          select s.scope,s.workspace_id,s.id,now()-interval '32 days',null from sites s join scopes sc on sc.id=s.scope
          returning scope_id,workspace_id
      ), contacts as (
        insert into public.crm_contacts(workspace_id,scope_id,source,manual_first_name)
          select workspace_id,scope_id,'manual','Fictif' from links returning id,scope_id,workspace_id
      )
      insert into public.crm_contact_points(workspace_id,scope_id,contact_id,kind,value)
        select workspace_id,scope_id,id,'email','local-0@example.test' from contacts;
    `);
    const { rows: manual } = await sql(`
      insert into public.contacts_projection_sources_1091
        (workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,email,source_parent_id)
      select f.workspace_id,f.location_id,'crm',f.source_id,f.group_key,
        nextval('public.contacts_projection_revision_1091'),f.source_at,f.email,f.contact_id
      from public.merchants m cross join lateral public.contacts_projection_manual_facts_1091(m.id) f
      where m.id between 'fixture-0002' and 'fixture-0025'
      returning workspace_id,location_id,group_key`);
    assert.equal(manual.length,24);
    for (const f of manual) await sql(grouped,[f.workspace_id,f.location_id,[f.group_key]]);
    assert.equal((await sql(`select count(*)::int n from public.contacts_projection_groups_1091
      where location_id between 'fixture-0002' and 'fixture-0025' and group_key='email:local-0@example.test' and source_count=3`)).rows[0].n,24);

    const list = (owner,site) => sql(`select public.contacts_history_list_1091($1,'rollout-2',$2,'',1,20,
      false,null,'all','all','recent') result`,[owner,site]).then(r=>r.rows[0].result);
    assert.equal((await list('owner-fixture-0002','fixture-0002')).total,3);
    const denied=await list('owner-fixture-0002','fixture-0142');
    assert.equal(denied?.authorized??false,false);
    // Mix a hot slice with new captures at every small site in the same round.
    await Promise.all(Array.from({ length:12 },(_,shard)=>sql(`
      insert into public.leads(id,campaign_id,email,created_at,status,contact_pending)
      select 'wave-'||c.id||'-'||n,c.id,'local-1@example.test',now(),null,true
      from public.campaigns c cross join lateral generate_series(1,case when merchant_id='fixture-0001' then 1000 else 1 end) n
      where c.merchant_id like 'fixture-%'
        and mod(substring(c.merchant_id from 9)::int,12)=$1`,[shard])));
    await sql("update crm_source_recovery.contacts_rollout_work_1182 set available_at=statement_timestamp() where location_id like 'fixture-%'");
    const mixedStart=sizes.length;
    await Promise.all(Array.from({ length:12 },()=>worker()));
    const mixed=sizes.slice(mixedStart);
    const hotWave=mixed.find(work=>work.site==='fixture-0001' && work.count===1000);
    const coldWave=mixed.filter(work=>work.site!=='fixture-0001');
    assert.ok(hotWave);
    assert.equal(coldWave.length,419);
    assert.ok(coldWave.every(work=>work.count===1));
    assert.ok(coldWave.some(work=>work.started<hotWave.ended && work.ended>hotWave.started));
    const concurrentSmall=coldWave.map(work=>work.ms).sort((a,b)=>a-b);
    const { rows:[remaining] } = await sql("select count(*)::int n from public.contacts_projection_pending_1091 where campaign_id like 'campaign-fixture-%'");
    assert.equal(remaining.n,0);
    // New game-only sites enter the queue via the real registry trigger.
    await sql(`
      insert into public.merchants values ('new-rollout-site','rollout-2','active');
      insert into public.campaigns(id,merchant_id) values ('new-rollout-campaign','new-rollout-site');
      insert into public.merchant_workspace_memberships values ('new-rollout-member','rollout-2','new-rollout-owner','owner','active');
      insert into public.merchant_membership_locations values ('new-rollout-member','new-rollout-site');
    `);
    assert.equal((await sql(`select count(*)::int n from crm_source_recovery.contacts_rollout_work_1182
      where (workspace_id,location_id)=('rollout-2','new-rollout-site')`)).rows[0].n,1);
    assert.equal((await list('new-rollout-owner','new-rollout-site')).total,0);
    await sql(`insert into public.leads(id,campaign_id,email,created_at,status,contact_pending)
      values ('new-rollout-contact','new-rollout-campaign','local-0@example.test',now(),null,true)`);
    await worker();
    assert.equal((await list('new-rollout-owner','new-rollout-site')).total,1);
    const newGroup=(await sql(`select source_count from public.contacts_projection_groups_1091
      where (workspace_id,location_id,group_key)=('rollout-2','new-rollout-site','email:local-0@example.test')`)).rows[0];
    assert.equal(Number(newGroup.source_count),1);
    await sql(`insert into demo_erased_leads values ('new-rollout-contact');
      delete from public.leads where id='new-rollout-contact';
      update crm_source_recovery.contacts_rollout_work_1182 set available_at=statement_timestamp()
        where location_id='new-rollout-site'`);
    await worker();
    assert.equal((await list('new-rollout-owner','new-rollout-site')).total,0);
    assert.equal((await sql(`select count(*)::int n from public.contacts_projection_groups_1091
      where (workspace_id,location_id)=('rollout-2','new-rollout-site')`)).rows[0].n,0);
    const small=sizes.slice(0,mixedStart).filter(entry=>entry.site!=='fixture-0001').map(entry=>entry.ms).sort((a,b)=>a-b);
    console.log(JSON.stringify({ sites:totals.sites,sourceFacts:totals.facts,groups:totals.groups,
      workers:12,simultaneousCollections:8,manualFacts:manual.length,largeSiteFacts:6000,coldBootstrapMs:Math.round(coldCompletedMs),
      smallSiteP95Ms:Math.round(small[Math.ceil(small.length*.95)-1]),
      mixedSmallP95Ms:Math.round(concurrentSmall[Math.ceil(concurrentSmall.length*.95)-1]),hotPageMaxMs:Math.round(Math.max(...hot.map(entry=>entry.ms))),
      measurement:'fixture ingestion feeds production grouping; no production multisite worker or HTTP' }));
  } finally {
    if (barrier) {
      await barrier.query('rollback');
      barrier.release();
    }
    await pool.end();
  }
});
