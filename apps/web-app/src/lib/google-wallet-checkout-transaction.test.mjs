import {test} from "node:test";
import assert from "node:assert/strict";
import {beginGoogleCheckout} from "./google-wallet-checkout-transaction.ts";
import {newWalletMaterial,syntheticGoogleCode} from "./google-wallet-rotating.ts";
const policy={periodSeconds:30,maxAgeSeconds:30,futureSkewSeconds:3};
test("la preuve valide est réservée avant commit et retourne seulement le contexte commun",async()=>{
 const material=newWalletMaterial(),code=await syntheticGoogleCode(material.reference,material.secretHex,120,policy); const events=[]; let digest;
 const result=await beginGoogleCheckout({code,workspace:"w",scope:"s",actorId:"a",siteId:"site",policy,nowSeconds:120},{
  begin:async c=>{digest=c.contextDigest;events.push("begin");return {resolve:async()=>{events.push("resolve");return {cardId:"card",version:"v1",sealedSecret:"fixture"};},claim:async claim=>{events.push("claim");assert.equal(claim.passageId,digest);return true;},commit:async()=>events.push("commit"),rollback:async()=>events.push("rollback")};},
  unwrap:async()=>material.secretHex,
 });
 assert.match(result.contextToken,/^okc1\.[A-Za-z0-9_-]{43}$/); assert.deepEqual(events,["begin","resolve","claim","commit"]);
});
test("preuve invalide, réservation refusée ou erreur ne produisent aucun contexte",async()=>{
 const material=newWalletMaterial(),code=await syntheticGoogleCode(material.reference,material.secretHex,120,policy);
 for(const mode of ["invalid","denied","commit-error"]) {
  const events=[]; const result=await beginGoogleCheckout({code:mode==="invalid"?code.slice(0,-8)+"xxxxxxxx":code,workspace:"w",scope:"s",actorId:"a",siteId:"site",policy,nowSeconds:120},{
   begin:async()=>({resolve:async()=>({cardId:"card",version:"v1",sealedSecret:"fixture"}),claim:async()=>mode!=="denied",commit:async()=>{events.push("commit");if(mode==="commit-error")throw Error("failure");},rollback:async()=>events.push("rollback")}),unwrap:async()=>material.secretHex,
  });
  assert.equal(result,null); assert.ok(events.includes("rollback"));
 }
});

test("code expiré, erroné ou carte non résolue ne réservent jamais",async()=>{
 const material=newWalletMaterial(), code=await syntheticGoogleCode(material.reference,material.secretHex,120,policy);
 for(const mode of ["expired","incorrect","revoked"]) {
  let claimed=0, rolledBack=0;
  const wrong=code.slice(0,-1)+(code.endsWith("0")?"1":"0");
  const result=await beginGoogleCheckout({code:mode==="incorrect"?wrong:code,workspace:"w",scope:"s",actorId:"a",siteId:"site",policy,nowSeconds:mode==="expired"?151:120},{
   begin:async()=>({resolve:async()=>mode==="revoked"?null:{cardId:"card",version:"v1",sealedSecret:"fixture"},claim:async()=>{claimed++;return true;},commit:async()=>{},rollback:async()=>{rolledBack++;}}),unwrap:async()=>material.secretHex,
  });
  assert.equal(result,null); assert.equal(claimed,0); assert.equal(rolledBack,1);
 }
});
