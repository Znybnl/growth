import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
test('pilot admin route requires internal admin and confirmation before database access',async()=>{
 let session=null,calls=[];
 const deps={
  '@/lib/auth':{getAuthenticatedSession:async()=>session},
  '@/lib/admin':{isSaasAdminEmail:email=>email==='admin@example.test'},
  '@/lib/loyalty-request':{readLoyaltyJson:async req=>req.json()},
  '@/lib/request-security':{assertTrustedMutationRequest:req=>{if(req.headers.get('origin')!=='https://app.example.test') throw new Error('origin');}},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{calls.push({name,args});return {data:name==='loyalty_pilot_admin_list_1066'?[]:true,error:null};}})},
 };
 const mod={exports:{}}; const src=ts.transpileModule(readFileSync(new URL('../app/api/admin/loyalty-pilots/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(src,{module:mod,exports:mod.exports,Response,Request,URL,Buffer,require:n=>deps[n]??require(n)});
 const payload={workspaceId:'wa',scopeId:'00000000-0000-4000-8000-000000000001',locationId:'a',state:'active',confirmed:true};
 const post=(body,origin='https://app.example.test')=>mod.exports.POST(new Request('https://app.example.test/api/admin/loyalty-pilots',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}));
 assert.equal((await mod.exports.GET()).status,403); assert.equal((await post(payload)).status,403); assert.equal(calls.length,0);
 session={user:{id:'merchant',email:'merchant@example.test'}}; assert.equal((await post(payload)).status,403); assert.equal(calls.length,0);
 session={user:{id:'admin-verified',email:'admin@example.test'}};
 assert.equal((await post(payload,'https://other.example.test')).status,403);
 assert.equal((await post({...payload,confirmed:false})).status,400);
 assert.equal((await post({...payload,actor:'forged'})).status,400); assert.equal(calls.length,0);
 assert.equal((await post(payload)).status,200); assert.equal(calls[0].args.p_actor,'admin-verified');
 assert.equal((await mod.exports.GET()).status,200); assert.equal(calls[1].name,'loyalty_pilot_admin_list_1066');
});
