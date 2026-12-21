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
  vm.runInNewContext(source, { module: mod, exports: mod.exports, process: { env }, Error, Request, Response, URL, TextDecoder, Uint8Array,
    require: name => dependencies[name] ?? (name === "server-only" ? {} : require(name)) });
  return mod.exports;
}

test("server primitives require enabled flag and verified linked identity; SQL applies roles and one-time acceptance", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key);
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text not null,company_name text not null);
      create table merchant_users(id text primary key,email text not null,merchant_id text,first_name text not null default '',last_name text not null default '',password_hash text not null default 'fixture',created_at timestamptz not null default now());
      create table merchant_workspace_memberships(id text primary key,workspace_id text not null,merchant_user_id text not null,role text not null,status text not null,created_at timestamptz not null default now(),unique(workspace_id,merchant_user_id));
      create table merchant_membership_locations(membership_id text not null,merchant_id text not null);
      insert into auth.users values ('22222222-2222-4222-8222-222222222222');
      insert into merchant_workspaces values ('wa'),('wb'); insert into merchants values ('site-a','wa','active','Site A'),('site-b','wb','active','Site B');
      insert into merchant_users(id,email) values ('owner','owner@example.test'),('recipient','recipient@example.test'),('legacy','legacy@example.test');
      insert into merchant_workspace_memberships(id,workspace_id,merchant_user_id,role,status) values ('member-owner','wa','owner','owner','active'),('member-legacy','wb','legacy','manager','active');
      insert into merchant_membership_locations values ('member-owner','site-a'),('member-legacy','site-b');`);
    await db.exec(readFileSync(new URL("../../../../supabase/migrations/20261222000000_team_invitations_1048.sql", import.meta.url), "utf8"));
    const env = {}; let calls = 0;
    const state = { userId: "owner", authId:"11111111-1111-4111-8111-111111111111", email: "owner@example.test", confirmed: true, sessionId: "owner", workspace: "wa" };
    const admin = {
      from(table) { calls++; let id; return { select() { return this; }, eq(_key, value) { id = value; return this; },
        async maybeSingle() { const sql = table === "merchant_team_auth_links" ? "select merchant_user_id from merchant_team_auth_links where auth_user_id=$1" : "select email from merchant_team_invitations where id=$1";
          const result = await db.query(sql, [id]); return { data: result.rows[0] ?? null, error: null }; } }; },
      async rpc(name, values) { calls++; try {
        const args = Object.values(values); const result = await db.query(`select ${name}(${args.map((_, i) => `$${i + 1}`).join(",")}) result`, args);
        return { data: result.rows[0].result, error: null };
      } catch { return { data: null, error: true }; } },
    };
    const auth = { getAuthenticatedSession: async () => state.sessionId ? ({ workspace: { id: state.workspace }, user: { id: state.sessionId, email: state.sessionEmail ?? state.email } }) : null };
    const authClient = { createAppRouterSupabaseServerClient: async () => ({ auth: { getUser: async () => ({ error: null, data: { user: {
      id: state.authId, email: state.email, email_confirmed_at: state.confirmed ? "2026-01-01T00:00:00Z" : null,
      app_metadata: { merchant_user_id: state.userId },
    } } }) } }) };
    const invitationPolicy = load("./team-invitation-policy.ts", {}, env);
    const identity = load("./team-identity-server.ts", { "@/lib/supabase": { getSupabaseAdmin: () => admin } }, env);
    const requestHelper = load("./team-request.ts", {}, env);
    const api = load("./team-access-server.ts", { "@/lib/auth": auth, "@/lib/supabase": { getSupabaseAdmin: () => admin },
      "@/lib/supabase-server": authClient, "@/lib/team-invitation-policy": invitationPolicy, "@/lib/team-identity-server": identity }, env);
    const route = load("../app/api/team/route.ts", { "@/lib/team-access-server": api,
      "@/lib/request-security": { assertTrustedMutationRequest: req => { if (req.headers.get("origin") !== "https://example.test") throw new Error("origin"); } },
      "@/lib/public-security-store": { assertPersistentPublicRateLimit: async () => {} }, "@/lib/team-request":requestHelper }, env);
    const post = input => { const body = JSON.stringify(input); return new Request("https://example.test/api/team", {
      method:"POST", headers:{ origin:"https://example.test", "content-type":"application/json", "content-length":String(Buffer.byteLength(body)) }, body,
    }); };
    const input = { email: "recipient@example.test", role: "cashier", locations: ["site-a"] };
    assert.equal(await api.issueTeamInvitation(input), null); assert.equal(calls, 0);
    assert.equal(await api.listTeam(), null); assert.equal(calls, 0);
    env.OKADO_TEAMS_ENABLED = "true";
    state.sessionId = "other"; assert.equal(await api.issueTeamInvitation(input), null); assert.equal(calls, 0);
    state.sessionId = "owner";
    const overview = await api.listTeam(); assert.equal(overview.role, "owner"); assert.equal(overview.locations[0].name, "Site A");
    const first = await api.issueTeamInvitation(input); assert.ok(first?.id && first?.token);
    assert.notEqual((await db.query("select token_digest from merchant_team_invitations where id=$1", [first.id])).rows[0].token_digest, first.token);
    const issued = await route.POST(post({ action:"issue", ...input })); assert.equal(issued.status, 201);
    const second = await issued.json(); assert.ok(second?.id && second?.token);
    const beforeEmail = calls;
    assert.equal(await api.resolveTeamInvitationEmail(second.id, second.token), null); assert.equal(calls, beforeEmail);
    env.OKADO_TEAM_EMAIL_ENABLED = "true";
    assert.equal(await api.resolveTeamInvitationEmail(second.id, second.token), "recipient@example.test");
    assert.equal(await api.resolveTeamInvitationEmail(first.id, first.token), null);
    delete env.OKADO_TEAM_EMAIL_ENABLED;
    state.userId = "recipient"; state.email = "recipient@example.test";
    state.confirmed = false; assert.equal(await api.acceptTeamInvitation(second.id, second.token), false);
    state.confirmed = true;
    state.email = "different@example.test"; assert.equal(await api.acceptTeamInvitation(second.id, second.token), false);
    state.email = "recipient@example.test";
    assert.equal(await api.acceptTeamInvitation(first.id, first.token), false);
    assert.equal((await route.POST(post({ action:"accept", id:second.id, token:second.token }))).status, 200);
    assert.equal(await api.acceptTeamInvitation(second.id, second.token), false);
    state.userId = "owner"; state.email = "owner@example.test";
    assert.equal(await api.changeTeamAccess({ userId:"recipient", action:"suspend", role:null, locations:[] }), true);
    assert.equal((await db.query("select status from merchant_workspace_memberships where merchant_user_id='recipient'")).rows[0].status, "suspended");
    const legacyInvite = await api.issueTeamInvitation({ email:"legacy@example.test", role:"cashier", locations:["site-a"] });
    state.userId = null; state.authId = "33333333-3333-4333-8333-333333333333"; state.email = "legacy@example.test"; state.sessionId = "legacy"; state.workspace = "wb";
    assert.equal(await api.acceptTeamInvitation(legacyInvite.id, legacyInvite.token), true);
    assert.equal((await db.query("select count(*)::int n from merchant_team_auth_links where auth_user_id=$1", [state.authId])).rows[0].n, 0);
    assert.equal((await db.query("select role from merchant_workspace_memberships where id='member-legacy'")).rows[0].role, "manager");
    state.userId = "owner"; state.email = "owner@example.test"; state.sessionId = "owner"; state.workspace = "wa";
    const newInvite = await api.issueTeamInvitation({ email:"new-person@example.test", role:"manager", locations:["site-a"] });
    assert.ok(newInvite?.id && newInvite?.token);
    state.userId = null; state.authId = "22222222-2222-4222-8222-222222222222"; state.email = "new-person@example.test"; state.sessionId = null;
    assert.equal(await api.acceptTeamInvitation(newInvite.id, newInvite.token), true);
    const linked = await identity.getVerifiedTeamMerchantUserId({ id:state.authId, app_metadata:{} });
    assert.ok(linked);
    assert.equal((await db.query("select role from merchant_workspace_memberships where merchant_user_id=$1", [linked])).rows[0].role, "manager");
    env.OKADO_TEAMS_ENABLED = "false"; const before = calls;
    assert.equal(await api.changeTeamAccess({ userId:"recipient", action:"revoke", role:null, locations:[] }), false);
    assert.equal(calls, before);
  } finally { await db.close(); }
});

test("verification email is separately disabled, token-bound, and uses the existing Auth provider", async () => {
  const env = { OKADO_TEAMS_ENABLED:"true", NODE_ENV:"production" }; let sends = 0; let observed;
  class FakeNextResponse extends Response {
    constructor(body, options) { super(body, options); const values = []; this.cookies = { set: value => values.push(value), getAll: () => values }; }
    static json(body, options = {}) { return new FakeNextResponse(JSON.stringify(body), options); }
  }
  const route = load("../app/api/team/verify-email/route.ts", {
    "next/server":{ NextResponse:FakeNextResponse },
    "@/lib/request-security": { assertTrustedMutationRequest: req => { if (req.headers.get("origin") !== "https://app.okado.app") throw new Error("origin"); } },
    "@/lib/public-security-store": { assertPersistentPublicRateLimit: async () => {} },
    "@/lib/supabase-server-auth": { createRouteSupabaseClient: ({ response }) => ({ auth: { signInWithOtp: async params => {
      sends++; observed = params; response.cookies.set({ name:"pkce", value:"fixture" }); return { error:null };
    } } }) },
    "@/lib/team-access-server": { resolveTeamInvitationEmail: async (id, token) => id === "fixture" && token === "valid" ? "invite@example.test" : null },
    "@/lib/team-request":load("./team-request.ts", {}, env),
  }, env);
  const request = (id, token) => { const body = JSON.stringify({ id, token }); return new Request("https://app.okado.app/api/team/verify-email", {
    method:"POST", headers:{ origin:"https://app.okado.app", "content-type":"application/json", "content-length":String(Buffer.byteLength(body)) }, body,
  }); };
  assert.equal((await route.POST(request("fixture","valid"))).status, 404); assert.equal(sends, 0);
  env.OKADO_TEAM_EMAIL_ENABLED = "true";
  assert.equal((await route.POST(request("fixture","invalid"))).status, 404); assert.equal(sends, 0);
  const response = await route.POST(request("fixture","valid")); assert.equal(response.status, 200); assert.equal(sends, 1);
  assert.equal(observed.email, "invite@example.test"); assert.equal(observed.options.shouldCreateUser, true);
  assert.equal(observed.options.emailRedirectTo, "https://app.okado.app/api/team/confirm");
  assert.equal(response.cookies.getAll()[0].name, "pkce");
});

test("verification callback consumes one code and only then retains the verified session", async () => {
  const env = { OKADO_TEAMS_ENABLED:"true", OKADO_TEAM_EMAIL_ENABLED:"true", NODE_ENV:"production" }; let exchanges = 0;
  class FakeNextResponse extends Response {
    constructor(body, options) { super(body, options); const values = []; this.cookies = { set: value => values.push(value), getAll: () => values }; }
    static redirect(url, options = {}) { return new FakeNextResponse(null, { status:307, headers:{ ...options.headers, location:String(url) } }); }
  }
  const route = load("../app/api/team/confirm/route.ts", {
    "next/server":{ NextResponse:FakeNextResponse },
    "@/lib/session-security-server": { setSessionSecurityCookies: response => response.cookies.set({ name:"security", value:"fixture" }) },
    "@/lib/supabase-server-auth": { createRouteSupabaseClient: ({ response }) => ({ auth: { exchangeCodeForSession: async code => {
      exchanges++; response.cookies.set({ name:"session", value:"fixture" });
      return { error:null, data:{ user:{ email:"person@example.test", email_confirmed_at:code === "good" ? "2026-01-01T00:00:00Z" : null } } };
    } } }) },
  }, env);
  const request = query => new Request(`https://app.okado.app/api/team/confirm?${query}`);
  assert.match((await route.GET(request("code=good&code=other"))).headers.get("location"), /error=1/); assert.equal(exchanges, 0);
  const bad = await route.GET(request("code=bad")); assert.match(bad.headers.get("location"), /error=1/); assert.equal(bad.cookies.getAll().length, 0);
  const good = await route.GET(request("code=good")); assert.equal(good.headers.get("location"), "https://app.okado.app/team/verified");
  assert.deepEqual(good.cookies.getAll().map(cookie => cookie.name), ["session", "security"]);
  env.OKADO_TEAM_EMAIL_ENABLED = "false"; assert.equal((await route.GET(request("code=good"))).status, 404);
});

test("team route rejects disabled, foreign-origin and malformed requests before actions", async () => {
  const env = {}; let calls = 0;
  const requestHelper = load("./team-request.ts", {}, env);
  const actions = { issueTeamInvitation: async () => { calls++; return { id:"fixture", token:"secret" }; },
    revokeTeamInvitation: async () => { calls++; return true; }, acceptTeamInvitation: async () => { calls++; return true; },
    changeTeamAccess: async () => { calls++; return true; } };
  const route = load("../app/api/team/route.ts", {
    "@/lib/team-access-server": actions,
    "@/lib/request-security": { assertTrustedMutationRequest: req => { if (req.headers.get("origin") !== "https://example.test") throw new Error("origin"); } },
    "@/lib/public-security-store": { assertPersistentPublicRateLimit: async () => {} },
    "@/lib/team-request":requestHelper,
  }, env);
  const request = (body, origin = "https://example.test") => new Request("https://example.test/api/team", {
    method:"POST", headers:{ origin, "content-type":"application/json", "content-length":String(Buffer.byteLength(body)) }, body,
  });
  const valid = JSON.stringify({ action:"issue", email:"recipient@example.test", role:"cashier", locations:["site-a"] });
  assert.equal((await route.POST(request(valid))).status, 404); assert.equal(calls, 0);
  env.OKADO_TEAMS_ENABLED = "true";
  assert.equal((await route.POST(request(valid, "https://foreign.test"))).status, 403); assert.equal(calls, 0);
  assert.equal((await route.POST(request(JSON.stringify({ action:"issue", locations:"site-a" })))).status, 400); assert.equal(calls, 0);
  const tooLarge = new Request("https://example.test/api/team", { method:"POST", headers:{ origin:"https://example.test", "content-type":"application/json", "content-length":"10" }, body:"x".repeat(9000) });
  assert.equal((await route.POST(tooLarge)).status, 404); assert.equal(calls, 0);
  const success = await route.POST(request(valid)); assert.equal(success.status, 201);
  assert.equal(success.headers.get("cache-control"), "private, no-store"); assert.equal(success.headers.get("referrer-policy"), "no-referrer");
  assert.equal(calls, 1);
});

test("team sign-in requires the flag, a trusted origin and confirmed Auth before issuing cookies", async () => {
  const env = {}; let calls = 0; let confirmed = false;
  class FakeNextResponse extends Response {
    constructor(body, options) { super(body, options); const values = []; this.cookies = { set: value => values.push(value), getAll: () => values }; }
    static json(body, options = {}) { return new FakeNextResponse(JSON.stringify(body), options); }
  }
  const route = load("../app/api/team/session/route.ts", {
    "next/server":{ NextResponse:FakeNextResponse },
    "@/lib/request-security": { assertTrustedMutationRequest: req => { if (req.headers.get("origin") !== "https://example.test") throw new Error("origin"); } },
    "@/lib/public-security-store": { assertPersistentPublicRateLimit: async () => {} },
    "@/lib/session-security-server": { setSessionSecurityCookies: response => response.cookies.set({ name:"security", value:"fixture" }) },
    "@/lib/supabase-server-auth": { createRouteSupabaseClient: ({ response }) => ({ auth: { signInWithPassword: async ({ email }) => {
      calls++; response.cookies.set({ name:"session", value:"fixture" });
      return { error:null, data:{ user:{ email, email_confirmed_at:confirmed ? "2026-01-01T00:00:00Z" : null } } };
    } } }) },
    "@/lib/team-request":load("./team-request.ts", {}, env),
  }, env);
  const body = JSON.stringify({ email:"user@example.test", password:"fixture-password" });
  const request = origin => new Request("https://example.test/api/team/session", { method:"POST", headers:{ origin, "content-type":"application/json", "content-length":String(Buffer.byteLength(body)) }, body });
  assert.equal((await route.POST(request("https://example.test"))).status, 404); assert.equal(calls, 0);
  env.OKADO_TEAMS_ENABLED = "true";
  assert.equal((await route.POST(request("https://foreign.test"))).status, 401); assert.equal(calls, 0);
  const rejected = await route.POST(request("https://example.test")); assert.equal(rejected.status, 401); assert.equal(rejected.cookies.getAll().length, 0);
  confirmed = true;
  const accepted = await route.POST(request("https://example.test")); assert.equal(accepted.status, 200);
  assert.deepEqual(accepted.cookies.getAll().map(cookie => cookie.name), ["session", "security"]);
});
