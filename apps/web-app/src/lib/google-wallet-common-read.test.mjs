import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { readGoogleWalletProjection, resolveGoogleWalletForCheckout } from "./google-wallet-common-read.ts";
import { googleProjectionFromShared } from "./google-wallet-common-bridge.ts";
import { newWalletMaterial, walletReferenceDigest } from "./google-wallet-rotating.ts";
const root = new URL("../../../../", import.meta.url);
const read = p => readFile(new URL(p, root), "utf8");
const scope = "00000000-0000-0000-0000-000000000001", program = "00000000-0000-0000-0000-000000000003", auth = "00000000-0000-0000-0000-000000000099";

test("RPC communes : émission Google, projection P1-08, isolation, restriction, révocation et réémission", async () => {
 const db = new PGlite();
 try {
  for (const p of ["apps/web-app/src/lib/wallet-issue-1076-fixture.sql", "apps/web-app/src/lib/wallet-resolve-1076-fixture.sql", "supabase/migrations/20261225100000_wallet_cards_1076.sql", "supabase/migrations/20261225110000_wallet_projection_1076.sql", "supabase/migrations/20261225160000_wallet_issue_1076.sql", "supabase/migrations/20261225170000_wallet_resolve_1076.sql", "supabase/migrations/20261225180000_wallet_revoke_1076.sql"]) await db.exec(await read(p));
  const first = newWalletMaterial(), next = newWalletMaterial();
  const digest = walletReferenceDigest(first.reference), nextDigest = walletReferenceDigest(next.reference);
  const issue = async (provider, d) => (await db.query("select wallet_issue_1076($1,$2,$3,$4,$5,$6) id", ["w",scope,"a".repeat(64),program,provider,d])).rows[0].id;
  const card = await issue("google", digest); assert.ok(card); assert.equal(await issue("google", digest), card);
  const apple = await issue("apple", "c".repeat(64)); assert.ok(apple);
  const rpc = async (name, args) => {
    const keys = name === "wallet_read_1076" ? ["p_workspace","p_scope","p_program","p_provider","p_digest","p_session_digest"] : ["p_auth","p_workspace","p_location","p_scope","p_program","p_provider","p_digest"];
    try {const result = await db.query(`select ${name}(${keys.map((_,i)=>`$${i+1}`).join(",")}) value`, keys.map(k=>args[k])); return {data:result.rows[0].value,error:null};} catch {return {data:null,error:true};}
  };
  const base = {workspace:"w",scope,program,digest};
  const expected = {commerce:"Test",threshold:5,stamps:1,reward:"frozen",conditions:"old terms",availableRewards:1};
  const readCard = params => readGoogleWalletProjection(rpc,{...base,sessionDigest:"a".repeat(64),...params});
  const checkout = params => resolveGoogleWalletForCheckout(rpc,{...base,auth,site:"site",...params});
  assert.deepEqual(await readCard({}), expected);
  assert.equal(googleProjectionFromShared({version:"fixture",card:await readCard({})}).loyaltyPoints.balance.string,"1 / 5");
  assert.equal((await checkout({})).cardId,card);
  assert.equal(await readCard({workspace:"other"}),null);
  assert.equal(await checkout({site:"other"}),null);
  assert.equal(await readCard({digest:"c".repeat(64)}),null);
  await db.exec(`insert into restrictions values ('w','${scope}','00000000-0000-0000-0000-000000000002')`);
  assert.equal(await readCard({}),null); assert.equal(await checkout({}),null); await db.exec("delete from restrictions");
  const replace = async d => (await db.query("select wallet_replace_1076($1,$2,$3,$4,$5,$6,$7) id",["w",scope,"a".repeat(64),program,"google",digest,d])).rows[0].id;
  const successor = await replace(nextDigest); assert.ok(successor); assert.notEqual(successor,card); assert.equal(await replace(nextDigest),successor);
  assert.equal(await readCard({}),null); assert.equal(await checkout({}),null);
  assert.deepEqual(await readCard({digest:nextDigest}),expected);
  const appleRead = (await db.query("select wallet_read_1076($1,$2,$3,$4,$5,$6) value",["w",scope,program,"apple","c".repeat(64),"a".repeat(64)])).rows[0].value;
  assert.deepEqual(appleRead,expected);
 } finally {await db.close();}
});

test("refuse les erreurs et projections malformées sans fuite", async () => {
 const args={workspace:"w",scope:"s",program:"p",digest:"a".repeat(64),sessionDigest:"b".repeat(64)};
 assert.equal(await readGoogleWalletProjection(async()=>{throw Error("secret");},args),null);
 assert.equal(await readGoogleWalletProjection(async()=>({data:{commerce:"x"},error:null}),args),null);
 assert.equal(await readGoogleWalletProjection(async()=>({data:null,error:true}),args),null);
});
