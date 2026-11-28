import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);

function load(relative, dependencies = {}) {
  const testModule = { exports: {} };
  const compiled = ts.transpileModule(readFileSync(new URL(relative, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;

  vm.runInNewContext(compiled, {
    module: testModule,
    exports: testModule.exports,
    process,
    Buffer,
    Date,
    Map,
    Set,
    Error,
    crypto,
    Headers,
    Request,
    Response,
    URL,
    require: (name) => (name in dependencies ? dependencies[name] : require(name)),
  });

  return testModule.exports;
}

function createHandler({ context = { campaignId: "campaign-test", status: "available" }, limitError = null } = {}) {
  const state = { limits: [], lookups: [], logs: [] };
  const route = load("../app/api/public/redeem/[code]/route.ts", {
    "next/server": { NextResponse: { json: Response.json.bind(Response) } },
    "@/lib/request-security": {
      assertTrustedMutationRequest: () => undefined,
      getRequestSecurityErrorStatus: () => 400,
    },
    "@/lib/public-security-store": {
      assertPersistentPublicRateLimit: async (request, options) => {
        state.limits.push({ requestUrl: request.url, ...options });
        if (limitError) throw limitError;
      },
    },
    "@/lib/product-analytics": { captureProductEvent: async () => undefined, merchantDistinctId: () => "" },
    "@/lib/public-redemption-context": { toPublicRedemptionView: (value) => ({ status: value.status }) },
    "@/lib/support-log": { logSupportEvent: (...args) => state.logs.push(args) },
    "@/lib/store": {
      getPublicRedemptionContext: async (code) => {
        state.lookups.push(code);
        return context;
      },
      redeemMerchantLeadPrizeFromCashier: async () => ({}),
      verifyPublicRedemptionPin: async () => true,
    },
  });

  return { ...state, state, GET: route.GET };
}

function makeRequest(code = "SORA-AB12CD34") {
  return new Request(`https://app.okado.test/api/public/redeem/${code}`, {
    headers: { "x-real-ip": "203.0.113.5", "user-agent": "Test Browser" },
  });
}

const params = (code) => ({ params: Promise.resolve({ code }) });

test("la consultation publique applique le quota partagé avant la recherche par code", async () => {
  const handler = createHandler();
  const response = await handler.GET(makeRequest(), params("SORA-AB12CD34"));

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.deepEqual(await response.json(), { context: { status: "available" } });
  assert.deepEqual(handler.state.limits, [{
    requestUrl: "https://app.okado.test/api/public/redeem/SORA-AB12CD34",
    key: "public-redemption-lookup",
    limit: 60,
    windowMs: 300_000,
    requirePersistentStore: true,
  }]);
  assert.deepEqual(handler.state.lookups, ["SORA-AB12CD34"]);
});

test("un code inconnu consomme le même quota générique que tout autre code", async () => {
  const handler = createHandler({ context: null });
  const response = await handler.GET(makeRequest("UNKNOWN-CODE"), params("UNKNOWN-CODE"));

  assert.equal(response.status, 404);
  assert.deepEqual(handler.state.limits.map(({ key }) => key), ["public-redemption-lookup"]);
  assert.deepEqual(handler.state.lookups, ["UNKNOWN-CODE"]);
});

test("une limite renvoie 429 et Retry-After sans lire le gain ni divulguer l'erreur", async () => {
  const privateDetail = new Error("Trop de tentatives pour un code privé");
  privateDetail.status = 429;
  privateDetail.retryAfterSeconds = 42;
  const handler = createHandler({ limitError: privateDetail });
  const response = await handler.GET(makeRequest(), params("SORA-AB12CD34"));
  const body = await response.text();

  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "42");
  assert.match(body, /Trop de consultations/);
  assert.doesNotMatch(body, /code privé|SORA-AB12CD34/);
  assert.deepEqual(handler.state.lookups, []);
});

test("une panne du limiteur renvoie une erreur générique 503 avec reprise contrôlée", async () => {
  const handler = createHandler({ limitError: new Error("Rate limit indisponible: private database detail") });
  const response = await handler.GET(makeRequest(), params("SORA-AB12CD34"));
  const body = await response.text();

  assert.equal(response.status, 503);
  assert.equal(response.headers.get("retry-after"), "30");
  assert.match(body, /temporairement indisponible/);
  assert.doesNotMatch(body, /private database detail|SORA-AB12CD34/);
  assert.deepEqual(handler.state.lookups, []);
});
