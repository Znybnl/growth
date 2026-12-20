import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';

const file = path => new URL(`../../../../${path}`, import.meta.url);
test('consent: tenant isolation, evidence, replay, opposition, ACL and rollback', async () => {
  const db = new PGlite({ extensions: { btree_gist } });
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));
      insert into merchant_workspaces values ('wa'),('wb');`);
    for (const migration of ['20261219170000_customer_scope_foundation_1022.sql','20261220170000_crm_contacts_1033.sql'])
      await db.exec(await readFile(file(`supabase/migrations/${migration}`),'utf8'));
    await db.exec(await readFile(file('scripts/precheck-crm-consent-1033.sql'),'utf8'));
    await db.exec(await readFile(file('supabase/migrations/20261220180000_crm_consent_1033.sql'),'utf8'));
    await db.exec(await readFile(file('scripts/check-crm-consent-1033.sql'),'utf8'));
    const [{id: a},{id: b},{id: a2}] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label) values ('wa','A','A'),('wb','B','B'),('wa','A2','A2') returning id")).rows;
    const [{id: contact}] = (await db.query("insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id",[a])).rows;
    const [{id: point}] = (await db.query("insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ('wa',$1,$2,'email','x@example.test') returning id",[a,contact])).rows;
    const id = '00000000-0000-4000-8000-000000000001';
    const args = [id,'wa',a,contact,point,'granted','v1','form','proof-1','2026-01-01T00:00:00Z'];
    const call = 'select record_crm_consent_1033($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)';
    await assert.rejects(() => db.query(call,[...args.slice(0,8),null,args[9]]),{code:'23514'});
    await assert.rejects(() => db.query(call,[id,'wb',b,contact,point,...args.slice(5)]),{code:'23503'});
    await assert.rejects(() => db.query(call,[id,'wa',a2,contact,point,...args.slice(5)]),{code:'23503'});
    for (const role of ['anon','authenticated']) {
      await db.exec(`set role ${role}`);
      await assert.rejects(() => db.query(call,args),{code:'42501'});
      await assert.rejects(() => db.query('select * from crm_consent_events'),{code:'42501'});
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    await assert.rejects(() => db.query("select nextval('crm_consent_events_event_sequence_seq')"),{code:'42501'});
    await db.query(call,args);
    await db.query(call,args);
    await assert.rejects(() => db.query("update crm_contact_points set value='new@example.test' where id=$1",[point]),{code:'23514'});
    const [{id: replacement}] = (await db.query("insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ('wa',$1,$2,'email','new@example.test') returning id",[a,contact])).rows;
    assert.equal((await db.query('select count(*)::int n from crm_consent_preferences where contact_point_id=$1',[replacement])).rows[0].n,0);
    await assert.rejects(() => db.query("update crm_contact_points set value='other@example.test' where id=$1",[replacement]),{code:'23514'});
    await assert.rejects(() => db.query(call,[...args.slice(0,5),'refused',...args.slice(6)]),{code:'23505'});
    await assert.rejects(() => db.query('delete from crm_consent_events'),{code:'42501'});
    await assert.rejects(() => db.query('update crm_consent_events set action=action'),{code:'42501'});
    await db.query(call,['00000000-0000-4000-8000-000000000002',...args.slice(1,5),'opposed','v1','form',null,'2026-01-02T00:00:00Z']);
    await db.query(call,['00000000-0000-4000-8000-000000000003',...args.slice(1,5),'granted','v1','form','proof-2','2026-01-03T00:00:00Z']);
    assert.deepEqual((await db.query('select latest_action,has_opposition from crm_consent_preferences')).rows,[{latest_action:'granted',has_opposition:true}]);
    assert.equal((await db.query('select count(*)::int n from crm_consent_events')).rows[0].n,3);
    await db.query(call,['00000000-0000-4000-8000-000000000004',...args.slice(1,5),'withdrawn','v1','form',null,'2026-01-04T00:00:00Z']);
    assert.deepEqual((await db.query('select latest_action,has_opposition from crm_consent_preferences')).rows,[{latest_action:'withdrawn',has_opposition:true}]);
    await db.query(call,['00000000-0000-4000-8000-000000000005',...args.slice(1,5),'refused','v1','form',null,'2025-12-01T00:00:00Z']);
    assert.deepEqual((await db.query('select latest_action,has_opposition from crm_consent_preferences')).rows,[{latest_action:'withdrawn',has_opposition:true}]);
    await db.query(call,['00000000-0000-4000-8000-000000000006','wa',a,contact,replacement,'granted','v1','form','new-proof','2026-01-05T00:00:00Z']);
    assert.deepEqual((await db.query('select latest_action,has_opposition from crm_consent_preferences where contact_point_id=$1',[replacement])).rows,[{latest_action:'granted',has_opposition:true}]);
    await db.exec('reset role');
    const rollback = await readFile(file('supabase/rollback/20261220180000_crm_consent_1033.sql'),'utf8');
    await assert.rejects(() => db.exec(rollback),/Rollback refusé/);
    await db.exec('rollback');
    await db.exec('delete from crm_consent_events');
    await db.exec(rollback);
    assert.equal((await db.query("select to_regclass('public.crm_consent_events') n")).rows[0].n,null);
  } finally { await db.close(); }
});
