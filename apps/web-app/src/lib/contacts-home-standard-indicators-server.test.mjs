import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

test("the standard home reader uses fresh session selectors and leaves uncertified counts unknown", async () => {
  const env = {
    OKADO_CRM_UI_ENABLED: "rollout", OKADO_CONTACTS_PILOT_LOCATION_ID: "site-pilot",
    OKADO_CONTACTS_PILOT_HISTORY_ENABLED: "true",
  };
  const request = {
    session: { activeLocationId: "site-standard", workspace: { id: "w-a" }, user: { id: "u-a", role: "owner", email: "owner@example.test" } },
    user: { email: "Owner@example.test", app_metadata: {} },
  };
  const calls = [];
  let linkedId = null, rpcError = null;
  let data = {
    state: "partial", total: 0, scope: "game", timeZone: "Europe/Paris",
    days: Array.from({ length: 30 }, (_, index) => ({
      date: `2026-04-${String(index + 1).padStart(2, "0")}`, count: index < 23 ? null : 0,
    })),
  };
  const deps = {
    "server-only": {},
    "@/lib/customer-scope-evidence-server": { readExplicitMerchantUserId: async () => linkedId },
    "@/lib/merchant-access": { canAccessMerchantRole: (role, roles) => roles.includes(role) },
    "@/lib/supabase": { getSupabaseAdmin: () => ({ rpc: (name, args) => ({ abortSignal: async signal => {
      assert.equal(signal.aborted, false);
      calls.push({ name, args });
      return { data, error: rpcError };
    } }) }) },
  };
  const mod = { exports: {} };
  const source = await readFile(new URL("./contacts-home-standard-indicators-server.ts", import.meta.url), "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(code, { module: mod, exports: mod.exports, process: { env }, AbortSignal, require: name => {
    assert.ok(deps[name], name);
    return deps[name];
  } });
  const read = mod.exports.readStandardContactsHomeForRender;
  const games = await read(request);
  assert.equal(games.state, "partial");
  assert.equal(games.total, 0);
  assert.equal(games.totalScope, "game");
  assert.equal(games.seriesScope, "game");
  assert.equal(games.days[0].count, null);
  assert.equal(games.days.at(-1).count, 0);
  assert.equal(games.stockVersion, undefined);
  assert.equal(calls[0].name, "contacts_home_standard_indicators_r10");
  assert.deepEqual({ ...calls[0].args }, {
    p_user: "u-a", p_workspace: "w-a", p_location: "site-standard", p_crm_verified: false,
  });

  const otherSite = { ...request, session: { ...request.session, activeLocationId: "site-pilot" } };
  linkedId = "u-a";
  const gamePayload = data;
  data = { ...gamePayload, total: 2, scope: "standard", privateEmail: "private@example.test" };
  const standard = await read(otherSite);
  assert.equal(standard.total, 2);
  assert.equal(standard.totalScope, "standard");
  assert.equal(standard.sources.loyalty, "absent");
  assert.ok(!JSON.stringify(standard).includes("private@example.test"));
  assert.equal(calls.at(-1).args.p_location, "site-pilot");
  assert.equal(calls.at(-1).args.p_crm_verified, true);
  data = { ...data, state: "complete", days: gamePayload.days.map(day => ({ ...day, count: 0 })) };
  assert.equal((await read(otherSite)).state, "complete");

  const beforeDenied = calls.length;
  linkedId = "u-b";
  assert.equal(await read(request), null);
  linkedId = null;
  assert.equal(await read({ ...request, user: { email: "elsewhere@example.test" } }), null);
  const cashier = { ...request, session: { ...request.session, user: { ...request.session.user, role: "cashier" } } };
  assert.equal(await read(cashier), null);
  assert.equal(await read({ ...request, session: { ...request.session, workspace: undefined } }), null);
  env.OKADO_CRM_UI_ENABLED = "pilot";
  assert.equal(await read(request), null);
  env.OKADO_CRM_UI_ENABLED = "rollout";
  assert.equal(calls.length, beforeDenied);

  env.OKADO_CRM_RECOVERY_READER = "configured";
  assert.equal((await read(request)).state, "unavailable");
  assert.equal(calls.length, beforeDenied);
  delete env.OKADO_CRM_RECOVERY_READER;

  data = null;
  assert.equal(await read(otherSite), null);
  rpcError = { message: "private error" };
  const missing = await read(request);
  assert.equal(missing.state, "unavailable");
  assert.equal(missing.total, null);
  assert.ok(!JSON.stringify(missing).includes("private error"));
  rpcError = null;

  for (const bad of [
    { ...gamePayload, scope: null, total: 0 },
    { ...gamePayload, state: "unavailable", total: 0 },
    { ...gamePayload, state: "complete" },
    { ...gamePayload, total: -1 },
    { ...gamePayload, days: gamePayload.days.map((day, i) => i === 0 ? { date: "2026-04-00", count: 0 } : day) },
    { ...gamePayload, days: gamePayload.days.map((day, i) => i === 1 ? { ...day, date: "2026-04-01" } : day) },
  ]) {
    data = bad;
    assert.equal((await read(request)).state, "unavailable");
    assert.equal((await read(request)).total, null);
  }
});
