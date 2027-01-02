import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import ts from "typescript";
const require = createRequire(import.meta.url);
function load(path, dependencies, env) {
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, process: { env }, require: name => dependencies[name] ?? require(name) });
  return mod.exports;
}
test("la caisse fidélité refuse les flags inactifs avant le stockage", async () => {
  const env = { OKADO_LOYALTY_CHECKOUT_ENABLED: "false" };
  const state = { reads: 0, enabled: true, allowed: true };
  const request = {};
  const page = load("../app/(merchant)/caisse/fidelite/page.tsx", {
    "next/navigation": { notFound: () => { throw new Error("NOT_FOUND"); } },
    "@/components/merchant/loyalty-checkout": { LoyaltyCheckout: () => null },
    "@/lib/auth": { getAuthenticatedMerchantRequest: async () => request },
    "@/lib/loyalty-identity-server": { loyaltyEnabled: () => state.enabled },
    "@/lib/loyalty-scope-server": { resolveLoyaltyContext: async (capability, verified) => {
      assert.equal(capability, "loyalty_card_read");
      assert.equal(verified, request);
      state.reads++;
      return state.allowed ? {} : null;
    } },
  }, env);
  await assert.rejects(() => page.default(), /NOT_FOUND/); assert.equal(state.reads, 0);
  env.OKADO_LOYALTY_CHECKOUT_ENABLED = "true"; state.enabled = false;
  await assert.rejects(() => page.default(), /NOT_FOUND/); assert.equal(state.reads, 0);
  state.enabled = true; state.allowed = false;
  await assert.rejects(() => page.default(), /NOT_FOUND/); assert.equal(state.reads, 1);
  state.allowed = true; assert.ok(await page.default());
});
