import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';
const file=path=>readFile(new URL(`../../../../${path}`,import.meta.url),'utf8');

test('real event and archive capture queues only source references and remains private',async()=>{
  const db=new PGlite();
  try {
    await db.exec(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
    const metrics=await file('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
    const view=metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];assert.ok(view);await db.exec(view);
    const history=await file('supabase/migrations/20261229190000_contacts_history_read_1091.sql');
    const normalize=history.match(/create function public\.contacts_history_email_1091\(p_value text\)[\s\S]*?end \$body\$;/i)?.[0];assert.ok(normalize);await db.exec(normalize);
    await db.exec('create function public.contacts_history_erasure_unverified_1091() returns boolean language sql as $$ select false $$');
    await db.exec(history.match(/create function public\.contacts_history_lead_visible_1091[\s\S]*?\$\$;/i)[0]);
    await db.exec('create function public.contacts_history_is_projection_1091(uuid) returns boolean language sql as $$ select false $$');
    for (const migration of ['20261229210000_contacts_projection_queue_1091.sql','20261229220000_contacts_projection_storage_1091.sql',
      '20261229230000_contacts_projection_lead_ingest_1091.sql'])
      await db.exec(await file(`supabase/migrations/${migration}`));
    const pre=await file('scripts/precheck-contacts-projection-event-capture-1091.sql');
    const post=await file('scripts/check-contacts-projection-event-capture-1091.sql');
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
    await db.exec(await file('supabase/migrations/20261229270000_contacts_projection_event_capture_1091.sql'));
    assert.ok(Object.values((await db.query(post)).rows[0]).every(Boolean));
    await db.exec("insert into campaign_events values ('fixture-disabled','game-a','a2','game_played','{\"sessionId\":\"session-2\"}','2026-03-01')");
    assert.equal((await db.query('select count(*)::int n from contacts_projection_pending_1091')).rows[0].n,0);
    await db.exec('update contacts_projection_capture_1091 set enabled=true');
    await db.exec("select public.contacts_projection_seed_leads_1091('site-a',null,2)");
    const ingest=async()=>(await db.query('select public.contacts_projection_ingest_lead_1091() result')).rows[0].result;
    assert.equal(await ingest(),'processed');assert.equal(await ingest(),'processed');
    await db.exec("insert into campaign_events values ('fixture-event','game-a',null,'game_played','{\"sessionId\":\"session-2\"}','2026-03-02')");
    const queued=(await db.query('select lead_id,campaign_id,priority from contacts_projection_pending_1091')).rows;
    assert.deepEqual(queued,[{lead_id:'a2',campaign_id:'game-a',priority:0}]);assert.ok(!JSON.stringify(queued).includes('session-2'));
    assert.equal(await ingest(),'processed');
    await db.exec("update campaign_events set metadata='{\"sessionId\":\"other-session\"}' where id='fixture-event'");
    assert.deepEqual((await db.query('select lead_id from contacts_projection_pending_1091')).rows,[{lead_id:'a2'}]);assert.equal(await ingest(),'processed');
    await db.exec("insert into archived_leads values ('a2')");assert.equal(await ingest(),'processed');
    assert.equal((await db.query("select count(*)::int n from contacts_projection_sources_1091 where source_id='a2'")).rows[0].n,0);
    assert.equal((await db.query("select source_count::int n from contacts_projection_groups_1091 where location_id='site-a'")).rows[0].n,1);
    await db.exec("delete from archived_leads where id='a2'");assert.equal(await ingest(),'processed');
    assert.equal((await db.query("select source_count::int n from contacts_projection_groups_1091 where location_id='site-a'")).rows[0].n,2);
    await db.exec('set role service_role');await assert.rejects(()=>db.query("select public.contacts_projection_enqueue_archived_source_1091('a2')"),{code:'42501'});await db.exec('reset role');
    const rollback=await file('supabase/rollback/20261229270000_contacts_projection_event_capture_1091.sql');
    await assert.rejects(()=>db.exec(rollback),/Stop capture and reconcile/);await db.exec('rollback');
    await db.exec('update contacts_projection_capture_1091 set enabled=false');await db.exec(rollback);
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
  } finally {await db.close();}
});
