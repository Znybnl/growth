import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

const migration = path => readFile(new URL(`../../../../supabase/migrations/${path}`, import.meta.url), "utf8");
test("list enforces scope, roles and historical location authorization in the data query", async () => {
  const db = new PGlite({ extensions: { btree_gist } });
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text not null default 'active');
      create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,role text,status text);
      create table merchant_membership_locations(membership_id text,merchant_id text);
      insert into merchant_workspaces values ('wa'),('wb'); insert into merchants values ('a','wa','active'),('b','wa','active'),('x','wb','active');
      insert into merchant_workspace_memberships values ('m','wa','u','manager','active');
      insert into merchant_membership_locations values ('m','a');`);
    for (const name of ["20261219170000_customer_scope_foundation_1022.sql", "20261220170000_crm_contacts_1033.sql", "20261220180000_crm_consent_1033.sql", "20261220210000_contacts_list_1044.sql"]) await db.exec(await migration(name));
    const [{ id: scope }] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id")).rows;
    const [{ id: foreignScope }] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wb','B','B','active',now()) returning id")).rows;
    const [{ id: otherScope }] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A2','A2','active',now()) returning id")).rows;
    await db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now()-interval '1 day')", [scope]);
    await db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'b',now()-interval '1 day')", [otherScope]);
    const [{ id }] = (await db.query("insert into crm_contacts(workspace_id,scope_id,source) values ('wa',$1,'manual') returning id", [scope])).rows;
    const [{ id: point }] = (await db.query("insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ('wa',$1,$2,'email','alice@example.test') returning id", [scope,id])).rows;
    const query = async (user = 'u', workspace = 'wa', location = 'a', scopeId = scope, manage = false, q = '') => (await db.query("select list_crm_contacts_1044($1,$2,$3,$4,$5,'all','all',1,25,$6,null) result", [user,workspace,location,scopeId,q,manage])).rows[0].result;
    assert.equal((await query()).total, 1);
    assert.equal((await query('u','wa','a',scope,false,'alice')).rows[0].email, 'alice@example.test');
    assert.equal((await query('u','wa','a',scope,false,'missing')).total, 0);
    assert.deepEqual([(await query('u','wa','a',foreignScope)).authorized, (await query('u','wa','a',foreignScope)).total], [false, 0]);
    assert.equal((await query('u','wa','a',otherScope)).authorized, false);
    await db.query("insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ('wa',$1,$2,'email','second@example.test')", [scope,id]);
    assert.match((await query('u','wa','a',scope,false,'second')).rows[0].email, /alice@example\.test, second@example\.test/);
    await db.query("select record_crm_consent_1033(gen_random_uuid(),'wa',$1,$2,$3,'opposed','v1','fixture',null,now())", [scope,id,point]);
    assert.equal((await query()).rows[0].marketing, 'opposed');
    const opposed = (await db.query("select list_crm_contacts_1044('u','wa','a',$1,'','manual','opposed',1,25,false,null) result", [scope])).rows[0].result;
    assert.equal(opposed.total, 1);
    const create = async () => (await db.query("select create_crm_contact_1044('u','wa','a',$1,'new@example.test') id", [scope])).rows[0].id;
    assert.equal(await create(), null);
    await db.exec("update merchant_workspace_memberships set role='owner'");
    assert.equal((await query('u','wa','a',scope,true)).authorized, true);
    const created = await create();
    assert.ok(created);
    assert.equal((await db.query("select source from crm_contacts where id=$1", [created])).rows[0].source, 'manual');
    assert.equal((await db.query("select count(*)::int n from crm_consent_events where contact_id=$1", [created])).rows[0].n, 0);
    const secondPage = (await db.query("select list_crm_contacts_1044('u','wa','a',$1,'','all','all',2,1,false,null) result", [scope])).rows[0].result;
    assert.equal(secondPage.total, 2);
    assert.equal(secondPage.rows.length, 1);
    await db.exec("update merchant_workspace_memberships set role='manager'");
    for (const args of [['other'],['u','wb'],['u','wa','x'],['u','wa','a',scope,true]]) assert.equal((await query(...args)).authorized, false);
    await db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from,valid_until) values ('wa',$1,'b',now()-interval '5 days',now()-interval '2 days')", [scope]);
    assert.equal((await query()).authorized, false);
    await db.exec("insert into merchant_membership_locations values ('m','b')");
    assert.equal((await query()).authorized, true);
    for (const role of ['cashier', 'analyst']) {
      await db.query('update merchant_workspace_memberships set role=$1', [role]);
      assert.equal((await query()).authorized, false);
      assert.equal(await create(), null);
    }
    await db.exec("update merchant_workspace_memberships set status='suspended'");
    assert.equal((await query()).authorized, false);
    const rollback = await readFile(new URL('../../../../supabase/rollback/20261220210000_contacts_list_1044.sql', import.meta.url), 'utf8');
    await assert.rejects(() => db.exec(rollback), /Rollback refusé/);
    await db.exec('rollback');
    await db.exec("set role authenticated");
    await assert.rejects(() => query(), { code: '42501' });
  } finally { await db.close(); }
});
