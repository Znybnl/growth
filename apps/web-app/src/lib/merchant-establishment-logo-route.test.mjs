import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
const require = createRequire(import.meta.url);

test("le rattachement du logo respecte l’établissement, le workspace et le rôle", async () => {
  const calls = [];
  let session = null;
  let trusted = true;
  let failUpdate = false;
  const dependencies = {
    "@/lib/auth": { getAuthenticatedSession: async () => session },
    "@/lib/admin": { assertSaasAdminEmail: () => { throw Error("not admin"); } },
    "@/lib/admin-campaign-repository": {},
    "@/lib/merchant-access": { canAccessMerchantRole: (role, roles) => roles.includes(role) },
    "@/lib/supabase": { getSupabaseAdmin: () => ({
      from(table) {
        const filters = {};
        return {
          update(payload) { calls.push({ table, payload, filters }); return this; },
          eq(key, value) { filters[key] = value; return this; },
          select() { return this; },
          async maybeSingle() { return { data: failUpdate ? null : { id: filters.id }, error: null }; },
        };
      },
    }) },
    "@/lib/merchant-image-processing": {
      MAX_MERCHANT_IMAGE_SOURCE_BYTES: 4000,
      MerchantImageValidationError: class extends Error {},
      optimizeMerchantImage: async () => ({ buffer: Buffer.from("fixture"), width: 320, height: 320 }),
    },
    "@/lib/merchant-image-storage": {
      uploadMerchantImage: async ({ merchantId, kind }) => {
        calls.push({ merchantId, kind });
        return { url: "https://storage.example.test/" + merchantId + "/image.webp" };
      },
    },
    "@/lib/request-security": {
      assertTrustedMutationRequest() { if (!trusted) throw Error("invalid origin"); },
      getRequestSecurityErrorStatus: () => 403,
    },
  };
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(new URL("../app/api/merchant/images/route.ts", import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(source, { module: mod, exports: mod.exports, URL, File, Buffer, require: name => dependencies[name] ?? require(name) });

  function post({ locationId = "site-b", kind = "logo", purpose = "establishment-logo", accountMerchantId } = {}) {
    const body = new FormData();
    body.set("file", new File(["fixture"], "fixture.png"));
    body.set("kind", kind);
    if (purpose) body.set("purpose", purpose);
    if (locationId) body.set("locationId", locationId);
    if (accountMerchantId) body.set("accountMerchantId", accountMerchantId);
    return mod.exports.POST(new Request("https://app.example.test/api/merchant/images", { method:"POST", body }));
  }

  assert.equal((await post()).status, 401);
  session = { merchant:{id:"site-a"}, locations:[
    { merchant:{id:"site-a",workspaceId:"shop"}, role:"owner" },
    { merchant:{id:"site-b",workspaceId:"shop"}, role:"manager" },
  ] };
  assert.equal((await post()).status, 403);
  session.locations[1].role = "admin";
  assert.equal((await post({locationId:"other"})).status, 403);
  assert.equal((await post({kind:"background"})).status, 400);
  assert.equal((await post({accountMerchantId:"other"})).status, 400);
  trusted = false;
  assert.equal((await post()).status, 403);
  assert.equal(calls.length, 0);
  trusted = true;
  assert.equal((await post()).status, 201);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
    { merchantId:"site-b", kind:"logo" },
    { table:"merchants", payload:{logo_url:"https://storage.example.test/site-b/image.webp"},
      filters:{id:"site-b",workspace_id:"shop",location_status:"active"} },
  ]);
  failUpdate = true;
  assert.equal((await post()).status, 503);
  calls.length = 0;
  assert.equal((await post({ purpose:null, locationId:null })).status, 201);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].merchantId,"site-a");
});
