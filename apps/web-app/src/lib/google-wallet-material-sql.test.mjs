import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { googleWalletMaterialRepository } from "./google-wallet-material-repository.ts";
import { syntheticGoogleCode, validateGooglePresentation } from "./google-wallet-rotating.ts";
import { prepareGoogleWalletMaterial, recoverGoogleWalletMaterial } from "./google-wallet-keyring.ts";
const root=new URL("../../../../",import.meta.url), read=p=>readFile(new URL(p,root),"utf8");
const scope="00000000-0000-0000-0000-000000000001", program="00000000-0000-0000-0000-000000000003";
const ctx={workspace:"w",scope,program}, keyring={activeVersion:"v1",getKey:()=>Buffer.alloc(32,1)};
test("matériel Google privé : émission, répétition, révocation et réémission atomiques",async()=>{
 const db=new PGlite(); try {
  for(const p of ["apps/web-app/src/lib/wallet-issue-1076-fixture.sql","apps/web-app/src/lib/wallet-resolve-1076-fixture.sql","supabase/migrations/20261225100000_wallet_cards_1076.sql","supabase/migrations/20261225110000_wallet_projection_1076.sql","supabase/migrations/20261225160000_wallet_issue_1076.sql","supabase/migrations/20261225170000_wallet_resolve_1076.sql","supabase/migrations/20261225180000_wallet_revoke_1076.sql"]) await db.exec(await read(p));
  assert.ok(Object.values((await db.query(await read("scripts/precheck-google-wallet-material-1077.sql"))).rows[0]).every(Boolean));
  await db.exec(await read("supabase/migrations/20261225210000_google_wallet_material_1077.sql"));
  assert.ok(Object.values((await db.query(await read("scripts/check-google-wallet-material-1077.sql"))).rows[0]).every(Boolean));
  const rpc=async (name,a)=>{
   const names={google_wallet_issue_1077:["p_workspace","p_scope","p_session_digest","p_program","p_digest","p_key_version","p_reference","p_secret"],google_wallet_replace_1077:["p_workspace","p_scope","p_session_digest","p_program","p_old_digest","p_new_digest","p_key_version","p_reference","p_secret"],google_wallet_material_read_1077:["p_workspace","p_scope","p_session_digest","p_program","p_digest"]}[name];
   try {const r=await db.query(`select ${name}(${names.map((_,i)=>`$${i+1}`).join(",")}) v`,names.map(k=>a[k])); return {data:r.rows[0].v,error:null};} catch {return {data:null,error:true};}
  };
  const repository=googleWalletMaterialRepository(rpc,{...ctx,sessionDigest:"a".repeat(64)});
  const one=prepareGoogleWalletMaterial(ctx,keyring), two=prepareGoogleWalletMaterial(ctx,keyring);
  const issue="select google_wallet_issue_1077($1,$2,$3,$4,$5,$6,$7,$8) id", args=["w",scope,"a".repeat(64),program,one.referenceDigest,one.version,one.encryptedReference,one.encryptedSecret];
  const card=await repository.issue(one); assert.ok(card); assert.deepEqual(await repository.read(one.referenceDigest),one);
  assert.equal((await db.query(issue,args)).rows[0].id,card);
  assert.equal((await db.query(issue,[...args.slice(0,5),two.version,two.encryptedReference,two.encryptedSecret])).rows[0].id,card);
  const get=async digest=>(await db.query("select google_wallet_material_read_1077($1,$2,$3,$4,$5) value",["w",scope,"a".repeat(64),program,digest])).rows[0].value;
  assert.deepEqual(await get(one.referenceDigest),one); assert.ok(recoverGoogleWalletMaterial(ctx,await get(one.referenceDigest),keyring));
  assert.equal((await db.query(issue,["other",...args.slice(1)])).rows[0].id,null);
  await assert.rejects(()=>db.query("insert into google_wallet_material_1077(card_id,workspace_id,scope_id,program_id,key_version,encrypted_reference,encrypted_secret) values($1,$2,$3,$4,$5,$6,$7)",[card,"other",scope,program,one.version,one.encryptedReference,one.encryptedSecret]));
  const apple=(await db.query("select wallet_issue_1076($1,$2,$3,$4,$5,$6) id",["w",scope,"a".repeat(64),program,"apple","c".repeat(64)])).rows[0].id;
  await assert.rejects(()=>db.query("insert into google_wallet_material_1077(card_id,workspace_id,scope_id,program_id,provider,key_version,encrypted_reference,encrypted_secret) values($1,$2,$3,$4,$5,$6,$7,$8)",[apple,"w",scope,program,"apple",one.version,one.encryptedReference,one.encryptedSecret]));
  const replace="select google_wallet_replace_1077($1,$2,$3,$4,$5,$6,$7,$8,$9) id";
  const ra=["w",scope,"a".repeat(64),program,one.referenceDigest,two.referenceDigest,two.version,two.encryptedReference,two.encryptedSecret];
  const next=await repository.replace(one.referenceDigest,two); assert.ok(next); assert.notEqual(card,next);
  assert.equal((await db.query(replace,ra)).rows[0].id,next); assert.equal(await get(one.referenceDigest),null); assert.deepEqual(await get(two.referenceDigest),two);
  const old=recoverGoogleWalletMaterial(ctx,one,keyring), policy={periodSeconds:30,maxAgeSeconds:30,futureSkewSeconds:3};
  const code=await syntheticGoogleCode(old.reference,old.secretHex,120,policy);
  const store={resolve:async (_scope,d)=>await get(d) ? {cardId:card,version:"v1",sealedSecret:"unused"} : null,claim:async()=>true};
  assert.equal(await validateGooglePresentation({code,scope,actorId:"actor",siteId:"site",passageId:"attempt",nowSeconds:120,policy},store,async()=>old.secretHex),null);
  assert.equal((await db.query("select count(*)::int n from loyalty_stamps_1051")).rows[0].n,1);
  assert.equal((await db.query("select count(*)::int n from loyalty_rewards_1051")).rows[0].n,2);
  await db.exec(`insert into restrictions values ('w','${scope}','00000000-0000-0000-0000-000000000002')`); assert.equal(await get(two.referenceDigest),null); assert.equal((await db.query(issue,args)).rows[0].id,null); assert.equal((await db.query(replace,ra)).rows[0].id,null);
  for(const role of ["anon","authenticated","service_role"]) {await db.exec(`set role ${role}`); await assert.rejects(()=>db.query("select * from google_wallet_material_1077"),{code:"42501"}); await db.exec("reset role");}
  const rollback=await read("supabase/rollback/20261225210000_google_wallet_material_1077.sql"); await assert.rejects(()=>db.exec(rollback),/Rollback refusé/); await db.exec("rollback");
 } finally {await db.close();}
});
