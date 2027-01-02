import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const require = createRequire(import.meta.url);

test('lecteur historique privé : identité liée, sélecteurs serveur, refus sûr et erreur expurgée', async () => {
  const env = { OKADO_CRM_UI_ENABLED:'false', OKADO_TEAMS_ENABLED:'false' };
  const state = { session:true, linked:'user-a', authEmail:'synthetic@example.test', role:'owner', billing:true, failure:false, failCrm:false, authorized:true, historicalIncomplete:false, loyaltyIncomplete:false, projectedReady:false, rows:[], history:[], calls:[] };
  const modeModule={exports:{}};
  const mode=ts.transpileModule(readFileSync(new URL('./contacts-pilot-server.ts',import.meta.url),'utf8'),
    {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(mode,{module:modeModule,exports:modeModule.exports,process:{env},require:()=>({})});
  const deps = {
    'server-only': {},
    '@/lib/contacts-pilot-server': modeModule.exports,
    '@/lib/customer-scope-server':{resolveContactsContext:async()=>({workspaceId:'wa',locationId:'site-a',userId:'user-a',scopeId:'scope-demo'})},
    '@/lib/loyalty-scope-server': {resolveLoyaltyContext:async()=>null},
    '@/lib/contacts-loyalty-card-b2': {parseProgramGroups:value=>value},
    '@/lib/auth': {getAuthenticatedSession:async()=>state.session?{workspace:{id:'wa'},merchant:{},activeLocationId:'site-a',user:{id:'user-a',email:'synthetic@example.test',role:state.role}}:null},
    '@/lib/billing': {assertMerchantBillingAccess:()=>{if(!state.billing)throw new Error('forbidden');}},
    '@/lib/supabase-server': {createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>({error:null,data:{user:{email:state.authEmail,app_metadata:{merchant_user_id:state.linked}}}})}})},
    '@/lib/team-identity-server': {getVerifiedTeamMerchantUserId:async()=>null},
    '@/lib/supabase': {getSupabaseAdmin:()=>({rpc:async(name,args)=>{state.calls.push({name,args});return state.failure || (state.failCrm && args.p_crm_verified)?{error:{message:'sensitive'},data:null}:{error:null,data:{...(name==='contacts_projection_b1_list_1091'?{ready:state.projectedReady}:{}),authorized:state.authorized,crmIncomplete:false,historicalIncomplete:state.historicalIncomplete,loyaltyIncomplete:state.loyaltyIncomplete,total:0,uniqueAddresses:0,sources:0,participations:0,rows:state.rows,history:state.history,historyTotal:0}}}})},
  };
  const mod={exports:{}};
  deps['@/lib/contacts-recovery-rpc']={
    createContactsRecoveryRpc:async()=>deps['@/lib/supabase'].getSupabaseAdmin().rpc,
    readContactsPilotHistory:async (operation,scope,args)=>{
      state.calls.push({name:'protected pilot',operation,scope,args});
      return state.pilotHistory;
    },
  };
  const src=ts.transpileModule(readFileSync(new URL('./contacts-history-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(src,{module:mod,exports:mod.exports,process:{env},require:name=>deps[name]??require(name)});
  const read=mod.exports.readHistoricalContacts, q={q:'',page:1,perPage:25};
  assert.equal(await read(q),null); assert.equal(state.calls.length,0);
  env.OKADO_CRM_UI_ENABLED='true'; state.linked='other';
  assert.equal(await read(q),null); assert.equal(state.calls.length,0);
  state.linked='user-a'; assert.ok(await read(q));
  assert.equal(state.calls[0].name,'contacts_history_list_1091');
  assert.deepEqual({...state.calls[0].args},{p_user:'user-a',p_workspace:'wa',p_location:'site-a',p_query:'',p_page:1,p_limit:25,p_crm_verified:true,p_anchor:null,p_source:'all',p_marketing:'all',p_sort:'recent'});
  env.OKADO_CONTACTS_PROJECTED_READ_ENABLED='true';
  assert.ok(await read(q));assert.equal(state.calls.at(-2).name,'contacts_projection_b1_list_1091');assert.equal(state.calls.at(-1).name,'contacts_history_list_1091');
  state.projectedReady=true;{const result=await read(q);assert.equal(result.partial,false);assert.ok(!('ready' in result));assert.equal(state.calls.at(-1).name,'contacts_projection_b1_list_1091');}
  assert.ok(await read({...q,anchor:'legacy:a1',event:'game'}));assert.equal(state.calls.at(-1).name,'contacts_history_detail_b2');
  assert.equal(state.calls.at(-1).args.p_event,'game');
  assert.equal(await read({...q,perPage:0},{forExport:true}),null);
  env.OKADO_CRM_UI_ENABLED='rollout';
  assert.ok(await read({...q,perPage:0},{forExport:true}));
  assert.equal(state.calls.at(-1).name,'contacts_rollout_history_1182');
  assert.equal(state.calls.at(-1).args.p_args.p_limit,0);
  env.OKADO_CRM_UI_ENABLED='true';
  state.projectedReady=false;
  env.OKADO_CONTACTS_PROJECTED_READ_ENABLED='false';state.projectedReady=false;
  state.linked=null; assert.ok(await read(q)); assert.equal(state.calls.at(-1).args.p_crm_verified,false);
  state.authEmail='different@example.test'; assert.equal(await read(q),null);
  state.authEmail='synthetic@example.test'; state.linked='user-a';
  state.failCrm=true; {const result=await read(q);assert.equal(result.partial,true);assert.equal(result.crmAvailable,false);} assert.equal(state.calls.at(-1).args.p_crm_verified,false); state.failCrm=false;
  state.historicalIncomplete=true; {const result=await read(q);assert.equal(result.partial,true);assert.equal(result.crmAvailable,true);}
  state.historicalIncomplete=undefined; assert.equal(await read(q),null); state.historicalIncomplete=false;
  env.OKADO_CRM_UI_ENABLED='rollout';
  state.role='manager'; assert.equal(await read({...q,perPage:0},{forExport:true}),null);
  state.role='owner'; state.billing=false; assert.equal(await read({...q,perPage:0},{forExport:true}),null);
  state.billing=true; assert.ok(await read({...q,perPage:0},{forExport:true}));
  env.OKADO_CRM_UI_ENABLED='true';
  env.OKADO_LOYALTY_ENABLED='true'; assert.equal((await read(q)).partial,true); env.OKADO_LOYALTY_ENABLED='false';
  state.loyaltyIncomplete=undefined;assert.equal((await read(q)).partial,true);state.loyaltyIncomplete=true;{const result=await read(q);assert.equal(result.partial,true);assert.ok(!('loyaltyIncomplete' in result));}state.loyaltyIncomplete=false;
  assert.equal(await read({...q,source:'loyalty'}),null);
  state.rows=[{sourceTypes:['game','loyalty']}];state.history=[{source:'loyalty'}];
  {const result=await read(q);assert.equal(result.partial,true);assert.equal(result.rows[0].sourceTypes.join(','),'game');assert.equal(result.history[0].source,'unknown');assert.ok(!JSON.stringify(result).includes('loyalty'));}
  state.rows=[];state.history=[];
  state.authorized=false; assert.equal(await read(q),null);
  state.failure=true; await assert.rejects(()=>read(q),error=>error.message==='Lecture des contacts historiques indisponible.');
  state.session=false; assert.equal(await read(q),null);
  state.session=true; state.failure=false; state.authorized=true;
  env.OKADO_CRM_UI_ENABLED='pilot';env.OKADO_CONTACTS_PROJECTED_READ_ENABLED='true';
  const before=state.calls.length;
  assert.equal(await read(q),null);
  env.OKADO_CONTACTS_PILOT_LOCATION_ID='site-a';
  const pilot=await read(q);
  assert.equal(pilot.partial,true);
  assert.equal(pilot.crmAvailable,false);
  assert.equal(pilot.independentOnly,true);
  assert.equal(state.calls.length,before+1);
  assert.equal(state.calls.at(-1).name,'contacts_pilot_1098');
  assert.equal(state.calls.at(-1).args.p_scope,'scope-demo');
  assert.equal(state.calls.at(-1).args.p_operation,'list');
  assert.equal('p_proof' in state.calls.at(-1).args,false);
  assert.equal(await read({...q,perPage:0},{forExport:true}),null);
  assert.equal(state.calls.length,before+1);
  const staleFilter=await read({...q,source:'loyalty'});
  assert.equal(staleFilter.total,0);
  assert.equal(staleFilter.partial,true);
  state.failure=true;
  await assert.rejects(()=>read(q),/Lecture des contacts indisponible/);
  assert.equal(state.calls.length,before+3,'missing candidate SQL must never fall back to the historical readers');
  state.failure=false;
  env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED='true';
  assert.equal((await read(q)).independentOnly,true);
  assert.equal(state.calls.at(-2).name,'protected pilot');
  assert.equal(state.calls.at(-1).name,'contacts_pilot_1098');
  assert.equal(await read({...q,anchor:'legacy:a1',event:'game'}),null);
  state.pilotHistory={...pilot,independentOnly:undefined,ready:true};
  assert.equal((await read({...q,source:'game'})).independentOnly,undefined);
  assert.equal(state.calls.at(-1).operation,'loyalty_projection');
  assert.equal((await read({...q,anchor:'legacy:a1',event:'game'})).detailFilters,true);
  assert.equal(state.calls.at(-1).operation,'detail');
  assert.equal((await read({...q,source:'import'})).independentOnly,true);
  assert.equal(state.calls.at(-1).name,'contacts_pilot_1098');
  env.OKADO_CONTACTS_PILOT_LOCATION_ID='site-b';
  assert.equal(await read(q),null);
  assert.equal(state.calls.at(-1).name,'contacts_pilot_1098');
  env.OKADO_CRM_UI_ENABLED='rollout';
  env.OKADO_CONTACTS_PILOT_LOCATION_ID='site-a';
  assert.equal((await read({...q,source:'game'})).independentOnly,undefined);
  assert.equal(state.calls.at(-1).operation,'loyalty_projection');
  env.OKADO_CONTACTS_PILOT_LOCATION_ID='site-b';
  const beforeRollout=state.calls.length;
  env.OKADO_CRM_RECOVERY_READER='configured';
  assert.equal(await read(q),null);
  assert.equal(state.calls.length,beforeRollout);
  delete env.OKADO_CRM_RECOVERY_READER;
  assert.equal((await read(q)).partial,false);
  assert.equal(state.calls.at(-1).name,'contacts_rollout_history_1182');
  assert.equal(state.calls.at(-1).args.p_location,'site-a');
  assert.equal(await read({...q,source:'import'}),null);
  assert.equal(await read(q,{forExport:true}),null);
  state.failure=true;
  assert.equal(await read(q),null);
  assert.equal(state.calls.at(-1).name,'contacts_rollout_history_1182');
});

test('la preuve reste côté serveur et son refus laisse le lecteur indépendant', async () => {
  const mod={exports:{}};
  const calls=[];
  let proof={generation:'fixture-generation',revision:'2',receipt:'fixture-receipt',
    expiresAt:new Date(Date.now()+60_000).toISOString()};
  let rejected=false;
  const src=ts.transpileModule(readFileSync(new URL('./contacts-recovery-rpc.ts',import.meta.url),'utf8'),
    {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const deps={
    'server-only':{},
    '@/lib/crm-source-recovery-reader.mjs':{readCrmSourceRecoveryLease:async()=>proof},
    '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async (name,args)=>{
      calls.push({name,args});
      const protectedRead = ['contacts_with_recovery_1098','contacts_history_pilot_1091'].includes(name);
      return protectedRead && rejected
        ? {data:null,error:{}} : {data:{authorized:true,historicalIncomplete:!protectedRead,ready:true},error:null};
    }})},
  };
  const env={OKADO_CRM_RECOVERY_READER:'configured'};
  vm.runInNewContext(src,{module:mod,exports:mod.exports,process:{env},require:name=>deps[name]??require(name)});
  const args={p_workspace:'wa',p_location:'site-a'};
  const rpc=await mod.exports.createContactsRecoveryRpc();
  assert.equal((await rpc('contacts_history_detail_b2',args)).data.historicalIncomplete,false);
  assert.equal(calls[0].name,'contacts_with_recovery_1098');
  assert.equal(calls[0].args.p_operation,'detail');
  assert.deepEqual(calls[0].args.p_proof,proof);
  const protectedPilot=mod.exports.readContactsPilotHistory;
  assert.ok(await protectedPilot('loyalty_projection','pilot-scope',args));
  assert.equal(calls.at(-1).name,'contacts_history_pilot_1091');
  assert.equal(calls.at(-1).args.p_scope,'pilot-scope');
  assert.deepEqual(calls.at(-1).args.p_proof,proof);
  rejected=true;
  assert.equal(await protectedPilot('detail','pilot-scope',args),null);
  assert.equal((await rpc('contacts_history_detail_b2',args)).data.historicalIncomplete,true);
  assert.equal(calls.at(-1).name,'contacts_history_detail_b2');
  assert.deepEqual(calls.at(-1).args,args);
  proof=null;
  const before=calls.length;
  assert.equal(await protectedPilot('detail','pilot-scope',args),null);
  assert.equal(calls.length,before);
  delete env.OKADO_CRM_RECOVERY_READER;
  assert.equal(await protectedPilot('detail','pilot-scope',args),null);
  assert.equal(calls.at(-1).args.p_proof,null);
  rejected=false;
  assert.ok(await protectedPilot('detail','pilot-scope',args));
  const withoutProof=await mod.exports.createContactsRecoveryRpc();
  await withoutProof('contacts_projection_recover_1091',{p_seed_limit:100,p_work_limit:50});
  assert.equal(calls.at(-1).name,'contacts_projection_recover_1091');
});

test('Résultats hérité avec ou sans les migrations candidates et sans témoin activé', async () => {
  const env = {OKADO_CRM_UI_ENABLED:'pilot'};
  const mod={exports:{}};
  const source=ts.transpileModule(readFileSync(new URL('./crm-legacy-history-server.ts',import.meta.url),'utf8'),
    {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  let database={error:{code:'PGRST202'}}, queries=0;
  const deps={
    'server-only':{},
    '@/lib/crm-source-recovery-reader.mjs':{readCrmSourceRecoveryLease:async()=>null},
    '@/lib/supabase':{isSupabaseConfigured:()=>true,getSupabaseAdmin:()=>({rpc:async()=>database})},
  };
  vm.runInNewContext(source,{module:mod,exports:mod.exports,process:{env},require:name=>deps[name]??require(name)});
  const read=()=>mod.exports.readLegacyContactData('site-a',async()=>{queries++;return [{id:'legacy-fictif'}];});
  assert.equal((await read())[0].id,'legacy-fictif');
  database={error:{code:'42883'}};
  assert.equal((await read())[0].id,'legacy-fictif');
  database={data:true,error:null};
  assert.equal((await read())[0].id,'legacy-fictif');
  database={data:false,error:null};
  assert.equal(await read(),null);
  env.OKADO_CRM_RECOVERY_READER='configured';
  assert.equal(await read(),null);
  assert.equal(queries,4);
});
