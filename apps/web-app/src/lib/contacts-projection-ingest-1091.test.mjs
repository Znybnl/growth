import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';

const file=path=>readFile(new URL(`../../../../${path}`,import.meta.url),'utf8');
test('real lead ingestion remains private, resumable and blocked without erasure coverage',async()=>{
  const db=new PGlite();
  try {
    await db.exec(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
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
    await db.exec("update contacts_projection_capture_1091 set enabled=true; update leads set first_name='Prénom modifié' where id='a1'");
    assert.equal(await ingest(),'processed');assert.equal((await sources()).rows[0].first_name,'Prénom modifié');
    await db.exec("update leads set campaign_id='game-b' where id='a1'");
    assert.equal(await ingest(),'processed');assert.equal(await ingest(),'processed');
    const moved=(await db.query("select workspace_id,location_id,source_parent_id from contacts_projection_sources_1091 where source_id='a1'")).rows;
    assert.deepEqual(moved,[{workspace_id:'wb',location_id:'site-b',source_parent_id:'game-b'}]);
    await db.exec('set role service_role');
    await assert.rejects(()=>db.query('select public.contacts_projection_ingest_lead_1091()'),{code:'42501'});
    await db.exec('reset role');
    const rollback=await file('supabase/rollback/20261229230000_contacts_projection_lead_ingest_1091.sql');
    await assert.rejects(()=>db.exec(rollback),/Reconcile and preserve/);await db.exec('rollback');
  } finally {await db.close();}
});
