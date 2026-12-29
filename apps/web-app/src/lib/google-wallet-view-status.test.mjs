import {test} from 'node:test';
import assert from 'node:assert/strict';
import {savedGoogleWalletObject} from './google-wallet-view-status.ts';
const id=`123.${'a'.repeat(64)}`, auth={accessToken:async()=> 'synthetic',sign:async()=>''};
test('lit uniquement le statut fournisseur, sans mise à jour ni données supplémentaires',async()=>{
 let calls=0;
 const transport=async(url,init)=>{calls++;assert.match(url,/fields=hasUsers/);assert.equal(init.method,'GET');assert.equal(init.redirect,'error');return Response.json({hasUsers:true});};
 assert.equal(await savedGoogleWalletObject(id,auth,transport),true);assert.equal(calls,1);
 assert.equal(await savedGoogleWalletObject(id,auth,async()=>Response.json({hasUsers:false})),false);
 assert.equal(await savedGoogleWalletObject(id,auth,async()=>Response.json({})),null);
});
test('état inconnu en cas d’erreur, réponse invalide ou attente excessive',async()=>{
 assert.equal(await savedGoogleWalletObject(id,auth,async()=>new Response('',{status:503})),null);
 assert.equal(await savedGoogleWalletObject('invalid',auth,async()=>{throw Error('must not fetch')}),null);
 const start=Date.now();assert.equal(await savedGoogleWalletObject(id,{...auth,accessToken:()=>new Promise(()=>{})},fetch,30),null);assert.ok(Date.now()-start<500);
});
