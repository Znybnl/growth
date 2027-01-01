import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { PGlite } from "@electric-sql/pglite";

const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
const migration = path => readFileSync(new URL(`../../../../supabase/${path}`, import.meta.url), "utf8");
function load(path, dependencies, env) {
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, Buffer, process: { env }, Request, Response, URL, console, require: name => dependencies[name] ?? (name === "server-only" ? {} : require(name)) });
  return mod.exports;
}
const scope = "00000000-0000-4000-8000-000000000001", other = "00000000-0000-4000-8000-000000000002";

test("routes réelles et SQL isolé : identité cliente, refus inter-scope, expiration et déconnexion", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table customer_scopes(id uuid primary key,workspace_id text not null,status text not null,unique(workspace_id,id));
      insert into customer_scopes values ('${scope}','a','active'),('${other}','b','active');`);
    await db.exec(migration("checks/20261221130000_loyalty_identity_pre.sql"));
    await db.exec(migration("migrations/20261221130000_loyalty_identity_1049.sql"));
    await db.exec(migration("checks/20261221130000_loyalty_identity_post.sql"));
    let dbCalls = 0, restricted = false;
    const admin = {
      async rpc(name, args) {
        dbCalls++;
        if (name === "loyalty_identity_restricted_1066") return { data: restricted, error: null };
        if (name === "loyalty_pilot_public_scope_1066") return { data: args.p_scope === scope, error: null };
        const values = name === "issue_loyalty_challenge" ? [args.p_id,args.p_scope,args.p_email,args.p_digest] : [args.p_id,args.p_scope,args.p_digest,args.p_session_digest];
        const result = await db.query(`select ${name}($1,$2,$3,$4) value`, values);
        return { data: result.rows[0].value, error: null };
      },
      from(table) {
        const filters = []; let update = null;
        const chain = {
          select() { return this; }, update(value) { update = value; return this; },
          eq(k,v) { filters.push([k,"=",v]); return this; },
          is(k,v) { assert.equal(v,null); filters.push([k,"is",null]); return this; },
          gt(k,v) { filters.push([k,">",v]); return this; },
          async result() {
            dbCalls++;
            assert.ok(["loyalty_sessions","customer_scopes"].includes(table));
            const values=[];
            const clauses=filters.map(([k,op,v])=> { assert.match(k,/^[a-z_]+$/); if (op === "is") return `${k} is null`; values.push(v); return `${k} ${op} $${values.length}`; });
            let sql;
            if (update) { values.push(update.revoked_at); sql=`update ${table} set revoked_at=$${values.length} where ${clauses.join(" and ")}`; }
            else sql=`select * from ${table} where ${clauses.join(" and ")}`;
            const result=await db.query(sql,values);
            return { data: result.rows[0] ?? null, error: null };
          },
          maybeSingle() { return this.result(); },
          then(resolve,reject) { return this.result().then(resolve,reject); },
        };
        return chain;
      },
    };
    const env = { NODE_ENV:"test", OKADO_LOYALTY_ENABLED:"true", OKADO_LOYALTY_SIMULATE_EMAIL:"true", OKADO_LOYALTY_CODE_SECRET:"x".repeat(32), OKADO_LOYALTY_TEST_MAILBOX_KEY:"k".repeat(32) };
    const sent=[];
    let commerceName = "Maison Douceur";
    class MockResend { emails={send:async value=> { sent.push(value); return { data:{id:"fixture"},error:null }; }}; }
    const crypto = load("./loyalty-identity-crypto.ts",{},env);
    const service = load("./loyalty-identity-service.ts",{"@/lib/loyalty-identity-crypto":crypto},env);
    const sender = load("./transactional-sender.ts",{},env);
    const server = load("./loyalty-identity-server.ts",{"@/lib/loyalty-identity-crypto":crypto,"@/lib/loyalty-identity-service":service,
      "@/lib/transactional-sender":sender,"@/lib/loyalty-commerce-name":{loyaltyCommerceName:async s=>s === scope ? commerceName : null},"@/lib/supabase":{getSupabaseAdmin:()=>admin},resend:{Resend:MockResend}},env);
    const route = load("../app/api/loyalty/identity/route.ts",{"@/lib/loyalty-identity-server":server,"@/lib/loyalty-identity-service":service},env);
    const post = (body, extra={}) => route.POST(new NextRequest("http://localhost:3000/api/loyalty/identity",{method:"POST",headers:{origin:"http://localhost:3000","content-type":"application/json",...extra},body:JSON.stringify(body)}));
    const get = (s,cookie="") => route.GET(new NextRequest(`http://localhost:3000/api/loyalty/identity?scope=${s}`,{headers:{cookie}}));
    const before=dbCalls; env.OKADO_LOYALTY_ENABLED="false";
    assert.equal((await post({action:"request",scope,email:"merchant@example.test"})).status,404); assert.equal(dbCalls,before);
    env.OKADO_LOYALTY_ENABLED="true";
    assert.equal((await post({action:"request",scope,email:"merchant@example.test"},{origin:"https://other.example.test"})).status,403);
    const request=await post({action:"request",scope,email:"merchant@example.test"}); assert.equal(request.status,200);
    const {challengeId}=await request.json();
    assert.equal((await post({action:"test-mailbox",scope,challengeId},{"x-okado-test-key":"wrong"})).status,404);
    const mail=await post({action:"test-mailbox",scope,challengeId},{"x-okado-test-key":"k".repeat(32)});
    const code=(await mail.json()).message.match(/\b\d{6}\b/)[0];
    assert.equal((await post({action:"test-mailbox",scope,challengeId},{"x-okado-test-key":"k".repeat(32)})).status,404);
    assert.equal((await post({action:"verify",scope:other,challengeId,code})).status,400);
    const verified=await post({action:"verify",scope,challengeId,code}); assert.equal(verified.status,200);
    const cookie=verified.headers.get("set-cookie");
    assert.match(cookie,/^okado-loyalty=/); assert.match(cookie,/HttpOnly/i); assert.match(cookie,/SameSite=strict/i);
    assert.doesNotMatch(cookie,/sb-|merchant|auth-token/i);
    // Exercise the existing merchant session resolver with only the loyalty cookie.
    let merchantResolutionCalls = 0;
    const merchantAuth = load("./auth.ts", {
      react: { cache: fn => fn },
      "next/navigation": { redirect: () => { throw new Error("REDIRECT"); } },
      "next/headers": { cookies: async () => ({ get: name => name === "okado-loyalty" ? { value: cookie.split(";")[0].split("=")[1] } : undefined }) },
      "@/lib/server-performance": { measureServerStage: async (_name, fn) => fn() },
      "@/lib/merchant-account-repository": { MerchantAccessError: class extends Error {}, readMerchantReplayIdentity: async () => null, resolveMerchantSessionFromAuthUser: async () => { merchantResolutionCalls++; return {}; } },
      "@/lib/session-security": { SESSION_INACTIVITY_MS: 1000, SESSION_MAX_AGE_MS: 1000, SESSION_LAST_ACTIVITY_COOKIE: "activity", SESSION_STARTED_COOKIE: "started" },
      "@/lib/supabase-server": { createAppRouterSupabaseServerClient: async () => ({ auth: { getUser: async () => ({ data: { user: null }, error: null }) } }) },
      "@/lib/supabase-auth-config": { LEGACY_SESSION_COOKIE: "merchant-cookie" },
    }, { NEXT_PUBLIC_SUPABASE_URL: "https://synthetic.example.test", NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture" });
    assert.equal(await merchantAuth.getAuthenticatedSession(), null);
    assert.equal(merchantResolutionCalls, 0);
    assert.equal((await (await get(scope,cookie)).json()).authenticated,true);
    restricted=true; assert.equal((await (await get(scope,cookie)).json()).authenticated,false); restricted=false;
    assert.equal((await (await get(other,cookie)).json()).authenticated,false);
    assert.equal((await post({action:"verify",scope,challengeId,code})).status,400);
    await db.exec("update loyalty_sessions set expires_at=now()-interval '1 second'");
    assert.equal((await (await get(scope,cookie)).json()).authenticated,false);
    await db.exec("update loyalty_sessions set expires_at=now()+interval '1 day'");
    assert.equal((await post({action:"logout",scope},{cookie})).status,200);
    assert.equal((await (await get(scope,cookie)).json()).authenticated,false);
    // Identical merchant email never creates Auth users, workspaces or billing records:
    // only the three isolated loyalty tables exist in this synthetic fixture.
    assert.equal((await db.query("select count(*)::int n from loyalty_identities where email='merchant@example.test'")).rows[0].n,1);
    env.NODE_ENV="production"; delete env.OKADO_LOYALTY_EMAIL_MODE;
    assert.equal((await post({action:"request",scope,email:"x@example.test"})).status,404);
    env.OKADO_LOYALTY_EMAIL_MODE="resend"; env.RESEND_API_KEY="synthetic"; env.RESEND_FROM_EMAIL="Okado <noreply@example.test>";
    const liveBranch=await post({action:"request",scope,email:"new@example.test"});
    assert.equal(liveBranch.status,200); assert.equal(sent.length,1);
    assert.equal(sent[0].from,"Okado <noreply@example.test>");
    env.OKADO_TRANSACTIONAL_SENDER_ENABLED="true";
    delete env.RESEND_FROM_EMAIL;
    const codeRequest = { action: "request", scope, email: "configured@example.test" };
    const initial = await post(codeRequest);
    const resend = await post(codeRequest);
    assert.equal(initial.status, 200);
    assert.equal(resend.status, 200);
    assert.notEqual((await initial.json()).challengeId, (await resend.json()).challengeId);
    assert.equal(sent.length, 3);
    for (const message of sent.slice(1)) {
      assert.equal(message.from, "Maison Douceur <contact@okado.app>");
      assert.equal(message.replyTo, "contact@okado.app");
      assert.equal(message.to, codeRequest.email);
      assert.match(message.text, /\b\d{6}\b/);
    }
    commerceName = null;
    assert.equal((await post(codeRequest)).status, 200);
    assert.equal(sent[3].from, "Okado <contact@okado.app>");
    assert.equal(sent[3].replyTo, "contact@okado.app");
    assert.equal((await post(codeRequest)).status, 200);
    assert.equal(sent.length, 4);
    assert.equal((await post({action:"test-mailbox",scope,challengeId},{"x-okado-test-key":"k".repeat(32)})).status,404);
    await db.exec(migration("rollback/20261221130000_loyalty_identity_1049.sql"));
    assert.equal((await db.query("select to_regclass('public.loyalty_sessions') as name")).rows[0].name,null);
  } finally { await db.close(); }
});
