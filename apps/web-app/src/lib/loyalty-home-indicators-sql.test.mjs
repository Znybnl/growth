import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("R10 Fidélité sépare les cartes logiques, les tampons, les récompenses et les établissements", async () => {
  const db = new PGlite();
  const scope = "00000000-0000-4000-8000-000000000001";
  const other = "00000000-0000-4000-8000-000000000002";
  try {
    await db.exec([
      "create role anon; create role authenticated; create role service_role;",
      "create table merchant_workspace_memberships(id text, merchant_user_id text, workspace_id text, status text, role text);",
      "create table merchants(id text, workspace_id text, location_status text, time_zone text);",
      "create table customer_scopes(id uuid,workspace_id text,status text);",
      "create table customer_scope_locations(workspace_id text,scope_id uuid,location_id text,valid_from timestamptz,valid_until timestamptz);",
      "create table merchant_membership_locations(membership_id text,merchant_id text);",
      "create table loyalty_program_sites_1051(workspace_id text,scope_id uuid,program_id uuid,location_id text,selected boolean,active boolean);",
      "create table loyalty_programs_1051(workspace_id text,scope_id uuid,id uuid,active boolean);",
      "create table loyalty_identity_contacts_1058(workspace_id text,scope_id uuid,identity_id uuid,contact_id uuid);",
      "create table crm_contacts(workspace_id text,scope_id uuid,id uuid,created_at timestamptz);",
      "create table loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid);",
      "create table loyalty_stamps_1051(workspace_id text,scope_id uuid,location_id text,created_at timestamptz);",
      "create table loyalty_reward_redemptions_1062(workspace_id text,scope_id uuid,location_id text);",
      "create function loyalty_pilot_site_allowed_1066(text,uuid,text,boolean) returns boolean language sql as 'select $1 = ''a''';",
    ].join("\n"));
    await db.exec(await readFile(new URL("../../../../supabase/migrations/20270101130500_loyalty_home_indicators_r10.sql", import.meta.url), "utf8"));
    await db.exec([
      "insert into merchants values ('one','a','active','Europe/Paris'),('two','a','active','Europe/Paris');",
      "insert into customer_scopes values ('" + scope + "','a','active'),('" + other + "','b','active');",
      "insert into customer_scope_locations values ('a','" + scope + "','one',now()-interval '10 days',null),('a','" + scope + "','two',now()-interval '10 days',null);",
      "insert into merchant_workspace_memberships values ('access','owner','a','active','owner'),('cash','cashier','a','active','cashier');",
      "insert into merchant_membership_locations values ('access','one'),('access','two'),('cash','one');",
    ].join("\n"));
    const read = async (operator="owner", workspace="a", site="one", currentScope=scope) =>
      (await db.query("select loyalty_home_indicators_r10($1,$2,$3,$4) value",[operator,workspace,site,currentScope])).rows[0].value;
    assert.deepEqual(await read(),{state:"no_program"});
    const program="00000000-0000-4000-8000-000000000004";
    await db.exec("insert into loyalty_programs_1051 values ('a','" + scope + "','" + program + "',true);" +
      "insert into loyalty_program_sites_1051 values ('a','" + scope + "','" + program + "','one',true,true);");
    const empty = await read();
    assert.equal(empty.state,"ready");
    assert.equal(empty.cards,0);
    assert.ok(empty.days.every(day=>day.cards===0 && day.stamps===0));
    await db.exec("insert into crm_contacts select 'a','" + scope + "',gen_random_uuid(),now()-interval '2 days' from generate_series(1,2);" +
      "insert into loyalty_identity_contacts_1058 select workspace_id,scope_id,id,id from crm_contacts;" +
      "insert into loyalty_identity_restrictions_1066 select workspace_id,scope_id,id from crm_contacts limit 1;" +
      "insert into loyalty_stamps_1051 values ('a','" + scope + "','one',now()-interval '2 days'),('a','" + scope + "','two',now()-interval '2 days');" +
      "insert into loyalty_reward_redemptions_1062 values ('a','" + scope + "','one'),('a','" + scope + "','two');");
    const data = await read();
    assert.equal(data.cards,1);
    assert.equal(data.shared,true);
    assert.equal(data.stamps,1);
    assert.equal(data.rewards,1);
    assert.equal(data.days.reduce((sum,d)=>sum+d.stamps,0),1);
    assert.equal(data.days.reduce((sum,d)=>sum+d.cards,0),1);
    assert.equal(data.days.length,30);
    assert.equal(await read("cashier"),null);
    assert.equal(await read("owner","b","one",other),null);
    await db.exec("delete from merchant_membership_locations where merchant_id='two'");
    assert.equal(await read(),null);
    await db.exec("set role authenticated");
    await assert.rejects(() => read(), {code:"42501"});
  } finally { await db.close(); }
});
