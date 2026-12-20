import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

const migration = new URL("../../../../supabase/migrations/20261219170000_customer_scope_foundation_1022.sql", import.meta.url);
const rollback = new URL("../../../../supabase/rollback/20261219170000_customer_scope_foundation_1022.sql", import.meta.url);

test("customer scopes: isolation, temporal exclusion, ACL and non-destructive rollback", async () => {
  const db = new PGlite({ extensions: { btree_gist } });
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table public.merchant_workspaces(id text primary key);
      create table public.merchants(id text primary key,workspace_id text not null references public.merchant_workspaces(id));
      insert into public.merchant_workspaces values ('wa'),('wb');
      insert into public.merchants values ('a','wa'),('a2','wa'),('a3','wa'),('b','wb');`);
    await db.exec(await readFile(migration, "utf8"));
    await db.exec(await readFile(new URL("../../../../scripts/check-customer-scopes-1022.sql", import.meta.url), "utf8"));
    assert.deepEqual((await db.query("select (select count(*) from customer_scopes)::int scopes, (select count(*) from customer_scope_locations)::int links")).rows, [{ scopes: 0, links: 0 }]);
    const [{ id: sa }] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id")).rows;
    const [{ id: sb }] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label) values ('wb','B','B') returning id")).rows;
    const [{ id: sa2 }] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label) values ('wa','A2','A2') returning id")).rows;
    await assert.rejects(() => db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label,status) values ('wa','X','X','active')"), { code: "23514" });
    await assert.rejects(() => db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a',now())", [sb]), { code: "23503" });
    await assert.rejects(() => db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'b',now())", [sa]), { code: "23503" });
    await assert.rejects(() => db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from,valid_until) values ('wa',$1,'a','2026-01-01','2026-01-01')", [sa]), { code: "23514" });
    await db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from,valid_until) values ('wa',$1,'a','2026-01-01','2026-02-01')", [sa]);
    await assert.rejects(() => db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a','2026-01-15')", [sa2]), { code: "23P01" });
    await db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a','2026-02-01'),('wa',$1,'a2','2026-01-01')", [sa2]);
    const competing = await Promise.allSettled([
      db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a3','2026-01-01')", [sa]),
      db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'a3','2026-01-01')", [sa2]),
    ]);
    assert.equal(competing.filter(result => result.status === "fulfilled").length, 1);
    assert.equal(competing.filter(result => result.status === "rejected").length, 1);
    await assert.rejects(() => db.query("update merchants set workspace_id='wb' where id='a'"), { code: "23503" });
    const acl = await db.query("select c.relname,c.relrowsecurity,has_table_privilege('anon',c.oid,'select') anon_select,has_table_privilege('authenticated',c.oid,'select') authenticated_select,has_table_privilege('service_role',c.oid,'select') service_select from pg_class c where c.relname in ('customer_scopes','customer_scope_locations') order by c.relname");
    assert.equal(acl.rows.length, 2);
    for (const row of acl.rows) assert.deepEqual([row.relrowsecurity,row.anon_select,row.authenticated_select,row.service_select], [true,false,false,true]);
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`set role ${role}`);
      await assert.rejects(() => db.query("select * from public.customer_scopes"), { code: "42501" });
      await assert.rejects(() => db.query("select * from public.customer_scope_locations"), { code: "42501" });
      await assert.rejects(() => db.query("delete from public.customer_scopes"), { code: "42501" });
      await assert.rejects(() => db.query("delete from public.customer_scope_locations"), { code: "42501" });
      await db.exec("reset role");
    }
    await db.exec("set role service_role");
    assert.equal((await db.query("select count(*)::int n from public.customer_scopes")).rows[0].n, 3);
    await db.exec("reset role");
    const rollbackSql = await readFile(rollback, "utf8");
    await assert.rejects(() => db.exec(rollbackSql), /Rollback refusé/);
    await db.exec("rollback");
    assert.equal((await db.query("select count(*)::int n from customer_scope_locations")).rows[0].n, 4);
    await db.exec("delete from customer_scope_locations; delete from customer_scopes");
    await db.exec(rollbackSql);
    assert.equal((await db.query("select to_regclass('public.customer_scopes') as name")).rows[0].name, null);
  } finally { await db.close(); }
});
