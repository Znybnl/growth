import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const require = createRequire(import.meta.url);

test('lecteur historique privé : identité liée, sélecteurs serveur, refus sûr et erreur expurgée', async () => {
  const env = { OKADO_CRM_UI_ENABLED:'false', OKADO_TEAMS_ENABLED:'false' };
  const state = { session:true, linked:'user-a', authEmail:'synthetic@example.test', failure:false, authorized:true, calls:[] };
  const deps = {
    'server-only': {},
    '@/lib/auth': {getAuthenticatedSession:async()=>state.session?{workspace:{id:'wa'},activeLocationId:'site-a',user:{id:'user-a',email:'synthetic@example.test'}}:null},
    '@/lib/supabase-server': {createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>({error:null,data:{user:{email:state.authEmail,app_metadata:{merchant_user_id:state.linked}}}})}})},
    '@/lib/team-identity-server': {getVerifiedTeamMerchantUserId:async()=>null},
    '@/lib/supabase': {getSupabaseAdmin:()=>({rpc:async(name,args)=>{state.calls.push({name,args});return state.failure?{error:{message:'sensitive'},data:null}:{error:null,data:{authorized:state.authorized,total:0,sources:0,rows:[]}}}})},
  };
  const mod={exports:{}};
  const src=ts.transpileModule(readFileSync(new URL('./contacts-history-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(src,{module:mod,exports:mod.exports,process:{env},require:name=>deps[name]??require(name)});
  const read=mod.exports.readHistoricalContacts, q={q:'',page:1,perPage:25};
  assert.equal(await read(q),null); assert.equal(state.calls.length,0);
  env.OKADO_CRM_UI_ENABLED='true'; state.linked='other';
  assert.equal(await read(q),null); assert.equal(state.calls.length,0);
  state.linked='user-a'; assert.ok(await read(q));
  assert.equal(state.calls[0].name,'contacts_history_list_1091');
  assert.deepEqual({...state.calls[0].args},{p_user:'user-a',p_workspace:'wa',p_location:'site-a',p_query:'',p_page:1,p_limit:25,p_crm_verified:true});
  state.linked=null; assert.ok(await read(q)); assert.equal(state.calls.at(-1).args.p_crm_verified,false);
  state.authEmail='different@example.test'; assert.equal(await read(q),null);
  state.authEmail='synthetic@example.test'; state.linked='user-a';
  state.authorized=false; assert.equal(await read(q),null);
  state.failure=true; await assert.rejects(()=>read(q),error=>error.message==='Lecture des contacts historiques indisponible.');
  state.session=false; assert.equal(await read(q),null);
});
