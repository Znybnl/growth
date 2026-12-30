import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';
const file=path=>readFile(new URL(`../../../../${path}`,import.meta.url),'utf8');

test('capture gaps and game moves invalidate checkpoints and reconcile authoritative sources',async()=>{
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
      '20261229230000_contacts_projection_lead_ingest_1091.sql','20261229240000_contacts_projection_reader_1091.sql',
      '20261229260000_contacts_projection_wake_1091.sql','20261229270000_contacts_projection_event_capture_1091.sql']) await db.exec(await file(`supabase/migrations/${migration}`));
    const pre=await file('scripts/precheck-contacts-projection-reconcile-1091.sql'),post=await file('scripts/check-contacts-projection-reconcile-1091.sql');
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
    await db.exec(await file('supabase/migrations/20261229280000_contacts_projection_reconcile_1091.sql'));
    assert.ok(Object.values((await db.query(post)).rows[0]).every(Boolean));
    await db.exec('create or replace function public.contacts_projection_readiness_1091(p_workspace text,p_location text) returns boolean language sql stable as $$ select true $$');
    await db.exec('update contacts_projection_capture_1091 set enabled=true');
    const tick=async site=>(await db.query('select public.contacts_projection_tick_1091($1,100,50) result',[site])).rows[0].result;
    assert.deepEqual(await tick('site-a'),{status:'progress',seeded:4,processed:4});
    const read=async(site='site-a',user='user-a',workspace='wa')=>(await db.query('select public.contacts_projection_list_1091($1,$2,$3,$4,1,25) result',[user,workspace,site,''])).rows[0].result;
    assert.equal((await read()).ready,true);
    await db.exec("update contacts_projection_capture_1091 set enabled=false; update leads set first_name='Modification fictive' where id='a1'; delete from leads where id='a2'; insert into leads(id,campaign_id,first_name,email,created_at,status) values ('a5','game-a','Nouveau','new@example.test','2026-03-01','lost'); update contacts_projection_capture_1091 set enabled=true");
    assert.equal((await read()).ready,false);
    assert.deepEqual(await tick('site-a'),{status:'progress',seeded:4,processed:5});
    assert.equal((await read()).ready,true);
    assert.equal((await db.query("select first_name from contacts_projection_sources_1091 where source_id='a1'")).rows[0].first_name,'Modification fictive');
    assert.equal((await db.query("select count(*)::int n from contacts_projection_sources_1091 where source_id='a2'")).rows[0].n,0);
    assert.equal((await db.query("select count(*)::int n from contacts_projection_sources_1091 where source_id='a5'")).rows[0].n,1);
    await db.exec("insert into contacts_projection_bootstrap_1091(workspace_id,location_id,scan_complete) values ('wb','site-b',true); update campaigns set merchant_id='site-b' where id='game-a'");
    assert.deepEqual((await db.query("select scan_complete from contacts_projection_bootstrap_1091 order by location_id")).rows.map(x=>x.scan_complete),[false,false]);
    assert.equal((await read()).ready,false);assert.equal((await read('site-b','user-b','wb')).ready,false);
    await tick('site-a');await tick('site-b');
    assert.equal((await read()).ready,true);assert.equal((await read()).total,0);
    assert.equal((await read('site-b','user-b','wb')).ready,true);
    assert.equal((await db.query("select count(*)::int n from contacts_projection_sources_1091 where location_id='site-a'")).rows[0].n,0);
    await db.exec('update contacts_projection_capture_1091 set enabled=false');
    await db.exec(await file('supabase/rollback/20261229280000_contacts_projection_reconcile_1091.sql'));
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
  } finally {await db.close();}
});
