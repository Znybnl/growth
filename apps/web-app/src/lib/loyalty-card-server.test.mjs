import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
const require = createRequire(import.meta.url);

test("card reads only the verified client's scope and keeps frozen terms", async () => {
  const rows = {
    customer_scopes: [{ workspace_id:"a", id:"s", display_name:"Commerce" }],
    loyalty_identity_contacts_1058: [{ workspace_id:"a", scope_id:"s", identity_id:"i", contact_id:"c" }, { workspace_id:"b", scope_id:"t", identity_id:"j", contact_id:"d" }],
    loyalty_programs_1051: [{ workspace_id:"a", scope_id:"s", id:"p", active:true, threshold:5, reward_terms:{reward:"nouveau"} }, { workspace_id:"b", scope_id:"t", id:"q", active:true, threshold:3, reward_terms:{reward:"autre"} }],
    loyalty_cycles_1051: [{ workspace_id:"a", scope_id:"s", id:"x", program_id:"p", contact_id:"c", threshold:3, reward_terms:{reward:"figé"}, completed_at:null }, { workspace_id:"a", scope_id:"s", id:"y", program_id:"p", contact_id:"other", threshold:3, reward_terms:{reward:"privé"}, completed_at:null }],
    loyalty_rewards_1051: [{ workspace_id:"a", scope_id:"s", id:"reward-c", program_id:"p", contact_id:"c", reward_terms:{reward:"acquis", internal:"not exposed"}, awarded_at:"2026-01-01" }, { workspace_id:"a", scope_id:"s", id:"reward-other", program_id:"p", contact_id:"other", reward_terms:{reward:"privé"}, awarded_at:"2026-01-01" }],
    loyalty_reward_redemptions_1062: [{ reward_id:"reward-c",used_at:"2026-01-03" }, { reward_id:"reward-other",used_at:"2026-01-04" }],
    loyalty_program_sites_1051: [{ workspace_id:"a", scope_id:"s", program_id:"p", location_id:"site", active:true, selected:true }, { workspace_id:"a", scope_id:"s", program_id:"p", location_id:"removed", active:true, selected:false }],
    customer_scope_locations: [{ workspace_id:"a", scope_id:"s", location_id:"site", valid_from:"2020-01-01T00:00:00Z", valid_until:null }, { workspace_id:"a", scope_id:"s", location_id:"removed", valid_from:"2020-01-01T00:00:00Z", valid_until:null }],
    loyalty_stamps_1051: [{ workspace_id:"a", scope_id:"s", program_id:"p", contact_id:"c", cycle_id:"x" }, { workspace_id:"a", scope_id:"s", program_id:"p", contact_id:"other", cycle_id:"x" }],
    merchants: [{ workspace_id:"a", id:"site", company_name:"Commerce" }, { workspace_id:"a", id:"removed", company_name:"Retiré" }],
  };
  const calls = [];
  const db = { from(table) { calls.push(table); let data = rows[table].slice(); const query = {
    select() { return this; }, eq(k,v) { data = data.filter(x => x[k] === v); return this; }, in(k,v) { data = data.filter(x => v.includes(x[k])); return this; }, order() { return this; },
    maybeSingle() { return Promise.resolve({ data:data[0] || null, error:null }); }, then(resolve, reject) { return Promise.resolve({ data, error:null }).then(resolve,reject); },
  }; return query; } };
  const dependencies = { "server-only":{}, "@/lib/supabase":{getSupabaseAdmin:()=>db}, "@/lib/loyalty-identity-server":{readLoyaltySession:async (scope,token) => scope === "s" && token === "valid" ? {workspace_id:"a",identity_id:"i"} : null} };
  const mod = {exports:{}};
  const source = ts.transpileModule(readFileSync(new URL("./loyalty-card-server.ts",import.meta.url),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  const env = {};
  vm.runInNewContext(source,{module:mod,exports:mod.exports,process:{env},require:name=>dependencies[name] ?? require(name)});
  assert.equal(await mod.exports.readLoyaltyCard("t","valid"),null);
  const card = await mod.exports.readLoyaltyCard("s","valid");
  assert.equal(card.programs.length,1);
  assert.equal(card.programs[0].threshold,3);
  assert.equal(card.programs[0].reward,"figé");
  assert.equal(card.programs[0].stamps,1);
  assert.equal(card.programs[0].locations.join(","),"Commerce");
  assert.equal(card.programs[0].rewards.length,1);
  assert.equal(card.programs[0].rewards[0].terms.reward,"acquis");
  assert.equal(card.programs[0].rewards[0].terms.internal,undefined);
  assert.equal(calls.includes("loyalty_reward_redemptions_1062"),false);
  assert.equal(card.programs[0].rewards[0].status,undefined);
  env.OKADO_LOYALTY_CHECKOUT_ENABLED = "true";
  const withStatus = await mod.exports.readLoyaltyCard("s","valid");
  assert.equal(withStatus.programs[0].rewards[0].status,"used");
  assert.equal(withStatus.programs[0].rewards[0].usedAt,"2026-01-03");
  assert.equal(withStatus.programs[0].rewards[0].id,undefined);
  rows.loyalty_reward_redemptions_1062 = rows.loyalty_reward_redemptions_1062.filter(r=>r.reward_id!=="reward-c");
  assert.equal((await mod.exports.readLoyaltyCard("s","valid")).programs[0].rewards[0].status,"available");
  // A completed cycle starts the next display at zero while keeping rewards.
  rows.loyalty_cycles_1051[0].completed_at = "2026-01-02";
  const renewed = await mod.exports.readLoyaltyCard("s","valid");
  assert.equal(renewed.programs[0].stamps,0);
  assert.equal(renewed.programs[0].threshold,5);
  assert.equal(renewed.programs[0].reward,"nouveau");
  assert.equal(renewed.programs[0].rewards[0].terms.reward,"acquis");
  // An unavailable program still exposes the client's existing rights.
  rows.loyalty_programs_1051[0].active = false;
  assert.equal((await mod.exports.readLoyaltyCard("s","valid")).programs[0].active,false);
});
