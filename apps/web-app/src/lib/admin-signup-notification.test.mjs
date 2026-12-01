import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const { NextResponse } = require("next/server");

function load(relativePath, dependencies) {
  const mod = { exports: {} };
  const source = readFileSync(new URL(relativePath, import.meta.url), "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  vm.runInNewContext(output, {
    module: mod,
    exports: mod.exports,
    URL,
    Request,
    Response,
    process,
    require: (name) => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency ${name}`);
      return dependencies[name];
    },
  });

  return mod.exports;
}

function onboardingFixture({ onboardingCompleted = false, notifyFailure = false } = {}) {
  const state = { deferred: [], notifications: [], logs: [] };
  const session = {
    merchant: { id: "merchant-test", onboardingCompleted },
    user: {
      id: "user-test",
      merchantId: "merchant-test",
      firstName: "Camille",
      lastName: "Martin",
      email: "camille@example.test",
      password: "never-include-this",
      authProvider: "google",
    },
  };
  const route = load("../app/api/onboarding/route.ts", {
    "next/server": {
      NextResponse,
      after: (callback) => state.deferred.push(callback),
    },
    "@/lib/auth": { getAuthenticatedSession: async () => session },
    "@/lib/admin-notifications": {
      notifyAdministratorsOfMerchantSignup: async (input) => {
        state.notifications.push(input);
        if (notifyFailure) throw new Error("provider unavailable");
      },
    },
    "@/lib/brevo": {
      emitBrevoOnboardingMilestone: async () => undefined,
      syncMerchantContactToBrevo: async () => "not_configured",
    },
    "@/lib/merchant-input": { parseMerchantOnboardingInput: (input) => input },
    "@/lib/product-analytics": {
      captureProductEvent: async () => undefined,
      merchantDistinctId: () => "merchant-test:user-test",
    },
    "@/lib/request-security": {
      assertTrustedMutationRequest: () => undefined,
      getRequestSecurityErrorStatus: () => 400,
    },
    "@/lib/store": {
      updateMerchantOnboarding: async () => ({
        id: "merchant-test",
        companyName: "Institut Démo",
        contactName: "Camille Martin",
        industry: "Beauté",
        city: "Lille",
        restaurantEmail: "contact@example.test",
        onboardingCompleted: true,
      }),
    },
    "@/lib/support-log": {
      logSupportEvent: async (...args) => state.logs.push(args),
    },
  });

  return { route, state };
}

test("notifie les administrateurs après la première finalisation", async () => {
  const { route, state } = onboardingFixture();
  const request = new Request("https://app.okado.app/api/onboarding", {
    method: "POST",
    headers: { origin: "https://app.okado.app", "content-type": "application/json" },
    body: JSON.stringify({ companyName: "Institut Démo", redemptionPin: "1234" }),
  });

  const response = await route.POST(request);
  assert.equal(response.status, 200);
  assert.equal(state.notifications.length, 0, "notification is deferred until after the response");
  await state.deferred[0]();

  assert.equal(state.notifications.length, 1);
  assert.equal(state.notifications[0].provider, "google");
  assert.equal(state.notifications[0].origin, "https://app.okado.app");
  assert.equal(state.notifications[0].idempotencyKey, "admin-signup-onboarding/merchant-test");
  assert.equal(state.notifications[0].merchant.companyName, "Institut Démo");
});

test("ne renvoie pas de notification pour un compte déjà finalisé", async () => {
  const { route, state } = onboardingFixture({ onboardingCompleted: true });
  const response = await route.POST(new Request("https://app.okado.app/api/onboarding", {
    method: "POST",
    headers: { origin: "https://app.okado.app", "content-type": "application/json" },
    body: JSON.stringify({ companyName: "Institut Démo" }),
  }));

  assert.equal(response.status, 200);
  await state.deferred[0]();
  assert.equal(state.notifications.length, 0);
});

test("un échec d’envoi ne bloque pas la finalisation et est journalisé", async () => {
  const { route, state } = onboardingFixture({ notifyFailure: true });
  const response = await route.POST(new Request("https://app.okado.app/api/onboarding", {
    method: "POST",
    headers: { origin: "https://app.okado.app", "content-type": "application/json" },
    body: JSON.stringify({ companyName: "Institut Démo" }),
  }));

  assert.equal(response.status, 200);
  await state.deferred[0]();
  assert.equal(state.notifications.length, 1);
  assert.ok(state.logs.some(([level, event]) => level === "warn" && event === "merchant_signup_admin_notification_failed"));
});

test("le mail est adressé aux administrateurs et omet les champs vides et le PIN", async () => {
  let sent;
  class Resend {
    constructor() {
      this.emails = {
        send: async (...args) => {
          sent = args;
          return { data: { id: "email-test" } };
        },
      };
    }
  }
  const { notifyAdministratorsOfMerchantSignup } = load("./admin-notifications.ts", {
    resend: { Resend },
    "@/lib/admin": { getSaasAdminEmails: () => ["admin1@example.test", "admin2@example.test"] },
  });
  const previousApiKey = process.env.RESEND_API_KEY;
  const previousFrom = process.env.RESEND_FROM_EMAIL;
  process.env.RESEND_API_KEY = "test-key";
  process.env.RESEND_FROM_EMAIL = "notifications@example.test";

  try {
    await notifyAdministratorsOfMerchantSignup({
      merchant: {
        id: "merchant-test",
        companyName: "Institut <Démo>",
        contactName: "Camille Martin",
        industry: "Beauté",
        city: "Lille",
        restaurantEmail: "contact@example.test",
        redemptionPin: "1234",
      },
      user: {
        id: "user-test",
        merchantId: "merchant-test",
        firstName: "Camille",
        lastName: "Martin",
        email: "camille@example.test",
        password: "never-include-this",
        createdAt: "2026-12-01T10:00:00Z",
      },
      origin: "https://app.okado.app",
      provider: "email",
      idempotencyKey: "admin-signup-onboarding/merchant-test",
    });
  } finally {
    if (previousApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousApiKey;
    if (previousFrom === undefined) delete process.env.RESEND_FROM_EMAIL;
    else process.env.RESEND_FROM_EMAIL = previousFrom;
  }

  assert.deepEqual(sent[0].to, ["admin1@example.test", "admin2@example.test"]);
  assert.match(sent[0].text, /Lille/);
  assert.match(sent[0].html, /Institut &lt;Démo&gt;/);
  assert.doesNotMatch(sent[0].text + sent[0].html, /1234|never-include-this/);
  assert.doesNotMatch(sent[0].html, /Ville : <\/li>/);
  assert.equal(sent[1].idempotencyKey, "admin-signup-onboarding/merchant-test");
});
