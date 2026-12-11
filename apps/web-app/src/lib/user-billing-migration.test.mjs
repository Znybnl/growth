import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { test } from "node:test";

const migration = await readFile(new URL(
  "../../../../supabase/migrations/20261211120000_backfill_user_billing_dates_979.sql",
  import.meta.url,
), "utf8");

const seed = `
  create role anon;
  create role authenticated;
  create role service_role;
  create table merchant_users(id text primary key);
  create table merchant_workspaces(id text primary key, subscription_current_period_end timestamptz);
  create table merchants(
    id text primary key, workspace_id text, trial_start_date timestamptz,
    trial_end_date timestamptz, subscription_current_period_end timestamptz
  );
  create table merchant_workspace_memberships(
    id text primary key, workspace_id text, merchant_user_id text, role text, status text
  );
  create table merchant_membership_locations(membership_id text, merchant_id text);
  insert into merchant_users values ('user');
  insert into merchant_workspaces values ('workspace', '2027-03-01T00:00:00Z'), ('orphan', null);
  insert into merchants values
    ('main', 'workspace', '2026-09-01T00:00:00Z', '2027-02-01T00:00:00Z', null),
    ('secondary', 'workspace', null, null, null),
    ('orphan', 'orphan', null, null, null);
  insert into merchant_workspace_memberships values ('owner', 'workspace', 'user', 'owner', 'active');
  insert into merchant_membership_locations values ('owner', 'main'), ('owner', 'secondary');
`;

test("backfills one billing record for a user's two establishments and keeps it private", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(seed);
  await db.exec(migration);

  const { rows } = await db.query("select id, billing_user_id from merchants order by id");
  assert.deepEqual(rows.map((row) => row.billing_user_id), ["user", null, "user"]);
  const { rows: [billing] } = await db.query("select * from merchant_user_billing");
  assert.equal(billing.trial_start_date.toISOString(), "2026-09-01T00:00:00.000Z");
  assert.equal(billing.trial_end_date.toISOString(), "2027-02-01T00:00:00.000Z");
  assert.equal(billing.subscription_current_period_end.toISOString(), "2027-03-01T00:00:00.000Z");
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from merchant_user_billing"), /permission denied/);
});

for (const [site, expectedError] of [
  ["orphan", /uniquely assigned/],
  ["secondary", /Conflicting/],
]) {
  test(`rolls back the migration when a date on ${site} cannot be transferred safely`, async (t) => {
    const db = new PGlite();
    t.after(() => db.close());
    await db.exec(seed);
    await db.query("update merchants set trial_end_date = $1 where id = $2", ["2028-01-01T00:00:00Z", site]);
    await assert.rejects(db.exec(migration), expectedError);
    await db.exec("rollback");
    const { rows: [result] } = await db.query("select to_regclass('public.merchant_user_billing') as relation");
    assert.equal(result.relation, null);
  });
}
