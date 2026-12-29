import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
test('loyalty summary accepts only an authorized explicit CRM anchor',async()=>{
  const env={OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED:'false'},state={calls:[],result:{programs:[{active:true,threshold:3,stamps:2,reward:'Fictif',availableRewards:1}],timelineIncomplete:false,events:[]}};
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
  assert.equal(state.calls[0].args.p_point,'00000000-0000-4000-8000-000000000003');
  const event={id:'loyalty-stamp:00000000-0000-4000-8000-000000000010',kind:'loyalty_stamp',at:'2026-01-01T10:00:00Z',reward:null,providerToken:'not-exposed'};
  state.result={programs:[],timelineIncomplete:false,events:[event]};assert.ok(!JSON.stringify(await read(anchor,ctx)).includes('providerToken'));
  state.result={programs:[],timelineIncomplete:true,events:[event]};assert.equal(await read(anchor,ctx),null);
  state.result={programs:[],timelineIncomplete:false,events:[{...event,kind:'loyalty_reward'}]};assert.equal(await read(anchor,ctx),null);
  state.result={programs:[{active:true,threshold:0,stamps:2,reward:'Fictif',availableRewards:1}],timelineIncomplete:false,events:[]};assert.equal(await read(anchor,ctx),null);
});
