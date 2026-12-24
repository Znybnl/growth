import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateKeyPairSync} from 'node:crypto';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
test('credentials Wallet serveur : JSON Vercel ou fichier local, validation sans fuite',async()=>{
 const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{format:'pem',type:'pkcs8'},publicKeyEncoding:{format:'pem',type:'spki'}});
 const email='synthetic@example.test',env={},sent=[];
 class GoogleAuth {constructor(options){sent.push(options);} async getAccessToken(){return 'synthetic';} async sign(){return Buffer.from('synthetic').toString('base64');}}
 const deps={'server-only':{},'google-auth-library':{GoogleAuth},'node:fs':{constants:{R_OK:4},accessSync:path=>{if(path!=='synthetic')throw Error('missing');}}};
 const mod={exports:{}},code=ts.transpileModule(readFileSync(new URL('./google-wallet-auth-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},Buffer,require:name=>deps[name]??require(name)});
 assert.equal(mod.exports.googleWalletCredentialsAvailable(email),false);env.GOOGLE_APPLICATION_CREDENTIALS='synthetic';assert.equal(mod.exports.googleWalletCredentialsAvailable(email),true);
 env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON='invalid';assert.equal(mod.exports.googleWalletCredentialsAvailable(email),false);assert.throws(()=>mod.exports.googleWalletAuth(),/Wallet credentials unavailable/);
 env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON=JSON.stringify({type:'service_account',client_email:email,private_key:privateKey});
 assert.equal(mod.exports.googleWalletCredentialsAvailable(email),true);assert.equal(mod.exports.googleWalletCredentialsAvailable('other@example.test'),false);
 const auth=mod.exports.googleWalletAuth();assert.equal(await auth.accessToken(),'synthetic');assert.equal(await auth.sign('synthetic'),'c3ludGhldGlj');assert.equal(sent[0].credentials.client_email,email);
});
