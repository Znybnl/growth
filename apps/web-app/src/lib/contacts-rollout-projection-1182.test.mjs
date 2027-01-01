import assert from 'node:assert/strict';
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { prepareSyntheticContactsB2 } from '../../scripts/contacts-pglite-demo-1091.mjs';

const file = (version, folder = 'migrations') =>
  readFile(new URL(`../../../../supabase/${folder}/${version}.sql`,import.meta.url),'utf8');


const bundle = name => file(name,'install/contacts-rollout-1182');

async function setup(db, sites, large) {
  await prepareSyntheticContactsB2(db);
  await db.exec(`
    update public.contacts_projection_capture_1091 set enabled=false;
    alter table public.contacts_projection_capture_1091 add column pilot_location text;
    alter table public.leads add column pre_game_collected_at timestamptz;
    alter table public.leads add column phone text,add column action_confirmed boolean,
      add column redemption_code text,add column reward_available_at timestamptz,add column reward_expires_at timestamptz,
      add column purchase_verified boolean default false;
    alter table public.archived_leads add column original_created_at timestamptz,add column campaign_id text,
      add column merchant_id text,add column first_name text,add column email text,add column phone text,
      add column marketing_consent boolean,add column consent_timestamp timestamptz,add column prize_id text,
      add column status text,add column action_confirmed boolean,add column redemption_code text,
      add column reward_available_at timestamptz,add column reward_expires_at timestamptz,add column redeemed_at timestamptz,
      add column purchase_verified boolean;
    create index fixture_1182_leads_page on public.leads(campaign_id,id);
    create table public.crm_history_links_1038(contact_id uuid,workspace_id text,scope_id uuid);
  `);
  const journal = await file('20261231120000_crm_source_recovery_1098');
  await db.exec(journal.slice(0,journal.indexOf('create function public.delete_empty_campaign_1098'))+'commit;');
  const integration = await file('20261231121000_contacts_source_recovery_1098');
  const provenance = await file('20270101010000_crm_pregame_provenance_1091');
  const official = await file('20270101030000_contacts_pilot_queue_1091');
  for (const [source,expression] of [
    [integration,/create function crm_source_recovery\.contacts_covered\([\s\S]*?\$\$;/],
    [integration,/create or replace function public\.contacts_history_lead_visible_1091\([\s\S]*?\$\$;/],
    [provenance,/create function crm_source_recovery\.source_tokens\([\s\S]*?\$\$;/],
    [official,/create or replace function public\.contacts_projection_refresh_lead_group_1091\([\s\S]*?end \$\$;/],
  ]) {
    const definition=source.match(expression)?.[0];
    assert.ok(definition,expression.toString());
    await db.exec(definition);
  }

  await db.query(`
    insert into public.merchants select 'worker-'||lpad(n::text,4,'0'),'work-'||(n%140),'active'
    from generate_series(1,$1::integer) n`,[sites]);
  await db.exec(`
    insert into public.campaigns(id,merchant_id)
      select 'game-'||id,id from public.merchants where id like 'worker-%';
    insert into public.merchant_workspace_memberships
      select 'member-'||id,workspace_id,'owner-'||id,'owner','active' from public.merchants where id like 'worker-%';
    insert into public.merchant_membership_locations
      select 'member-'||id,id from public.merchants where id like 'worker-%';
  `);
  await db.query(`
    insert into public.leads(id,campaign_id,email,created_at,status,contact_pending,pre_game_collected_at)
    select c.id||'-'||lpad(n::text,6,'0'),c.id,'local-'||(n%2)||'@example.test',
      now()-interval '2 days',null,true,now()-interval '35 days'
    from public.campaigns c cross join lateral generate_series(1,case when merchant_id='worker-0001' then $1::integer else 4 end) n
    where c.merchant_id like 'worker-%'`,[large]);
  await db.exec(`
    with sites as (
      select id,workspace_id,gen_random_uuid() scope from public.merchants
      where id between 'worker-0002' and 'worker-0025'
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
    insert into crm_source_recovery.coverage
      select workspace_id,'leads','2020-01-01'::timestamptz,gen_random_uuid() from (select distinct workspace_id from public.merchants) fixtures;
  `);
  assert.ok(Object.values((await db.query(await bundle('01-precontrole'))).rows[0]).every(value=>value===true));
  const install=await bundle('02-installation-inactive');
  await db.exec(install);
  assert.ok(Object.values((await db.query(await bundle('03-postcontrole'))).rows[0]).every(value=>value===true));
  assert.equal((await db.query(await bundle('01-precontrole'))).rows[0].aucune_installation_partielle,false);
  await db.exec("update crm_source_recovery.checkpoint set armed=true,suspended=false");
  assert.equal((await db.query('select count(*)::int as n from crm_source_recovery.contacts_rollout_work_1182')).rows[0].n,0);
  assert.equal((await db.query(`select has_function_privilege('authenticated',
    'public.contacts_rollout_apply_1182(text,text,uuid,jsonb,integer)','execute') as allowed`)).rows[0].allowed,false);
  await db.exec("update crm_source_recovery.contacts_rollout_control_1182 set mode='all'");
  for(let page=0;page<=Math.ceil((sites+2)/100);page++) {
    await db.query('select public.contacts_rollout_discover_1182(100)');
  }
}

async function proof(db) {
  return (await db.query(`select generation,revision,receipt,now()+interval '10 minutes' as "expiresAt"
    from crm_source_recovery.checkpoint`)).rows[0];
}

async function apply(db, job, evidence, limit=200) {
  return (await db.query('select public.contacts_rollout_apply_1182($1,$2,$3,$4,$5) as state',
    [job.workspace_id,job.location_id,job.lease_id,evidence,limit])).rows[0].state;
}

async function drain(db, evidence, parallel, timings = []) {
  for (let round=0;round<220;round++) {
    const { rows }=await db.query('select * from public.contacts_rollout_claim_1182(20)');
    if (!rows.length) {
      // Advance the fixture's scheduler clock between rounds only.
      const due=await db.query(`update crm_source_recovery.contacts_rollout_work_1182
        set available_at=statement_timestamp() where lease_id is null and bootstrapped_at is null`);
      if (due.rowCount===0 || due.affectedRows===0) return;
      continue;
    }
    const run=async job=>{
      const start=performance.now();
      const state=await apply(db,job,evidence);
      assert.ok(state==='pending'||state==='current',`${job.location_id} returned ${state}`);
      timings.push({site:job.location_id,start,end:performance.now()});
    };
    if (parallel) await Promise.all(rows.map(run));
    else for (const job of rows) await run(job);
  }
  assert.fail('Benchmark did not drain its bounded backlog');
}

async function totals(db, sites, large) {
  const { rows:[row] }=await db.query(`select count(distinct location_id)::int sites,count(*)::int groups,
    sum(source_count)::int facts,min(first_source_at)<now()-interval '34 days' as historical
    from public.contacts_projection_groups_1091 where location_id like 'worker-%'`);
  assert.deepEqual(row,{sites,groups:sites*2,facts:large+(sites-1)*4+Math.min(sites-1,24),historical:true});
}

test('multisite worker: real lease, historical dates, CRM, live intake and suspension', async () => {
  const pg = new PGlite('memory://');
  const db={ query:(q,v)=>pg.query(q,v),exec:q=>pg.exec(q) };
  try {
    await setup(db,3,7);
    let evidence=await proof(db);
    const ready=async (user,site='worker-0002',workspace='work-2')=>(await db.query(
      'select crm_source_recovery.lock_contacts_rollout_site_1182($1,$2,$3,$4) ok',
      [user,workspace,site,evidence])).rows[0].ok;
    assert.equal(await ready('owner-worker-0002'),false);
    const {rows:[job]}=await db.query('select * from public.contacts_rollout_claim_1182(1)');
    assert.equal(await apply(db,{...job,workspace_id:'substituted'},evidence),'unavailable');
    assert.equal(await apply(db,job,{...evidence,receipt:'00000000-0000-4000-8000-000000000033'}),'unavailable');
    assert.equal(await apply(db,job,evidence),'pending');
    await drain(db,evidence,false);
    await totals(db,3,7);
    assert.equal(await ready('owner-worker-0002'),true);
    assert.equal(await ready('owner-worker-0001'),false);
    const read=async (user,site='worker-0002',workspace='work-2',query={})=>(await db.query(
      'select public.contacts_rollout_history_1182($1,$2,$3,$4,$5) result',
      [user,workspace,site,{p_query:'',p_page:1,p_limit:10,p_crm_verified:true,
        p_source:'all',p_marketing:'all',p_sort:'recent',...query},evidence])).rows[0].result;
    const standard=await read('owner-worker-0002');
    assert.equal(standard.total,2);
    assert.ok(standard.rows.some(row=>row.sourceTypes.join(',')==='game,manual' && row.sources===3));
    assert.ok(standard.rows.every(row=>new Date(row.firstSourceAt)<new Date(Date.now()-34*86400000)));
    assert.equal((await read('owner-worker-0002','worker-0002','work-2',{p_query:'not-present'})).total,0);
    assert.equal(await read('owner-worker-0001'),null);
    assert.equal(await read('owner-worker-0002','worker-0001','work-1'),null);
    const gamesOnly=await read('owner-worker-0001','worker-0001','work-1');
    assert.equal(gamesOnly.total,2);
    assert.ok(gamesOnly.rows.every(row=>row.sourceTypes.join(',')==='game'));
    assert.equal(await read('owner-worker-0002','worker-0002','work-2',{p_source:'loyalty'}),null);
    await db.exec("update public.merchant_workspace_memberships set status='suspended' where id='member-worker-0002'");
    assert.equal(await read('owner-worker-0002'),null);
    await db.exec("update public.merchant_workspace_memberships set status='active' where id='member-worker-0002'");

    await db.exec(`
      insert into public.merchants values('worker-new','work-2','active');
      insert into public.campaigns(id,merchant_id) values('game-worker-new','worker-new');
      insert into public.leads(id,campaign_id,email,created_at,contact_pending)
        values('new-worker-contact','game-worker-new','local-0@example.test',now(),true)`);
    const wake=async site=>(await db.query('select public.contacts_rollout_wake_1182($1,$2) state',[site,evidence])).rows[0].state;
    assert.equal(await wake('worker-new'),'pending');
    assert.equal(await wake('worker-new'),'pending');
    assert.equal(await wake('worker-new'),'current');
    assert.equal((await db.query("select count(*)::int n from public.contacts_projection_groups_1091 where location_id='worker-new'")).rows[0].n,1);
    assert.equal(await wake('worker-0002'),'idle');
    await db.exec("update crm_source_recovery.contacts_rollout_control_1182 set mode='off'");
    assert.equal(await ready('owner-worker-0002'),false);
    assert.equal(await wake('worker-new'),'unavailable');
    await db.exec("update public.leads set email='changed@example.test' where id='new-worker-contact'");
    await db.exec("update crm_source_recovery.contacts_rollout_control_1182 set mode='all'; update crm_source_recovery.contacts_rollout_work_1182 set available_at=statement_timestamp()");
    await drain(db,evidence,false);
    assert.equal((await db.query(`select email from public.contacts_projection_groups_1091 where location_id='worker-new'`)).rows[0].email,'changed@example.test');

    await db.exec("update crm_source_recovery.checkpoint set suspended=true");
    const {rows:[{token}]}=await db.query("select crm_source_recovery.source_key(id,created_at) token from public.leads where id='new-worker-contact'");
    await pg.transaction(async tx=>{
      await tx.query('select crm_source_recovery.stage_erasure(gen_random_uuid(),$1,$2,$3,$4)',[evidence.generation,evidence.revision,evidence.receipt,[token]]);
      await tx.query("delete from public.leads where id='new-worker-contact'");
    });
    assert.equal(await wake('worker-new'),'unavailable');
    await db.exec("update crm_source_recovery.checkpoint set suspended=false");
    evidence=await proof(db);
    assert.equal(await wake('worker-new'),'current');
    assert.equal((await db.query("select count(*)::int n from public.contacts_projection_groups_1091 where location_id='worker-new'")).rows[0].n,0);

    await db.exec("update crm_source_recovery.contacts_rollout_control_1182 set mode='off'");
    await db.exec(await bundle('05-retour'));
    assert.equal((await db.query("select to_regclass('crm_source_recovery.contacts_rollout_pending_1182') q")).rows[0].q,null);
  } finally { await pg.close(); }
});

test('native PostgreSQL: actual rollout worker on 420 establishments', {
  skip: process.env.OKADO_CONTACTS_NATIVE_WORKER !== 'true',
}, async()=>{
  const {default:pg}=await import('pg');
  const database=process.env.PGDATABASE;
  assert.ok(/^okado_contacts_rollout_worker_ci[0-9]+$/.test(database??''));
  const pool=new pg.Pool({host:'127.0.0.1',port:Number(process.env.PGPORT),database,user:'postgres',max:16,connectionTimeoutMillis:4000});
  const db={query:(q,v)=>pool.query(q,v),exec:q=>pool.query(q)};
  try {
    const {rows:[identity]}=await db.query("select current_database() name,current_setting('data_directory') dir");
    assert.equal(identity.name,database);
    assert.equal(realpathSync.native(identity.dir),realpathSync.native(process.env.P103_TEST_DATA_DIRECTORY));
    assert.equal((await db.query("select count(*)::int n from pg_tables where schemaname='public'")).rows[0].n,0);
    await setup(db,420,6000);
    const evidence=await proof(db);
    const timings=[];
    const began=performance.now();
    await drain(db,evidence,true,timings);
    const bootstrapMs=performance.now()-began;
    await totals(db,420,6000);

    await Promise.all(Array.from({length:12},(_,shard)=>db.query(`
      insert into public.leads(id,campaign_id,email,created_at,contact_pending)
      select 'new-'||id||'-'||n,id,'local-1@example.test',now(),true from public.campaigns
      cross join lateral generate_series(1,case when merchant_id='worker-0001' then 600 else 1 end) n
      where merchant_id like 'worker-%' and mod(substring(merchant_id from 8)::int,12)=$1`,[shard])));
    const times=await Promise.all(Array.from({length:420},async(_,index)=>{
      const start=performance.now(),site=`worker-${String(index+1).padStart(4,'0')}`;
      const {rows:[{state}]}=await db.query('select public.contacts_rollout_wake_1182($1,$2) state',[site,evidence]);
      assert.equal(state,index===0?'pending':'current');
      return {site,ms:performance.now()-start};
    }));
    for(let i=0;i<12;i++){
      await db.query("select public.contacts_rollout_wake_1182('worker-0001',$1)",[evidence]);
    }
    assert.equal((await db.query("select count(*)::int n from crm_source_recovery.contacts_rollout_pending_1182")).rows[0].n,0);
    const {rows:[{facts}]}=await db.query(`select sum(source_count)::int facts
      from public.contacts_projection_groups_1091 where location_id like 'worker-%'`);
    assert.equal(facts,6000+419*4+24+600+419);
    const ms=times.slice(1).map(t=>t.ms).sort((a,b)=>a-b);
    console.log(JSON.stringify({sites:420,facts,bootstrapMs:Math.round(bootstrapMs),smallWakeP95Ms:Math.round(ms[Math.ceil(.95*ms.length)-1]),
      measurement:'worker and wake RPC on local PostgreSQL with synthetic witness; includes acquisition, excludes HTTP'}));
  } finally { await pool.end(); }
});
