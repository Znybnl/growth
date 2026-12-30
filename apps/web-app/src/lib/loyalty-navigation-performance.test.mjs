import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import vm from "node:vm";
import { createClient } from "@supabase/supabase-js";
import { renderToReadableStream } from "next/dist/compiled/react-server-dom-webpack/server.node.js";
import { createDedupeFetch } from "next/dist/server/lib/dedupe-fetch.js";
import * as React from "react";
import ts from "typescript";

const requests = new AsyncLocalStorage();
const configuration = "loyalty_configure";
const statistics = "statistics_aggregate_read";
const card = "loyalty_card_read";
const flags = { OKADO_LOYALTY_ENABLED: "true", OKADO_CUSTOMER_STATISTICS_ENABLED: "true" };
const source = name => readFileSync(new URL(name, import.meta.url), "utf8");

function load(input, dependencies = {}) {
  const compiled = { exports: {} };
  const { outputText } = ts.transpileModule(input, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  vm.runInNewContext(outputText, {
    module: compiled, exports: compiled.exports,
    require: name => dependencies[name],
    process: { get env() { return { ...flags, ...requests.getStore()?.flags }; } },
  });
  return compiled.exports;
}

const transport = createDedupeFetch(async (url, init) => {
  const request = new Request(url, init);
  const { origin, pathname, searchParams } = new URL(request.url);
  const state = requests.getStore();
  const { workspaceId, locationId, scopeId, userId } = state.context;
  assert.equal(origin, "https://supabase.example.invalid");
  state.http.push(pathname);
  if (state.latency) await delay(state.latency);
  if (pathname === "/auth/v1/user") return Response.json({ id: "fixture-auth", app_metadata: { merchant_user_id: userId } });
  if (request.method === "POST") {
    assert.equal(pathname, "/rest/v1/rpc/loyalty_pilot_site_allowed_1066");
    assert.deepEqual(await request.json(), { p_workspace: workspaceId, p_scope: scopeId, p_location: locationId, p_read_only: false });
    return Response.json(state.pilot);
  }
  assert.equal(request.method, "GET");
  const table = pathname.split("/").at(-1);
  if (table !== "merchant_membership_locations") assert.equal(searchParams.get("workspace_id"), `eq.${workspaceId}`);
  const rows = {
    merchant_workspace_memberships: [{ id: "member", workspace_id: workspaceId, merchant_user_id: userId, role: state.role, status: state.status }],
    merchants: [{ id: locationId, workspace_id: workspaceId, location_status: "active" }],
    customer_scopes: [{ id: scopeId, workspace_id: workspaceId, status: "active" }],
    merchant_membership_locations: [{ merchant_id: locationId }],
    customer_scope_locations: searchParams.get("select") === "scope_id" ? [{ scope_id: scopeId }]
      : [{ location_id: state.outsideScope ? "foreign-site" : locationId }],
  }[table];
  assert.ok(rows, pathname);
  const count = state.truncated && table === "merchant_membership_locations" ? 2 : rows.length;
  return Response.json(rows, { headers: { "content-range": `0-0/${count}` } });
});

const supabase = createClient("https://supabase.example.invalid", "synthetic-only", {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch(url, init) {
    requests.getStore().calls++;
    return transport(url, init);
  } },
});
const dependencies = {
  react: React,
  "@/lib/auth": { async getAuthenticatedSession() {
    const { workspaceId, locationId, userId } = requests.getStore().context;
    return { workspace: { id: workspaceId }, activeLocationId: locationId, user: { id: userId } };
  } },
  "@/lib/customer-scope-policy": load(source("./customer-scope-policy.ts")),
  "@/lib/supabase": { getSupabaseAdmin: () => supabase },
  "@/lib/supabase-server": { createAppRouterSupabaseServerClient: async () => ({ auth: { getUser: () => supabase.auth.getUser("fixture-token") } }) },
};
const current = load(source("./loyalty-scope-server.ts"), dependencies).resolveLoyaltyContext;
const contextFor = (site = "a") => ({ workspaceId: `workspace-${site}`, locationId: `site-${site}`, scopeId: `scope-${site}`, userId: "merchant-user" });
const pilotPath = "/rest/v1/rpc/loyalty_pilot_site_allowed_1066";

async function render(resolve, capabilities, options) {
  const state = { context: contextFor(), role: "owner", status: "active", pilot: true, calls: 0, http: [], ...options };
  await requests.run(state, async () => {
    async function Probe() {
      const start = performance.now();
      state.results = await Promise.all(capabilities.map(resolve));
      state.ms = performance.now() - start;
      return null;
    }
    const output = await renderToReadableStream(React.createElement(Probe), {});
    await new Response(output).text();
  });
  return state;
}

const baseline = process.argv.find(arg => arg.startsWith("--benchmark="))?.split("=")[1];
if (baseline) {
  assert.match(baseline, /^[0-9a-f]{7,40}$/);
  const original = execFileSync("git", ["show", `${baseline}:apps/web-app/src/lib/loyalty-scope-server.ts`], { encoding: "utf8" });
  const before = load(original, dependencies).resolveLoyaltyContext;
  const summarize = samples => {
    const percentile = (values, p) => values.toSorted((a, b) => a - b)[Math.ceil(values.length * p) - 1];
    return {
      calls: percentile(samples.map(row => row.calls), 0.5),
      http: [...new Set(samples.map(row => row.http.length))].sort((a, b) => a - b),
      p50Ms: +percentile(samples.map(row => row.ms), 0.5).toFixed(1),
      p95Ms: +percentile(samples.map(row => row.ms), 0.95).toFixed(1),
    };
  };
  for (const [scenario, capabilities] of [["cadre marchand", [configuration, statistics]], ["caisse avec Fidélité", [configuration, statistics, card]], ["configuration seule", [configuration]]]) {
    const runs = [[], []];
    for (let pair = 0; pair < 22; pair++) {
      for (const variant of pair % 2 ? [1, 0] : [0, 1]) {
        const row = await render(variant === 0 ? before : current, capabilities, { latency: 15 });
        assert.ok(row.results.every(Boolean));
        if (pair >= 2) runs[variant].push(row);
      }
    }
    console.log(JSON.stringify({ scenario, samples: 20, latencyMs: 15, before: summarize(runs[0]), after: summarize(runs[1]) }));
  }
} else {
  test("un rendu marchand partage les lectures entre capacités et ne réutilise pas les droits entre requêtes", async () => {
    const capabilities = [configuration, statistics, card, configuration];
    const owner = await render(current, capabilities);
    assert.deepEqual(owner.results.map(value => value?.locationId), ["site-a", "site-a", "site-a", "site-a"]);
    assert.equal(owner.calls, 8);
    assert.equal(owner.http.length, 8);
    assert.equal(owner.http.filter(path => path === pilotPath).length, 1);

    const [cashier, analyst, suspended] = await Promise.all([
      render(current, capabilities, { role: "cashier", context: contextFor("b") }),
      render(current, capabilities, { role: "analyst" }),
      render(current, capabilities, { status: "suspended" }),
    ]);
    assert.deepEqual(cashier.results.map(value => value?.locationId), [undefined, undefined, "site-b", undefined]);
    assert.equal(cashier.results[2].workspaceId, "workspace-b");
    assert.equal(cashier.results[2].scopeId, "scope-b");
    assert.deepEqual(analyst.results.map(Boolean), [false, true, false, false]);
    assert.equal(analyst.results[1].scopeId, "scope-a");
    assert.deepEqual(suspended.results.map(Boolean), [false, false, false, false]);
    assert.ok(!suspended.http.includes(pilotPath));
  });

  test("preuves incomplètes, site hors périmètre, refus pilote et flags restent bloquants", async () => {
    const capabilities = [configuration, statistics, card];
    for (const fixture of [{ truncated: true }, { outsideScope: true }, { pilot: false }]) {
      const state = await render(current, capabilities, fixture);
      assert.deepEqual(state.results, [null, null, null]);
      assert.equal(state.http.includes(pilotPath), fixture.pilot === false);
    }
    const disabled = await render(current, capabilities, { flags: { OKADO_LOYALTY_ENABLED: "false" } });
    assert.deepEqual(disabled.results, [null, null, null]);
    assert.equal(disabled.calls, 0);
    const noStatistics = await render(current, [statistics], { flags: { OKADO_CUSTOMER_STATISTICS_ENABLED: "false" } });
    assert.deepEqual(noStatistics.results, [null]);
    assert.equal(noStatistics.calls, 0);
  });
}
