import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { PGlite } from "@electric-sql/pglite";

const require = createRequire(import.meta.url);
function load(path, dependencies, env) {
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    fileName: path, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, process: { env }, Error,
    require: name => dependencies[name] ?? (name === "server-only" ? {} : require(name)) });
  return mod.exports;
}

test("server primitives require enabled flag and verified linked identity; SQL applies roles and one-time acceptance", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text not null);
      create table merchant_users(id text primary key,email text not null);
      create table merchant_workspace_memberships(id text primary key,workspace_id text not null,merchant_user_id text not null,role text not null,status text not null,created_at timestamptz not null default now(),unique(workspace_id,merchant_user_id));
      create table merchant_membership_locations(membership_id text not null,merchant_id text not null);
      insert into merchant_workspaces values ('wa'); insert into merchants values ('site-a','wa','active');
      insert into merchant_users values ('owner','owner@example.test'),('recipient','recipient@example.test');
      insert into merchant_workspace_memberships(id,workspace_id,merchant_user_id,role,status) values ('member-owner','wa','owner','owner','active');
      insert into merchant_membership_locations values ('member-owner','site-a');`);
    await db.exec(readFileSync(new URL("../../../../supabase/migrations/20261222000000_team_invitations_1048.sql", import.meta.url), "utf8"));
    const env = {}; let calls = 0;
    const state = { userId: "owner", email: "owner@example.test", confirmed: true, sessionId: "owner", workspace: "wa" };
    const admin = {
      from() { calls++; let id; return { select() { return this; }, eq(_key, value) { id = value; return this; },
        async maybeSingle() { const result = await db.query("select email from merchant_team_invitations where id=$1", [id]); return { data: result.rows[0] ?? null, error: null }; } }; },
      async rpc(name, values) { calls++; try {
        const args = Object.values(values); const result = await db.query(`select ${name}(${args.map((_, i) => `$${i + 1}`).join(",")}) result`, args);
        return { data: result.rows[0].result, error: null };
      } catch { return { data: null, error: true }; } },
    };
    const auth = { getAuthenticatedSession: async () => ({ workspace: { id: state.workspace }, user: { id: state.sessionId } }) };
    const authClient = { createAppRouterSupabaseServerClient: async () => ({ auth: { getUser: async () => ({ error: null, data: { user: {
      id: "auth-identity", email: state.email, email_confirmed_at: state.confirmed ? "2026-01-01T00:00:00Z" : null,
      app_metadata: { merchant_user_id: state.userId },
    } } }) } }) };
    const invitationPolicy = load("./team-invitation-policy.ts", {}, env);
    const api = load("./team-access-server.ts", { "@/lib/auth": auth, "@/lib/supabase": { getSupabaseAdmin: () => admin },
      "@/lib/supabase-server": authClient, "@/lib/team-invitation-policy": invitationPolicy }, env);
    const input = { email: "recipient@example.test", role: "cashier", locations: ["site-a"] };
    assert.equal(await api.issueTeamInvitation(input), null); assert.equal(calls, 0);
    env.OKADO_TEAMS_ENABLED = "true";
    state.sessionId = "other"; assert.equal(await api.issueTeamInvitation(input), null); assert.equal(calls, 0);
    state.sessionId = "owner";
    const first = await api.issueTeamInvitation(input); assert.ok(first?.id && first?.token);
    assert.notEqual((await db.query("select token_digest from merchant_team_invitations where id=$1", [first.id])).rows[0].token_digest, first.token);
    const second = await api.issueTeamInvitation(input); assert.ok(second?.id && second?.token);
    state.userId = "recipient"; state.email = "recipient@example.test";
    state.confirmed = false; assert.equal(await api.acceptTeamInvitation(second.id, second.token), false);
    state.confirmed = true;
    state.email = "different@example.test"; assert.equal(await api.acceptTeamInvitation(second.id, second.token), false);
    state.email = "recipient@example.test";
    assert.equal(await api.acceptTeamInvitation(first.id, first.token), false);
    assert.equal(await api.acceptTeamInvitation(second.id, second.token), true);
    assert.equal(await api.acceptTeamInvitation(second.id, second.token), false);
    state.userId = "owner"; state.email = "owner@example.test";
    assert.equal(await api.changeTeamAccess({ userId:"recipient", action:"suspend", role:null, locations:[] }), true);
    assert.equal((await db.query("select status from merchant_workspace_memberships where merchant_user_id='recipient'")).rows[0].status, "suspended");
    env.OKADO_TEAMS_ENABLED = "false"; const before = calls;
    assert.equal(await api.changeTeamAccess({ userId:"recipient", action:"revoke", role:null, locations:[] }), false);
    assert.equal(calls, before);
  } finally { await db.close(); }
});
