import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("configuration : permissions, sites et conservation des cycles", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,status text,role text);
      create table merchants(id text primary key,workspace_id text,location_status text,company_name text);
      create table customer_scopes(id uuid primary key,workspace_id text,status text);
      create table customer_scope_locations(workspace_id text,scope_id uuid,location_id text,valid_from timestamptz,valid_until timestamptz);
      create table merchant_membership_locations(membership_id text,merchant_id text);
      create table loyalty_programs_1051(id uuid primary key default gen_random_uuid(),workspace_id text,scope_id uuid,active boolean default false,threshold integer,reward_terms jsonb);
      create table loyalty_program_sites_1051(workspace_id text,scope_id uuid,program_id uuid,location_id text,active boolean default false,primary key(program_id,location_id));
      create table loyalty_cycles_1051(program_id uuid,threshold integer,reward_terms jsonb);
      insert into merchants values ('a','w','active','A'),('b','w','active','B'),('foreign','other','active','Autre');
      insert into merchant_workspace_memberships values ('m','w','u','active','owner');
      insert into merchant_membership_locations values ('m','a'),('m','b');
      insert into customer_scopes values ('00000000-0000-0000-0000-000000000001','w','active');
      insert into customer_scope_locations values ('w','00000000-0000-0000-0000-000000000001','a',now(),null),('w','00000000-0000-0000-0000-000000000001','b',now(),null);`);
    await db.exec(await readFile(new URL("../../../../supabase/migrations/20261222110000_loyalty_configuration_1054.sql", import.meta.url), "utf8"));
    const save = (user, program, threshold, reward, sites) => db.query(`select loyalty_save_1054($1,'w','a','00000000-0000-0000-0000-000000000001',$2,$3,$4,'sur place',$5) id`, [user, program, threshold, reward, sites]);
    assert.equal((await save("inconnu", null, 10, "Café", ["a"])).rows[0].id, null);
    await assert.rejects(() => save("u", null, 2, "Café", ["a"]), /invalid program/);
    await assert.rejects(() => save("u", null, 10, "Café", ["a", "foreign"]), /invalid site/);
    const id = (await save("u", null, 3, "Café", ["a", "b"])).rows[0].id;
    assert.equal((await db.query("select active from loyalty_programs_1051 where id=$1", [id])).rows[0].active, false);
    await db.query("insert into loyalty_cycles_1051 select id,threshold,reward_terms from loyalty_programs_1051 where id=$1", [id]);
    await save("u", id, 20, "Thé", ["a"]);
    assert.deepEqual((await db.query("select threshold,reward_terms from loyalty_cycles_1051")).rows[0], { threshold: 3, reward_terms: { reward: "Café", conditions: "sur place" } });
    assert.equal((await db.query("select selected from loyalty_program_sites_1051 where program_id=$1 and location_id='b'", [id])).rows[0].selected, false);
    await db.query("update merchant_workspace_memberships set role='manager' where id='m'");
    assert.equal((await save("u", id, 10, "Autre", ["a"])).rows[0].id, null);
    await db.exec("set role authenticated");
    await assert.rejects(() => save("u", id, 10, "Autre", ["a"]), { code: "42501" });
  } finally { await db.close(); }
});
