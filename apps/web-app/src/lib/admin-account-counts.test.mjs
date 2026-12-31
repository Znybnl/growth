import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import ts from "typescript";
import { PGlite } from "@electric-sql/pglite";
import { readAllRows } from "./paginated-read.ts";
import * as rules from "./metric-rules.ts";

const require = createRequire(import.meta.url);
function load(path, dependencies = {}) {
  const testModule = { exports: {} };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { module: testModule, exports: testModule.exports, Date, Map, Set, Error,
    require: name => name in dependencies ? dependencies[name] : name.startsWith("@/") ? {} : require(name) });
  return testModule.exports;
}

function fixture() {
  const site = (id, workspace_id, extra = {}) => ({ id, workspace_id, company_name: id, ...extra });
  const user = (id, merchant_id) => ({ id, merchant_id, first_name: id, last_name: "Test", email: `${id}@example.test`, created_at: "2026-01-01" });
  const membership = (id, workspace_id, merchant_user_id, role = "owner", status = "active") => ({ id, workspace_id, merchant_user_id, role, status });
  return {
    merchants: [site("a1", "a", { onboarding_completed: true, stripe_subscription_status: "active" }),
      site("a2", "a", { onboarding_completed: true, trial_end_date: "2999-01-01" }),
      site("b1", "b"), site("technical", "technical"), site("inactive", "inactive")],
    merchant_users: [user("alice", "a1"), user("co-owner", "a2"), user("bob", "a1"), user("inactive", "inactive")],
    merchant_workspaces: ["a", "b", "technical", "inactive", "empty"].map(id => ({ id, name: id, created_at: "2026-01-01",
      ...(id === "a" ? { stripe_subscription_status: "active" } : {}) })),
    merchant_workspace_memberships: [membership("1", "a", "alice"), membership("2", "a", "co-owner"),
      membership("3", "b", "bob"), membership("4", "technical", "alice", "admin"),
      membership("5", "inactive", "inactive", "owner", "inactive"), membership("6", "empty", "alice"),
      membership("7", "technical", "missing")],
    metrics: [{ merchant_id: "a1", contacts: 51, pending_rewards: 8, low_stock: 1, exhausted_stock: 0, failed_emails: 0, campaigns: 2, active_campaigns: 1 }],
  };
}

function repository(tables, errorTable) {
  const reads = [];
  const lastSignInIds = [];
  const query = table => {
    let start = 0, end = Infinity;
    const q = {
      select() { return q; }, order() { return q; },
      range(a, b) { start = a; end = b; return q; },
      then(resolve, reject) {
        reads.push({ table, start });
        const rows = tables[table] ?? [];
        return Promise.resolve({ data: rows.slice(start, end + 1), count: rows.length,
          error: errorTable === table ? { message: "private database details" } : null }).then(resolve, reject);
      },
    };
    return q;
  };
  const db = { from: query, rpc: name => { assert.equal(name, "get_platform_pilotage_metrics"); return query("metrics"); } };
  const repo = load("./admin-repository.ts", {
    "@/lib/supabase": { getSupabaseAdmin: () => db },
    "@/lib/paginated-read": { readAllRows }, "@/lib/metric-rules": rules,
    "@/lib/affiliate-account-directory": load("./affiliate-account-directory.ts"),
    "@/lib/admin-last-sign-in": { readAdminLastSignIns: async (_db, ids) => {
      if (ids.length) lastSignInIds.push(Array.from(ids));
      return new Map();
    } },
    "@/lib/stripe": { getStripeClient: () => { throw Error("Unexpected Stripe access"); } },
  });
  return { ...repo, reads, lastSignInIds };
}

test("registered accounts are deduplicated across sites/owners, independent of affiliation and selected site", async () => {
  const repo = repository(fixture());
  const result = await repo.getSaasAdminOverview();
  assert.equal(result.totals.accounts, 2);
  assert.equal(result.totals.merchants, 5);
  assert.equal(result.totals.onboardedMerchants, 2);
  assert.equal(result.totals.activeAccounts, 1);
  const accountOwner = result.users.find(user => user.email === "alice@example.test");
  assert.equal(accountOwner.establishments.map(site => site.id).join(","), "a1,a2");
  assert.equal(accountOwner.billingMerchantId, "a1");
  assert.equal(accountOwner.campaignCount, 2);
  assert.deepEqual(repo.lastSignInIds, [["alice", "co-owner", "bob", "inactive"]]);
  assert.equal((await repo.getSaasAdminOverview("a2")).users.length, 3);
  assert.deepEqual(repo.lastSignInIds[1], ["alice", "co-owner", "bob"]);
  assert.equal(result.totals.activeCampaigns, 1);
  assert.equal(result.totals.leads, 51);
  assert.equal(result.totals.pendingRewards, 8);
  const filtered = await repo.getSaasAdminOverview("nobody-matches");
  assert.equal(filtered.users.length, 0);
  assert.deepEqual(filtered.totals, result.totals);
  assert.equal(repo.lastSignInIds.length, 2);
  assert.equal(repo.reads.some(read => /affiliate|campaigns/.test(read.table)), false);
});

test("global account and establishment counts include all pages beyond the database row ceiling", async () => {
  const tables = fixture();
  tables.merchants = []; tables.merchant_users = []; tables.merchant_workspace_memberships = []; tables.merchant_workspaces = [];
  for (let i = 0; i < 1003; i++) {
    const id = String(i).padStart(4, "0");
    tables.merchants.push({ id, workspace_id: id, company_name: id });
    tables.merchant_users.push({ id, merchant_id: id, created_at: "2026-01-01" });
    tables.merchant_workspace_memberships.push({ id, workspace_id: id, merchant_user_id: id, role: "owner", status: "active" });
    tables.merchant_workspaces.push({ id, name: id });
  }
  const repo = repository(tables);
  const result = await repo.getSaasAdminOverview();
  assert.equal(result.totals.accounts, 1003);
  assert.equal(result.totals.merchants, 1003);
  for (const table of ["merchants", "merchant_users", "merchant_workspace_memberships", "merchant_workspaces"]) {
    assert.deepEqual(repo.reads.filter(read => read.table === table).map(read => read.start), [0, 500, 1000]);
  }
});

for (const table of ["merchant_workspace_memberships", "merchant_workspaces", "metrics"]) {
  test(`failed ${table} read never produces a fabricated zero or leaks database details`, async () => {
    await assert.rejects(repository(fixture(), table).getSaasAdminOverview(),
      error => error.message === "Lecture du pilotage impossible.");
  });
}

test("#1149 SQL preserves private metrics and returns one minimal result per verified Auth linkage", async () => {
  const db = new PGlite();
  const sql = folder => readFileSync(new URL(`../../../../supabase/${folder}/20261231140000_pilotage_reads_1149.sql`, import.meta.url), "utf8");
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create table public.campaigns(id text primary key, merchant_id text, is_active boolean);
      insert into public.campaigns values ('1','a',true),('2','a',false),('3','b',true);
      grant select on public.campaigns to service_role;
      create function public.get_platform_operational_metrics()
        returns table(merchant_id text,contacts bigint,pending_rewards bigint,low_stock bigint,exhausted_stock bigint,failed_emails bigint)
        language sql as $$ values ('a',10::bigint,3::bigint,1::bigint,0::bigint,2::bigint),
          ('empty',0::bigint,0::bigint,0::bigint,0::bigint,0::bigint) $$;
      create schema auth;
      create table auth.users(raw_app_meta_data jsonb, raw_user_meta_data jsonb, last_sign_in_at timestamptz);
      insert into auth.users values
        ('{"merchant_user_id":"one","private":"auth-secret"}','{}','2026-01-01'),
        ('{"merchant_user_id":"two"}','{}',null),
        ('{"merchant_user_id":"duplicate"}','{}',null),
        ('{"merchant_user_id":"duplicate"}','{}','2026-02-01'),
        ('{"merchant_user_id":123}','{}','2026-02-01'),
        ('{}','{"merchant_user_id":"unverified"}','2026-02-01'),
        ('{"merchant_user_id":"outside"}','{}','2026-02-01');
    `);
    await db.exec(sql("migrations"));
    await db.exec("set role service_role");
    const metrics = await db.query("select * from public.get_platform_pilotage_metrics() order by merchant_id");
    assert.deepEqual(metrics.rows.map(row => [row.merchant_id, row.contacts, row.failed_emails, row.campaigns, row.active_campaigns]),
      [["a",10,2,2,1],["b",0,0,1,1],["empty",0,0,0,0]]);
    const signs = await db.query("select public.get_pilotage_last_sign_ins($1) as signs",
      [["one","two","duplicate","unverified","123"]]);
    const rows = signs.rows[0].signs.sort((a,b) => a.merchant_user_id.localeCompare(b.merchant_user_id));
    assert.deepEqual(rows.map(row => [row.merchant_user_id,row.status]), [["duplicate","unavailable"],["one","available"],["two","never"]]);
    assert.equal(rows[0].last_sign_in_at, null);
    assert.doesNotMatch(JSON.stringify(rows), /auth-secret|unverified|outside/);
    await db.exec("reset role");
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`set role ${role}`);
      await assert.rejects(db.query("select public.get_pilotage_last_sign_ins(array['one'])"), /permission denied/);
      await assert.rejects(db.query("select * from public.get_platform_pilotage_metrics()"), /permission denied/);
      await db.exec("reset role");
    }
    await db.exec(sql("rollback"));
    assert.equal((await db.query("select count(*)::int as total from auth.users")).rows[0].total, 7);
  } finally { await db.close(); }
});
