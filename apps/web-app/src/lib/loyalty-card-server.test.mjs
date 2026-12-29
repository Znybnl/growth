import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
const require = createRequire(import.meta.url);

test("la carte refuse flag et jeton invalides puis délègue au contrôle transactionnel", async () => {
  const env = { OKADO_LOYALTY_CHECKOUT_ENABLED:"false" };
  let enabled = false, calls = [], response = null, failure = false;
  const dependencies = {
    "server-only": {},
    "@/lib/loyalty-identity-server": { loyaltyEnabled: () => enabled },
    "@/lib/loyalty-identity-crypto": { digestLoyaltySessionToken: value => { if (value !== "valid") throw new Error("invalid"); return "a".repeat(64); } },
    "@/lib/supabase": { getSupabaseAdmin: () => ({ rpc: async (name,args) => { calls.push({name,args}); return { data:response, error:failure ? {} : null }; } }) },
  };
  const mod = { exports:{} };
  const source = ts.transpileModule(readFileSync(new URL("./loyalty-card-server.ts",import.meta.url),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  vm.runInNewContext(source,{module:mod,exports:mod.exports,process:{env},require:name=>dependencies[name] ?? require(name)});
  assert.equal(await mod.exports.readLoyaltyCard("scope","valid"),null); assert.equal(calls.length,0);
  enabled=true; assert.equal(await mod.exports.readLoyaltyCard("scope","bad"),null); assert.equal(calls.length,0);
  assert.equal(await mod.exports.readLoyaltyCard("scope","valid"),null);
  assert.equal(calls[0].name,"loyalty_pilot_card_1066"); assert.equal(calls[0].args.p_checkout,false); assert.equal(calls[0].args.p_scope,"scope");
  response={programs:[]}; env.OKADO_LOYALTY_CHECKOUT_ENABLED="true";
  assert.equal(await mod.exports.readLoyaltyCard("scope","valid"),response); assert.equal(calls[1].args.p_checkout,true);
  failure=true; await assert.rejects(()=>mod.exports.readLoyaltyCard("scope","valid"),/Carte indisponible/);
});
