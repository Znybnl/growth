import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const migration = '20270102010000_contacts_rollout_scheduler_1182.sql';
const sql = folder => readFile(new URL(`../../../../supabase/${folder}/${migration}`, import.meta.url), 'utf8');

test('rollout Contacts: suspension, site isolation and bounded batches without Fidélité', async () => {
  const db=new PGlite('memory://');
  const claim=async limit=>(await db.query('select * from public.contacts_rollout_claim_1182($1)',[limit])).rows;
  const complete=async (work,more,workspace=work.workspace_id,location=work.location_id)=>(await db.query(
    'select public.contacts_rollout_finish_1182($1,$2,$3,true,$4) done',
    [workspace,location,work.lease_id,more])).rows[0].done;
  const mode=value=>db.query('update crm_source_recovery.contacts_rollout_control_1182 set mode=$1',[value]);
  const discover=async limit=>(await db.query('select public.contacts_rollout_discover_1182($1) n',[limit])).rows[0].n;
  try {
    await db.exec(`create schema crm_source_recovery;
      create role anon; create role authenticated; create role service_role;
      create table public.merchants(workspace_id text,id text primary key,location_status text);
      insert into public.merchants
        select 'ws-'||(n%140),'site-'||lpad(n::text,4,'0'), 'active' from generate_series(1,420) n;
      insert into public.merchants values ('ws-archive','site-archived','archived');`);
    await db.exec(await sql('migrations'));
    assert.equal(await discover(50),0);
    assert.deepEqual(await claim(20),[]);
    assert.equal((await db.query('select count(*)::int n from crm_source_recovery.contacts_rollout_work_1182')).rows[0].n,0);
    assert.equal((await db.query("select has_function_privilege('authenticated','public.contacts_rollout_claim_1182(integer)','execute') ok")).rows[0].ok,false);
    assert.equal((await db.query("select has_table_privilege('service_role','crm_source_recovery.contacts_rollout_work_1182','select') ok")).rows[0].ok,false);

    await mode('batch');
    const selectBatch=async ()=>(await db.query('select public.contacts_rollout_select_sites_1182($1) n',
      [['site-0001','site-0141','site-archived','site-missing']])).rows[0].n;
    assert.equal(await selectBatch(),2);
    assert.equal(await selectBatch(),0);
    const first=await claim(20);
    assert.deepEqual(first.map(row=>row.location_id).sort(),['site-0001','site-0141']);
    assert.ok(first.every(row=>row.bootstrap));
    assert.deepEqual(await claim(20),[]);
    assert.equal(await complete(first[0],true,'ws-outsider'),false);
    assert.equal(await complete(first[0],true,first[1].workspace_id,first[1].location_id),false);

    await mode('off');
    assert.equal(await complete(first[0],true),false);
    assert.deepEqual(await claim(20),[]);
    await mode('all');
    assert.equal(await discover(201),0);
    const batches=[];
    for (let i=0;i<5;i++) batches.push(await discover(100));
    assert.deepEqual(batches,[100,100,100,100,20]);
    assert.equal((await db.query('select count(*)::int n from crm_source_recovery.contacts_rollout_work_1182')).rows[0].n,420);

    await db.exec("insert into public.merchants values ('ws-new','site-new','active')");
    const newSite=(await db.query("select bootstrapped_at from crm_source_recovery.contacts_rollout_work_1182 where location_id='site-new'")).rows;
    assert.deepEqual(newSite,[{bootstrapped_at:null}]);

    // Simulate bounded chunks with a hot site always asking for more.
    // The test clock advances by setting synthetic job deadlines in the fixture.
    await db.exec("update crm_source_recovery.contacts_rollout_work_1182 set available_at=statement_timestamp()-interval '2 seconds'");
    const visited=new Set();
    for(let i=0;i<21;i++){
      const work=await claim(20);
      assert.equal(work.length,20);
      for(const row of work){
        assert.ok(!visited.has(row.location_id));
        visited.add(row.location_id);
        assert.equal(await complete(row,row.location_id==='site-0001'),true);
        assert.equal(await complete(row,true),false);
      }
    }
    assert.equal(visited.size,420);
    assert.deepEqual(await claim(21),[]);
    const remaining=await claim(1);
    assert.equal(remaining.length,1);
    assert.ok(!visited.has(remaining[0].location_id));
    // Expiration reopens the job, but the expired worker can no longer finish it.
    await db.query("update crm_source_recovery.contacts_rollout_work_1182 set available_at=statement_timestamp()-interval '2 seconds' where lease_id=$1", [remaining[0].lease_id]);
    assert.equal(await complete(remaining[0],false),false);
    const [reclaimed]=await claim(1);
    assert.equal(reclaimed.location_id,remaining[0].location_id);
    assert.notEqual(reclaimed.lease_id,remaining[0].lease_id);
    assert.equal(await complete(reclaimed,false),true);

    await db.exec("update public.merchants set workspace_id='ws-moved' where id='site-new'");
    const moved=(await db.query("select workspace_id,bootstrapped_at from crm_source_recovery.contacts_rollout_work_1182 where location_id='site-new'")).rows;
    assert.deepEqual(moved,[{workspace_id:'ws-moved',bootstrapped_at:null}]);

    await mode('batch');
    await db.exec("update crm_source_recovery.contacts_rollout_work_1182 set available_at=statement_timestamp()-interval '2 seconds'");
    assert.deepEqual((await claim(20)).map(row=>row.location_id).sort(),['site-0001','site-0141']);
    await mode('off');
    const rollback=await sql('rollback');
    await assert.rejects(db.exec(rollback),/fin des baux/);
    await db.exec("rollback; update crm_source_recovery.contacts_rollout_work_1182 set available_at=statement_timestamp()-interval '2 seconds';");
    await db.exec(rollback);
    assert.equal((await db.query("select to_regclass('crm_source_recovery.contacts_rollout_control_1182') t")).rows[0].t,null);
  } finally { await db.close(); }
});

test('native PostgreSQL: concurrent leases skip a locked large establishment', {
  skip: process.env.OKADO_CONTACTS_ROLLOUT_PG_TEST !== 'true',
}, async()=>{
  const {realpathSync}=await import('node:fs');
  const {default:pg}=await import('pg');
  const port=Number(process.env.PGPORT);
  const expected=process.env.P103_TEST_DATA_DIRECTORY;
  const database='okado_contacts_rollout_ci';
  assert.ok(expected && Number.isInteger(port) && port>1024 && port<65536);
  const pool=new pg.Pool({host:'127.0.0.1',port,database,user:'postgres',max:16,connectionTimeoutMillis:1500});
  let locked;
  try {
    const {rows:[identity]}=await pool.query("select current_database() name,current_setting('data_directory') dir");
    assert.equal(identity.name,database);
    assert.equal(realpathSync.native(identity.dir),realpathSync.native(expected));
    const {rows:[{n}]}=await pool.query("select count(*)::int n from pg_tables where schemaname='public'");
    assert.equal(n,0);
    await pool.query(`do $$ begin
      if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if;
      if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
      if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role; end if;
    end $$;
    create schema crm_source_recovery;
    create table public.merchants(workspace_id text,id text primary key,location_status text);
    insert into public.merchants
      select 'work-'||(n%140),'site-'||lpad(n::text,4,'0'), 'active' from generate_series(1,420) n;`);
    await pool.query(await sql('migrations'));
    await pool.query("update crm_source_recovery.contacts_rollout_control_1182 set mode='all'");
    for(let i=0;i<5;i++) await pool.query('select public.contacts_rollout_discover_1182(100)');
    locked=await pool.connect();
    await locked.query("begin; select 1 from crm_source_recovery.contacts_rollout_work_1182 where location_id='site-0001' for update");
    const start=performance.now();
    const results=await Promise.all(Array.from({length:12},async()=>{
      const before=performance.now();
      const {rows}=await pool.query('select * from public.contacts_rollout_claim_1182(20)');
      return {elapsed:performance.now()-before,rows};
    }));
    const sites=results.flatMap(entry=>entry.rows.map(lease=>lease.location_id));
    assert.equal(sites.length,240);
    assert.equal(new Set(sites).size,240);
    assert.ok(!sites.includes('site-0001'));
    const times=results.map(entry=>entry.elapsed).sort((a,b)=>a-b);
    console.log(JSON.stringify({
      sites:420,workers:12,leases:sites.length,lockedSiteExcluded:true,
      elapsedMs:Math.round(performance.now()-start),p95Ms:Math.round(times.at(-1)),
      measurement:'lease admission only; no source processing or HTTP',
    }));
  } finally {
    if(locked){
      await locked.query('rollback');
      locked.release();
    }
    await pool.end();
  }
});
