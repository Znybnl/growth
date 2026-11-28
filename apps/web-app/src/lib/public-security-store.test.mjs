import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);

function load(dependencies = {}) {
  const testModule = { exports: {} };
  const compiled = ts.transpileModule(readFileSync(new URL("./public-security-store.ts", import.meta.url), "utf8"), {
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
    require: (name) => (name in dependencies ? dependencies[name] : require(name)),
  });

  return testModule.exports;
}

function makeHarness({ configured = true, result = { allowed: true, retry_after_seconds: 1 }, rpcError = null } = {}) {
  const state = { rpcCalls: [], fallbackCalls: [] };
  const dependencies = {
    "@/lib/public-api": {
      assertDailyParticipationDeviceLock: () => undefined,
      assertPublicRateLimit: (request, options) => state.fallbackCalls.push({ request, options }),
      createDailyParticipationError: () => new Error("Daily lock"),
      createPublicRateLimitError: (retryAfterSeconds) => Object.assign(new Error("Trop de tentatives."), {
        status: 429,
        retryAfterSeconds,
      }),
      getPublicClientFingerprint: (request) => `${request.headers.get("x-real-ip")}|${request.headers.get("user-agent")}`,
    },
    "@/lib/supabase": {
      isSupabaseConfigured: () => configured,
      getSupabaseAdmin: () => ({
        rpc: async (...args) => {
          state.rpcCalls.push(args);
          return { data: [{ ...result }], error: rpcError };
        },
      }),
    },
  };
  return { state, store: load(dependencies) };
}

function makeRequest(ip = "203.0.113.5", userAgent = "Test Browser", code = "SORA-AB12CD34") {
  return new Request(`https://app.okado.test/api/public/redeem/${code}`, {
    headers: { "x-real-ip": ip, "user-agent": userAgent },
  });
}

test("le limiteur Supabase utilise une clé client hachée, sans code, commune aux instances", async () => {
  const harness = makeHarness();
  await harness.store.assertPersistentPublicRateLimit(makeRequest(), {
    key: "public-redemption-lookup",
    limit: 60,
    windowMs: 300_000,
    requirePersistentStore: true,
  });

  assert.equal(harness.state.rpcCalls.length, 1);
  assert.equal(harness.state.rpcCalls[0][0], "consume_public_rate_limit");
  const [key, limit, windowSeconds] = Object.values(harness.state.rpcCalls[0][1]);
  assert.match(key, /^public-redemption-lookup:[a-f\d]{64}$/);
  assert.equal(key.includes("203.0.113.5"), false);
  assert.equal(key.includes("SORA-"), false);
  assert.equal(limit, 60);
  assert.equal(windowSeconds, 300);
  assert.deepEqual(harness.state.fallbackCalls, []);
});

test("le compteur de quota est indépendant du code demandé et sépare les clients", async () => {
  const first = makeHarness();
  await first.store.assertPersistentPublicRateLimit(makeRequest(), {
    key: "public-redemption-lookup", limit: 60, windowMs: 300_000, requirePersistentStore: true,
  });
  const second = makeHarness();
  await second.store.assertPersistentPublicRateLimit(makeRequest(), {
    key: "public-redemption-lookup", limit: 60, windowMs: 300_000, requirePersistentStore: true,
  });
  const anotherCode = makeHarness();
  await anotherCode.store.assertPersistentPublicRateLimit(makeRequest("203.0.113.5", "Test Browser", "UNKNOWN-CODE"), {
    key: "public-redemption-lookup", limit: 60, windowMs: 300_000, requirePersistentStore: true,
  });
  const anotherClient = makeHarness();
  await anotherClient.store.assertPersistentPublicRateLimit(makeRequest("203.0.113.6"), {
    key: "public-redemption-lookup", limit: 60, windowMs: 300_000, requirePersistentStore: true,
  });

  assert.equal(first.state.rpcCalls[0][1].p_key, second.state.rpcCalls[0][1].p_key);
  assert.equal(first.state.rpcCalls[0][1].p_key, anotherCode.state.rpcCalls[0][1].p_key);
  assert.notEqual(first.state.rpcCalls[0][1].p_key, anotherClient.state.rpcCalls[0][1].p_key);
});

test("une réponse limitée transmet un refus 429 et son délai de reprise", async () => {
  const harness = makeHarness({ result: { allowed: false, retry_after_seconds: 37 } });

  await assert.rejects(
    harness.store.assertPersistentPublicRateLimit(makeRequest(), {
      key: "public-redemption-lookup", limit: 60, windowMs: 300_000, requirePersistentStore: true,
    }),
    (error) => error.status === 429 && error.retryAfterSeconds === 37,
  );
});

test("le mode production échoue fermé sans stockage partagé au lieu d'utiliser la mémoire", async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    const harness = makeHarness({ configured: false });
    await assert.rejects(
      harness.store.assertPersistentPublicRateLimit(makeRequest(), {
        key: "public-redemption-lookup", limit: 60, windowMs: 300_000, requirePersistentStore: true,
      }),
      /Rate limit indisponible/,
    );
    assert.deepEqual(harness.state.fallbackCalls, []);
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});

test("une erreur RPC est transformée en indisponibilité non sensible", async () => {
  const harness = makeHarness({ rpcError: { message: "private database detail" } });

  await assert.rejects(
    harness.store.assertPersistentPublicRateLimit(makeRequest(), {
      key: "public-redemption-lookup", limit: 60, windowMs: 300_000, requirePersistentStore: true,
    }),
    (error) => error.message === "Rate limit indisponible." && !error.message.includes("private database detail"),
  );
});
