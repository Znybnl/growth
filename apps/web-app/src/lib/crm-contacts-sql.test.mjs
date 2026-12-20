import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';

const file = path => new URL(`../../../../${path}`, import.meta.url);
test('CRM contacts: composite isolation, privileges and safe rollback', async () => {
  const db = new PGlite({ extensions: { btree_gist } });
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));
      insert into merchant_workspaces values ('wa'),('wb');`);
    await db.exec(await readFile(file('supabase/migrations/20261219170000_customer_scope_foundation_1022.sql'), 'utf8'));
    await db.exec(await readFile(file('supabase/migrations/20261220170000_crm_contacts_1033.sql'), 'utf8'));
    await db.exec(await readFile(file('scripts/check-crm-contacts-1033.sql'), 'utf8'));
    const scopes = (await db.query(`insert into customer_scopes(workspace_id,display_name,legal_controller_label)
      values ('wa','A','A'),('wa','A2','A2'),('wb','B','B') returning id,workspace_id`)).rows;
    const [a,a2,b] = scopes.map(row => row.id);
    await assert.rejects(() => db.query("insert into crm_contacts(workspace_id,scope_id) values ('wa',$1)",[b]), {code:'23503'});
    const [{id: contact}] = (await db.query("insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id",[a])).rows;
    for (const [workspace, scope] of [['wa',a2],['wb',b]]) {
      await assert.rejects(() => db.query("insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ($1,$2,$3,'email','x@example.test')",[workspace,scope,contact]), {code:'23503'});
    }
    await assert.rejects(() => db.query("insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ('wa',$1,$2,'email','  ')",[a,contact]), {code:'23514'});
    await db.query("insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ('wa',$1,$2,'email','x@example.test')",[a,contact]);
    const [{id: other}] = (await db.query("insert into crm_contacts(workspace_id,scope_id) values ('wa',$1) returning id",[a2])).rows;
    await db.query("insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ('wa',$1,$2,'email','x@example.test')",[a2,other]);
    assert.equal((await db.query('select count(*)::int n from crm_contacts')).rows[0].n,2);
    for (const role of ['anon','authenticated']) {
      await db.exec(`set role ${role}`);
      for (const table of ['crm_contacts','crm_contact_points']) {
        for (const sql of [`select * from ${table}`,`delete from ${table}`,`update ${table} set id=id`]) await assert.rejects(() => db.query(sql),{code:'42501'});
      }
      await assert.rejects(() => db.query("insert into crm_contacts(workspace_id,scope_id) values ('wa',$1)",[a]),{code:'42501'});
      await assert.rejects(() => db.query("insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values ('wa',$1,$2,'email','x@example.test')",[a,contact]),{code:'42501'});
      await db.exec('reset role');
    }
    const rows = (await db.query("select c.relrowsecurity,has_table_privilege('service_role',c.oid,'select') s,exists(select 1 from aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a where a.grantee=0) p from pg_class c where c.relname in ('crm_contacts','crm_contact_points')")).rows;
    assert.equal(rows.length,2);
    for (const row of rows) assert.deepEqual([row.relrowsecurity,row.s,row.p],[true,true,false]);
    await db.exec('set role service_role');
    assert.equal((await db.query('select count(*)::int n from crm_contact_points')).rows[0].n,2);
    await db.exec('reset role');
    const rollback = await readFile(file('supabase/rollback/20261220170000_crm_contacts_1033.sql'),'utf8');
    await assert.rejects(() => db.exec(rollback),/Rollback refusé/);
    await db.exec('rollback');
    await db.exec('delete from crm_contact_points; delete from crm_contacts');
    await db.exec(rollback);
    assert.equal((await db.query("select to_regclass('public.crm_contacts') name")).rows[0].name,null);
  } finally { await db.close(); }
});
