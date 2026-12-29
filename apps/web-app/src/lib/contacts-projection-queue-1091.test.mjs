import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';

test('capture inactive par défaut, sans données personnelles et retour arrière protégé', async () => {
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role; create table public.leads(id text primary key, campaign_id text not null, email text, first_name text)');
    const migration = await readFile(new URL('../../../../supabase/migrations/20261229210000_contacts_projection_queue_1091.sql', import.meta.url), 'utf8');
    const rollback = await readFile(new URL('../../../../supabase/rollback/20261229210000_contacts_projection_queue_1091.sql', import.meta.url), 'utf8');
    await db.exec(migration);
    await db.exec("insert into leads values ('a','game-a','fictif@example.test','Fictif')");
    assert.equal((await db.query('select count(*)::int n from contacts_projection_pending_1091')).rows[0].n,0);
    await db.exec('update contacts_projection_capture_1091 set enabled=true');
    await db.exec("insert into leads values ('b','game-b','second@example.test','Second')");
    assert.equal((await db.query("select revision::int r from contacts_projection_pending_1091 where lead_id='b'")).rows[0].r,1);
    await db.exec("delete from leads where id='b'; delete from contacts_projection_pending_1091 where lead_id='b'");
    await db.exec("update leads set first_name='Autre' where id='a'");
    await db.exec("update leads set email='autre@example.test' where id='a'");
    assert.deepEqual((await db.query('select lead_id,campaign_id,revision::int from contacts_projection_pending_1091')).rows,
      [{lead_id:'a',campaign_id:'game-a',revision:2}]);
    await db.exec("update leads set campaign_id='game-b' where id='a'");
    assert.deepEqual((await db.query('select campaign_id,revision::int from contacts_projection_pending_1091 order by campaign_id')).rows,
      [{campaign_id:'game-a',revision:3},{campaign_id:'game-b',revision:1}]);
    await db.exec("delete from leads where id='a'");
    assert.equal((await db.query("select revision::int r from contacts_projection_pending_1091 where campaign_id='game-b'")).rows[0].r,2);
    const columns=(await db.query("select column_name from information_schema.columns where table_schema='public' and table_name='contacts_projection_pending_1091'")).rows.map(r=>r.column_name);
    assert.deepEqual(columns.sort(),['campaign_id','lead_id','queued_at','revision']);
    await db.exec('set role service_role');
    await assert.rejects(()=>db.query('select * from public.contacts_projection_pending_1091'),{code:'42501'});
    await db.exec('reset role');
    await assert.rejects(()=>db.exec(rollback),/Stop capture and reconcile/);
    await db.exec('rollback');
    await db.exec('update contacts_projection_capture_1091 set enabled=false');
    await assert.rejects(()=>db.exec(rollback),/Stop capture and reconcile/);
    await db.exec('rollback');
    await db.exec('delete from contacts_projection_pending_1091');
    await db.exec(rollback);
    assert.equal((await db.query("select to_regclass('public.contacts_projection_pending_1091') is null ok")).rows[0].ok,true);
  } finally { await db.close(); }
});
