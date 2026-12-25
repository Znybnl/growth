import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareGoogleWalletMaterial, recoverGoogleWalletMaterial } from "./google-wallet-keyring.ts";
import { issueGoogleWallet, reissueGoogleWallet } from "./google-wallet-issuance.ts";
const scope={workspace:"test",scope:"s",program:"p"}, keyring={activeVersion:"v1",getKey:()=>Buffer.alloc(32,1)};
function fixture() {
 const envelope=prepareGoogleWalletMaterial(scope,keyring); let stored=null, inserts=0;
 const input={scope,envelope,issuerId:"123",classId:"123.class",issuerEmail:"test@example.test",origins:["https://example.test"],issuedAt:1700000000,policy:{periodSeconds:30,maxAgeSeconds:30,futureSkewSeconds:3},projection:{loyaltyPoints:{balance:{string:"0 / 5"}},textModulesData:[]}};
 const deps={keyring,issueLocal:async value=>{stored ||= value; return true;},readLocal:async()=>stored,insertObject:async object=>{inserts++; assert.equal(object.rotatingBarcode.totpDetails.parameters[0].key,recoverGoogleWalletMaterial(scope,stored,keyring).secretHex); return {ok:true};},auth:{accessToken:async()=>"test",sign:async()=>"synthetic"}};
 return {input,deps,getStored:()=>stored,getInserts:()=>inserts};
}
test("émet depuis le matériel stocké et signe une référence sans secret",async()=>{
 const f=fixture(), result=await issueGoogleWallet(f.input,f.deps);
 assert.ok(result.ok); assert.equal(f.getInserts(),1);
 const payload=JSON.parse(Buffer.from(result.url.split("/").at(-1).split(".")[1],"base64url").toString());
 assert.equal(JSON.stringify(payload).includes(recoverGoogleWalletMaterial(scope,f.getStored(),keyring).secretHex),false);
});
test("l’échec fournisseur conserve le matériel et une reprise réutilise la même référence",async()=>{
 const f=fixture(); let attempt=0;
 f.deps.insertObject=async()=> ++attempt===1 ? {ok:false,status:503,retryable:true} : {ok:true};
 assert.deepEqual(await issueGoogleWallet(f.input,f.deps),{ok:false,stage:"provider",retryable:true});
 assert.ok(f.getStored()); assert.ok((await issueGoogleWallet(f.input,f.deps)).ok);
});
test("la clé absente refuse avant toute écriture et une réponse ambiguë demande réconciliation",async()=>{
 const f=fixture(); f.deps.keyring={activeVersion:"v1",getKey:()=>undefined};
 assert.deepEqual(await issueGoogleWallet(f.input,f.deps),{ok:false,stage:"local",retryable:true}); assert.equal(f.getStored(),null);
 f.deps.keyring=keyring; f.deps.insertObject=async()=>({ok:false,status:0,retryable:true,ambiguous:true});
 assert.deepEqual(await issueGoogleWallet(f.input,f.deps),{ok:false,stage:"reconcile",retryable:true});
});

test("la réémission révoque localement avant l’expiration fournisseur et reprend avec la même enveloppe",async()=>{
 const f=fixture(), order=[]; let attempts=0;
 const oldDigest="a".repeat(64);
 const deps={...f.deps,replaceLocal:async (old,next)=>{order.push("local"); assert.equal(old,oldDigest); await f.deps.issueLocal(next); return true;},expireObject:async id=>{order.push("expire"); assert.equal(id,`123.${oldDigest}`); return ++attempts===1 ? {ok:false,status:503,retryable:true} : {ok:true};},insertObject:async ()=>{order.push("insert"); return {ok:true};}};
 assert.deepEqual(await reissueGoogleWallet({...f.input,oldDigest},deps),{ok:false,stage:"provider",retryable:true});
 assert.deepEqual(order,["local","expire"]);
 assert.ok((await reissueGoogleWallet({...f.input,oldDigest},deps)).ok);
 assert.deepEqual(order,["local","expire","local","expire","insert"]);
});

test("échec local ou clé indisponible : aucune action fournisseur lors de la réémission",async()=>{
 const f=fixture(); let calls=0; const deps={...f.deps,replaceLocal:async()=>false,expireObject:async()=>{calls++;return {ok:true};}};
 assert.deepEqual(await reissueGoogleWallet({...f.input,oldDigest:"a".repeat(64)},deps),{ok:false,stage:"local",retryable:false});
 deps.keyring={activeVersion:"v1",getKey:()=>undefined};
 assert.deepEqual(await reissueGoogleWallet({...f.input,oldDigest:"a".repeat(64)},deps),{ok:false,stage:"local",retryable:true});
 assert.equal(calls,0);
});

test("un ancien objet absent permet la réémission ; un conflit sur le nouveau demande réconciliation",async()=>{
 const f=fixture(); const deps={...f.deps,replaceLocal:async (_old,next)=>f.deps.issueLocal(next),expireObject:async()=>({ok:false,status:404,retryable:false}),insertObject:async()=>({ok:false,status:409,retryable:false})};
 assert.deepEqual(await reissueGoogleWallet({...f.input,oldDigest:"a".repeat(64)},deps),{ok:false,stage:"reconcile",retryable:false});
});
