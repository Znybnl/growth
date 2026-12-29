import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';

const file=path=>readFile(new URL(`../../../../${path}`,import.meta.url),'utf8');
test('real lead ingestion remains private, resumable and blocked without erasure coverage',async()=>{
  const db=new PGlite();
  try {
    await db.exec(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
    const metrics=await file('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
    const view=metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];
    assert.ok(view);await db.exec(view);
    const history=await file('supabase/migrations/20261229190000_contacts_history_read_1091.sql');
    const normalization=history.match(/create function public\.contacts_history_email_1091\(p_value text\)[\s\S]*?end \$body\$;/i)?.[0];
    assert.ok(normalization);await db.exec(normalization);
    // Explicit isolated adapter: not a production proof of erasure coverage.
    await db.exec('create function public.contacts_history_erasure_unverified_1091() returns boolean language sql as $$ select true $$');
    await db.exec(await file('supabase/migrations/20261229210000_contacts_projection_queue_1091.sql'));
    await db.exec(await file('supabase/migrations/20261229220000_contacts_projection_storage_1091.sql'));
    await db.exec(await file('supabase/migrations/20261229230000_contacts_projection_lead_ingest_1091.sql'));
    const seed=async(cursor,limit)=>(await db.query('select public.contacts_projection_seed_leads_1091($1,$2,$3) result',['site-a',cursor,limit])).rows[0].result;
    const ingest=async()=>(await db.query('select public.contacts_projection_ingest_lead_1091() result')).rows[0].result;
    assert.equal((await seed(null,2)).status,'blocked');assert.equal(await ingest(),'blocked');
    await db.exec('create or replace function public.contacts_history_erasure_unverified_1091() returns boolean language sql as $$ select false $$');
    assert.deepEqual(await seed(null,2),{status:'seeded',count:2,cursor:'a2'});
    assert.deepEqual(await seed(null,2),{status:'seeded',count:2,cursor:'a2'});
    assert.equal((await db.query('select count(*)::int n from contacts_projection_pending_1091')).rows[0].n,2);
    assert.equal(await ingest(),'processed');assert.equal(await ingest(),'processed');assert.equal(await ingest(),'idle');
    const sources=()=>db.query("select source_id,group_key,first_name,source_parent_id from contacts_projection_sources_1091 order by source_id");
    assert.deepEqual((await sources()).rows.map(x=>x.source_id),['a1','a2']);
    assert.equal((await sources()).rows[0].group_key,(await sources()).rows[1].group_key);
    const groups=()=>db.query('select workspace_id,location_id,source_count::int n,participation_count::int plays,prize_count::int prizes from contacts_projection_groups_1091 order by workspace_id,location_id');
    assert.deepEqual((await groups()).rows,[{workspace_id:'wa',location_id:'site-a',n:2,plays:2,prizes:1}]);
    await db.exec(await file('supabase/migrations/20261229240000_contacts_projection_reader_1091.sql'));
    const projected=async(user,workspace,site,q='')=>(await db.query('select public.contacts_projection_list_1091($1,$2,$3,$4,1,25) result',[user,workspace,site,q])).rows[0].result;
    assert.equal((await projected('user-a','wa','site-a')).ready,false);
    assert.equal((await projected('user-a','wa','site-a')).total,0);
    // Test adapter only: intentionally cannot prove readiness in production.
    await db.exec('create or replace function public.contacts_projection_readiness_1091(p_workspace text,p_location text) returns boolean language sql stable as $$ select true $$');
    assert.equal((await projected('user-a','wa','site-a')).ready,false);
    await db.exec('update contacts_projection_capture_1091 set enabled=true');
    const read=await projected('user-a','wa','site-a','Jean-Pierre');
    assert.equal(read.ready,true);assert.equal(read.total,1);assert.equal(read.rows[0].firstName,'Jean');
    assert.equal(read.rows[0].sources,2);assert.equal(read.rows[0].participations,2);
    assert.equal(read.crmIncomplete,true);assert.equal(read.loyaltyIncomplete,true);
    assert.equal((await projected('user-a','wa','site-b')).authorized,false);
    assert.equal((await projected('user-b','wb','site-a')).total,0);
    await db.exec("update contacts_projection_capture_1091 set enabled=false; update leads set first_name='Modification non capturée' where id='a1'; update contacts_projection_capture_1091 set enabled=true");
    assert.equal((await projected('user-a','wa','site-a')).ready,false);
    await db.exec("update contacts_projection_capture_1091 set enabled=false; update leads set first_name='Jean-Pierre' where id='a1'; update contacts_projection_capture_1091 set enabled=true");
    assert.equal((await projected('user-a','wa','site-a')).ready,true);
    await db.exec("update campaigns set merchant_id='site-b' where id='game-a'");
    assert.equal((await projected('user-a','wa','site-a')).ready,false);
    await db.exec("update campaigns set merchant_id='site-a' where id='game-a'");
    await db.exec("insert into archived_leads values ('a1')");
    assert.equal((await projected('user-a','wa','site-a')).ready,false);
    assert.equal((await projected('user-a','wa','site-a')).total,0);
    await db.exec("delete from archived_leads where id='a1'");
    await db.exec('set role anon');await assert.rejects(()=>projected('user-a','wa','site-a'),{code:'42501'});await db.exec('reset role');
    await db.exec(await file('supabase/rollback/20261229240000_contacts_projection_reader_1091.sql'));
    await db.exec("update contacts_projection_capture_1091 set enabled=true; update leads set first_name='Prénom modifié' where id='a1'");
    await db.exec("insert into contacts_projection_sources_1091(workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at) select workspace_id,location_id,'crm','synthetic-crm',group_key,1,source_at from contacts_projection_sources_1091 where source_id='a1'");
    await assert.rejects(()=>ingest(),/Mixed projection group is not implemented/);
    assert.equal((await db.query('select count(*)::int n from contacts_projection_pending_1091')).rows[0].n,1);
    await db.exec("delete from contacts_projection_sources_1091 where source_id='synthetic-crm'");
    assert.equal(await ingest(),'processed');assert.equal((await sources()).rows[0].first_name,'Prénom modifié');
    await db.exec("update leads set campaign_id='game-b' where id='a1'");
    assert.equal(await ingest(),'processed');assert.equal(await ingest(),'processed');
    const moved=(await db.query("select workspace_id,location_id,source_parent_id from contacts_projection_sources_1091 where source_id='a1'")).rows;
    assert.deepEqual(moved,[{workspace_id:'wb',location_id:'site-b',source_parent_id:'game-b'}]);
    assert.deepEqual((await groups()).rows.map(({workspace_id,location_id,n})=>({workspace_id,location_id,n})),[{workspace_id:'wa',location_id:'site-a',n:1},{workspace_id:'wb',location_id:'site-b',n:1}]);
    await db.exec('set role service_role');
    await assert.rejects(()=>db.query('select public.contacts_projection_ingest_lead_1091()'),{code:'42501'});
    await db.exec('reset role');
    const rollback=await file('supabase/rollback/20261229230000_contacts_projection_lead_ingest_1091.sql');
    await assert.rejects(()=>db.exec(rollback),/Reconcile and preserve/);await db.exec('rollback');
  } finally {await db.close();}
});

test('benchmark bulk fixture uses the real indexed reader with a synthetic readiness adapter',async()=>{
  const db=new PGlite();
  try {
    await db.exec(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
    const metrics=await file('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
    const view=metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];
    assert.ok(view);await db.exec(view);
    const history=await file('supabase/migrations/20261229190000_contacts_history_read_1091.sql');
    const normalize=history.match(/create function public\.contacts_history_email_1091\(p_value text\)[\s\S]*?end \$body\$;/i)?.[0];
    assert.ok(normalize);await db.exec(normalize);
    await db.exec('create function public.contacts_history_erasure_unverified_1091() returns boolean language sql as $$ select false $$');
    for (const migration of ['20261229210000_contacts_projection_queue_1091.sql','20261229220000_contacts_projection_storage_1091.sql',
      '20261229230000_contacts_projection_lead_ingest_1091.sql','20261229240000_contacts_projection_reader_1091.sql'])
      await db.exec(await file(`supabase/migrations/${migration}`));
    await db.exec("insert into leads(id,campaign_id,first_name,email,created_at,status) select 'bench-'||n,'game-a','Nom synthétique','synthetic-'||(n/10)||'@example.test','2026-01-01','lost' from generate_series(0,99) n");
    await db.exec('update contacts_projection_capture_1091 set enabled=true');
    await db.exec('create or replace function public.contacts_projection_readiness_1091(p_workspace text,p_location text) returns boolean language sql stable as $$ select true $$');
    const benchmark=await file('apps/web-app/scripts/contacts-performance-1091-ci.mjs');
    const populate=benchmark.match(/await query\(`(insert into contacts_projection_sources_1091[\s\S]*?analyze contacts_projection_groups_1091;)`\);/)?.[1];
    assert.ok(populate);await db.exec(populate);
    const list=async q=>(await db.query('select public.contacts_projection_list_1091($1,$2,$3,$4,1,25) result',['user-a','wa','site-a',q])).rows[0].result;
    const result=await list('');assert.equal(result.ready,true);assert.equal(result.total,13);
    const oldName=await list('Jean-Pierre');assert.equal(oldName.total,1);assert.equal(oldName.rows[0].firstName,'Jean');
  } finally {await db.close();}
});

test('bounded production-table wake checkpoints initialization and resumes after interruption',async()=>{
  const db=new PGlite();
  try {
    await db.exec(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
    const metrics=await file('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
    const view=metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];
    assert.ok(view);await db.exec(view);
    const history=await file('supabase/migrations/20261229190000_contacts_history_read_1091.sql');
    const normalize=history.match(/create function public\.contacts_history_email_1091\(p_value text\)[\s\S]*?end \$body\$;/i)?.[0];
    assert.ok(normalize);await db.exec(normalize);
    await db.exec('create function public.contacts_history_erasure_unverified_1091() returns boolean language sql as $$ select true $$');
    for (const migration of ['20261229210000_contacts_projection_queue_1091.sql','20261229220000_contacts_projection_storage_1091.sql',
      '20261229230000_contacts_projection_lead_ingest_1091.sql','20261229260000_contacts_projection_wake_1091.sql'])
      await db.exec(await file(`supabase/migrations/${migration}`));
    const tick=async()=>(await db.query("select public.contacts_projection_tick_1091('site-a',2,1) result")).rows[0].result;
    assert.deepEqual(await tick(),{status:'blocked'});
    await db.exec('create or replace function public.contacts_history_erasure_unverified_1091() returns boolean language sql as $$ select false $$');
    assert.deepEqual(await tick(),{status:'disabled'});
    await db.exec('update contacts_projection_capture_1091 set enabled=true');
    await db.exec('begin');assert.deepEqual(await tick(),{status:'progress',seeded:2,processed:1});await db.exec('rollback');
    assert.equal((await db.query('select count(*)::int n from contacts_projection_bootstrap_1091')).rows[0].n,0);
    assert.deepEqual(await tick(),{status:'progress',seeded:2,processed:1});
    await db.exec("update leads set first_name='Priorité fictive' where id='a1'");
    const recover=async()=>(await db.query('select public.contacts_projection_recover_1091(2,1) result')).rows[0].result;
    assert.deepEqual(await recover(),{status:'progress',seeded:2,processed:1});
    assert.equal((await db.query("select first_name from contacts_projection_sources_1091 where source_id='a1'")).rows[0].first_name,'Priorité fictive');
    assert.deepEqual(await tick(),{status:'progress',seeded:0,processed:1});
    assert.deepEqual(await tick(),{status:'progress',seeded:0,processed:1});
    assert.deepEqual(await tick(),{status:'progress',seeded:0,processed:1});
    assert.deepEqual(await tick(),{status:'progress',seeded:0,processed:0});
    assert.deepEqual(await recover(),{status:'idle'});
    assert.equal((await db.query("select scan_complete from contacts_projection_bootstrap_1091 where location_id='site-a'")).rows[0].scan_complete,true);
    assert.equal((await db.query("select count(*)::int n from contacts_projection_sources_1091 where location_id='site-a'")).rows[0].n,4);
    await db.exec("update leads set first_name='Modification fictive' where id='a1'");
    assert.deepEqual(await tick(),{status:'progress',seeded:0,processed:1});
    assert.equal((await db.query("select first_name from contacts_projection_sources_1091 where source_id='a1'")).rows[0].first_name,'Modification fictive');
    await db.exec('set role anon');await assert.rejects(()=>tick(),{code:'42501'});await db.exec('reset role');
    const rollback=await file('supabase/rollback/20261229260000_contacts_projection_wake_1091.sql');
    await assert.rejects(()=>db.exec(rollback),/Preserve projection checkpoints/);await db.exec('rollback');
  } finally {await db.close();}
});
