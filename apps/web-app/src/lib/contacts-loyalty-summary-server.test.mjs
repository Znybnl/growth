import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
test('loyalty summary accepts only an authorized explicit CRM anchor',async()=>{
  const env={OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED:'false'},state={calls:[],result:{programs:[{active:true,threshold:3,stamps:2,reward:'Fictif',availableRewards:1}]}};
  const deps={'server-only':{},'@/lib/supabase-server':{createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>({data:{user:{id:'auth-id'}},error:null})}})},
    '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{state.calls.push({name,args});return {data:state.result,error:null};}})}};
  const mod={exports:{}},src=ts.transpileModule(readFileSync(new URL('./contacts-loyalty-summary-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(src,{module:mod,exports:mod.exports,process:{env},require:name=>deps[name]??require(name)});
  const read=mod.exports.readContactsLoyaltySummary,ctx={workspaceId:'wa',locationId:'site-a',scopeId:'scope',userId:'user-a'};
  const anchor='crm:00000000-0000-4000-8000-000000000002:00000000-0000-4000-8000-000000000003';
  assert.equal(await read(anchor,ctx),null);env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED='true';
  assert.equal(await read(anchor,null),null);assert.equal(await read('legacy:source',ctx),null);assert.equal(state.calls.length,0);
  const value=await read(anchor,ctx);assert.equal(value.programs[0].stamps,2);
  assert.equal(state.calls[0].name,'contacts_loyalty_summary_1091');assert.equal(state.calls[0].args.p_contact,'00000000-0000-4000-8000-000000000002');
  state.result={programs:[{active:true,threshold:0,stamps:2,reward:'Fictif',availableRewards:1}]};assert.equal(await read(anchor,ctx),null);
});
