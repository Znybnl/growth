import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
function load(path, dependencies, env) {
 const mod={exports:{}};
 const source=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 vm.runInNewContext(source,{module:mod,exports:mod.exports,Request,Response,URL,console,process:{env},Error,TypeError,require:name=>dependencies[name] ?? (name.startsWith('@/') || name==='server-only'?{}:require(name))});
 return mod.exports;
}
test('statistiques : sans programme, pas de tableau et un lien réservé aux gestionnaires autorisés', async () => {
 let context = null, configuration = null, rows = [], failure = null, reads = 0;
 const filters = {};
 const request = {};
 const dashboard = () => null;
 const empty = () => null;
 const page = load('../app/(merchant)/loyalty/statistics/page.tsx', {
  'next/navigation': { notFound: () => { throw Error('NOT_FOUND'); } },
  '@/components/merchant/loyalty-dashboard': { LoyaltyDashboardView: dashboard },
  '@/components/merchant/loyalty-statistics-empty': { LoyaltyStatisticsEmpty: empty },
  '@/lib/auth': { getAuthenticatedMerchantRequest: async () => request },
  '@/lib/loyalty-scope-server': {
   resolveLoyaltyContext: async (capability,verified) => {
    assert.equal(verified,request);
    return capability === 'statistics_aggregate_read' ? context : configuration;
   },
  },
  '@/lib/supabase': { getSupabaseAdmin: () => ({
   from(table) {
    reads++;
    assert.equal(table, 'loyalty_programs_1051');
    return {
     select(columns) { assert.equal(columns, 'id'); return this; },
     eq(key, value) { filters[key] = value; return this; },
     async limit(count) { assert.equal(count, 1); return { data: rows, error: failure }; },
    };
   },
  }) },
 }, {});
 await assert.rejects(page.default(), /NOT_FOUND/);
 assert.equal(reads, 0);
 context = { workspaceId: 'workspace-a', scopeId: 'scope-a' };
 const result = await page.default();
 assert.equal(result.type, empty);
 assert.equal(result.props.canConfigure, false);
 assert.deepEqual(filters, { workspace_id: 'workspace-a', scope_id: 'scope-a' });
 configuration = { ...context, scopeId: 'scope-b' };
 assert.equal((await page.default()).props.canConfigure, false);
 configuration = context;
 assert.equal((await page.default()).props.canConfigure, true);
 rows = [{ id: 'existing-program' }];
 assert.equal((await page.default()).type, dashboard);
 failure = Error('base indisponible');
 await assert.rejects(page.default(), /Lecture du programme indisponible/);
});

test('la projection et le lien de partage utilisent le même contexte marchand vérifié',async()=>{
 let calls=0, parameters;
 const first={userId:'owner',workspaceId:'workspace-a',locationId:'site-a',scopeId:'scope-a'};
 const second={userId:'owner',workspaceId:'workspace-b',locationId:'site-b',scopeId:'scope-b'};
 const repository=load('./loyalty-repository.ts',{
  '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>++calls===1?first:second},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(_name,input)=>{parameters=input;return {data:{programs:[],locations:[]},error:null};}})},
 },{});
 const result=await repository.loyaltyOverview();
 assert.equal(calls,1);
 assert.equal(result.context.scopeId,'scope-a');
 assert.equal(parameters.p_scope,result.context.scopeId);
 assert.equal(parameters.p_workspace,result.context.workspaceId);
 assert.equal(parameters.p_location,result.context.locationId);
});
test('un programme inactif reste inactif même si un autre programme du scope est actif',async()=>{
 const active={id:'active',active:true,reward:'Récompense A',threshold:3,conditions:'',locationIds:['a']};
 const inactive={id:'inactive',active:false,reward:'Récompense B',threshold:3,conditions:'',locationIds:['a']};
 const merchant={id:'a',workspaceId:'w',logoUrl:''};
 const request={session:{merchant}};
 const logo='https://storage.example.test/storage/v1/object/public/merchant-images/a/00000000-0000-4000-8000-000000000001_800x800.webp';
 const page=load('../app/(merchant)/loyalty/page.tsx',{
  'next/link':{default:()=>null},'next/navigation':{notFound:()=>{throw Error('NOT_FOUND');}},
  '@/components/merchant/loyalty-program-form':{LoyaltyProgramForm:()=>null},
  '@/lib/auth':{getAuthenticatedMerchantRequest:async()=>request},
  '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async(capability,verified)=>{
   assert.equal(capability,'statistics_aggregate_read'); assert.equal(verified,request);
   return null;
  }},
  '@/lib/merchant-image-storage':load('./merchant-image-storage.ts',{
   '@/lib/supabase':{supabaseUrl:'https://storage.example.test'},
   '@/lib/merchant-image-constants':{MERCHANT_IMAGE_BUCKET:'merchant-images'},
  },{}),
  '@/lib/loyalty-repository':{loyaltyOverview:async(verified)=>{
   assert.equal(verified,request);
   return {overview:{programs:[active,inactive],locations:[]},context:{locationId:'a',workspaceId:'w',scopeId:'scope'}};
  }},
 },{OKADO_LOYALTY_GOOGLE_WALLET_ENABLED:'true',OKADO_LOYALTY_CHECKOUT_ENABLED:'true'});
 const result=await page.default({searchParams:Promise.resolve({program:'inactive'})});
 const form=result;
 assert.equal(form.props.programId,'inactive'); assert.equal(form.props.active,false); assert.equal(form.props.scopeId,'scope'); assert.equal(form.props.googleWalletLogoMissing,true);
 merchant.logoUrl=logo.replace('/a/','/b/');
 assert.equal((await page.default({searchParams:Promise.resolve({})})).props.googleWalletLogoMissing,true);
 merchant.logoUrl=logo;
 assert.equal((await page.default({searchParams:Promise.resolve({})})).props.googleWalletLogoMissing,false);
 merchant.id='b'; merchant.logoUrl='';
 assert.equal((await page.default({searchParams:Promise.resolve({})})).props.googleWalletLogoMissing,false);
});
test('le dépôt utilise le flag et les preuves serveur à chaque requête',async()=>{
 const env={OKADO_LOYALTY_ENABLED:'true'};
 const state={role:'owner',verified:true,status:'active',workspace:'w',location:'a',calls:0,pilot:true};
 const scope='00000000-0000-0000-0000-000000000001';
 function from(table){
  state.calls++; const filters={};
  const result=()=>{ const rows=table==='merchant_workspace_memberships'?(filters.workspace_id==='w'?[{
    workspace_id:'w',merchant_user_id:'u',role:state.role,status:state.status,
    members:[{merchant_id:'a'}],member_count:[{count:1}],
   }]:[]):
   table==='merchants'?(filters.id==='a'&&filters.workspace_id==='w'?[{id:'a',workspace_id:'w',location_status:'active'}]:[]):
   table==='customer_scope_locations'?[{scope_id:scope,scope:{id:scope,workspace_id:'w',status:'active',
    sites:[{location_id:'a'}],site_count:[{count:1}],
   }}]:[];
   return {data:rows,error:null}; };
  return {select(){return this;},eq(k,v){filters[k]=v;return this;},lte(){return this;},or(){return this;},limit(){return this;},overrideTypes(){return this;},maybeSingle(){const r=result();return Promise.resolve({...r,data:r.data[0]??null});},then(ok,fail){return Promise.resolve(result()).then(ok,fail);}};
 }
 const admin={from,async rpc(name){state.calls++;return {data:name==='loyalty_pilot_site_allowed_1066'?state.pilot:'00000000-0000-0000-0000-000000000002',error:null};}};
 const policy=load('./customer-scope-policy.ts',{},env);
 const scopeEvidence=load('./customer-scope-evidence-server.ts',{
  '@/lib/auth':{getAuthenticatedSession:async()=>({workspace:{id:state.workspace},activeLocationId:state.location,user:{id:'u'}})},
  '@/lib/supabase':{getSupabaseAdmin:()=>admin},
  '@/lib/supabase-server':{createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>({error:null,data:{user:{app_metadata:{merchant_user_id:state.verified?'u':'other'}}}})}})},
  '@/lib/team-identity-server':{getVerifiedTeamMerchantUserId:async()=>null},
 },env);
 const resolver=load('./loyalty-scope-server.ts',{'@/lib/customer-scope-policy':policy,
  '@/lib/customer-scope-evidence-server':scopeEvidence,'@/lib/supabase':{getSupabaseAdmin:()=>admin}},env);
 const repo=load('./loyalty-repository.ts',{'@/lib/loyalty-scope-server':resolver,'@/lib/supabase':{getSupabaseAdmin:()=>admin}},env);
 const statistics=load('./loyalty-statistics-server.ts',{'@/lib/loyalty-scope-server':resolver,'@/lib/supabase':{getSupabaseAdmin:()=>admin}},env);
 const filter={start:'2026-01-01T00:00:00Z',end:'2026-02-01T00:00:00Z',programId:null,locationIds:null};
 const boardFilter={period:'30d',from:null,until:null,program:null,site:null};
 let initialCalls=state.calls;
 assert.equal(await statistics.readLoyaltyStatistics(filter),null);
 assert.equal(await statistics.readLoyaltyDashboard(boardFilter),null);
 assert.equal(state.calls,initialCalls);
 env.OKADO_CUSTOMER_STATISTICS_ENABLED='true';
 for (const role of ['owner','admin','manager','analyst']) {
  state.role=role; assert.ok(await statistics.readLoyaltyStatistics(filter));
 }
 state.role='cashier'; assert.equal(await statistics.readLoyaltyStatistics(filter),null);
 state.role='owner'; state.verified=false; assert.equal(await statistics.readLoyaltyStatistics(filter),null);
 state.verified=true; state.status='suspended'; assert.equal(await statistics.readLoyaltyStatistics(filter),null);
 state.status='active'; state.role='owner';
 env.OKADO_LOYALTY_ENABLED='false'; initialCalls=state.calls;
 assert.equal(await statistics.readLoyaltyStatistics(filter),null);
 assert.equal(await statistics.readLoyaltyDashboard(boardFilter),null);
 assert.equal(state.calls,initialCalls);
 env.OKADO_LOYALTY_ENABLED='true';
 const value={threshold:10,reward:'Café',conditions:'',locationIds:['a']};
 assert.ok(await repo.saveLoyaltyProgram(value,null));
 state.pilot=false; assert.equal(await repo.saveLoyaltyProgram(value,null),null); state.pilot=true;
 state.role='manager'; assert.equal(await repo.saveLoyaltyProgram(value,null),null);
 for (const role of ['owner','admin','manager','cashier']) {
  state.role=role;
  for (const capability of ['loyalty_card_read','loyalty_stamp','loyalty_reward_validate']) assert.ok(await resolver.resolveLoyaltyContext(capability));
 }
 state.role='analyst';
 for (const capability of ['loyalty_card_read','loyalty_stamp','loyalty_reward_validate']) assert.equal(await resolver.resolveLoyaltyContext(capability),null);
 state.role='owner';state.verified=false; assert.equal(await repo.saveLoyaltyProgram(value,null),null);
 state.verified=true;state.status='suspended'; assert.equal(await repo.saveLoyaltyProgram(value,null),null);
 state.status='active';state.location='other'; assert.equal(await repo.saveLoyaltyProgram(value,null),null);
 state.location='a';
 const route=load('../app/api/loyalty/program/route.ts',{
  '@/lib/request-security':load('./request-security.ts',{},env),
  '@/lib/loyalty-program':load('./loyalty-program.ts',{},env),
  '@/lib/loyalty-repository':repo,
 },env);
 const page=load('../app/(merchant)/loyalty/page.tsx',{
  'next/navigation':{notFound:()=>{throw new Error('NOT_FOUND');}},
  '@/lib/auth':{getAuthenticatedMerchantRequest:async()=>({
   session:{workspace:{id:state.workspace},activeLocationId:state.location,user:{id:'u'}},
   user:{app_metadata:{merchant_user_id:state.verified?'u':'other'}},
  })},
  '@/lib/loyalty-repository':repo,'@/lib/loyalty-scope-server':resolver,
 },env);
 const shellSession={user:{id:'u',email:'synthetic@example.test'},merchant:{id:'a',onboardingCompleted:true},activeLocationId:'a',switchableLocations:[]};
 const layout=load('../app/(merchant)/layout.tsx',{
  'next/navigation':{redirect:()=>{throw new Error('REDIRECT');}},
  '@/lib/auth':{requireAuthenticatedSession:async()=>shellSession,
    getAuthenticatedMerchantRequest:async()=>({session:shellSession,user:{app_metadata:{merchant_user_id:'u'}}})},
  '@/lib/customer-scope-server':{getContactsAccess:async()=>null},
  '@/lib/loyalty-scope-server':resolver,
  '@/lib/merchant-alerts-repository':{getMerchantOperationalAlerts:async()=>null},
  '@/lib/admin':{isSaasAdminEmail:()=>false},
  '@/components/merchant/merchant-shell':{MerchantShell:()=>null},
  '@/components/merchant/beta-replay-boundary':{BetaReplayBoundary:()=>null},
 },env);
 for(const disabled of [undefined,'false','TRUE','1','']) {
  if(disabled===undefined) delete env.OKADO_LOYALTY_ENABLED; else env.OKADO_LOYALTY_ENABLED=disabled;
  const calls=state.calls;
  assert.equal(await repo.saveLoyaltyProgram(value,null),null);
  assert.equal(await repo.loyaltyOverview(),null);
  await assert.rejects(()=>page.default({searchParams:Promise.resolve({})}),/NOT_FOUND/);
  const shell=await layout.default({children:null}); assert.equal(shell.props.loyaltyVisible,false);
  const request=new Request('https://app.example.test/api/loyalty/program',{method:'POST',headers:{origin:'https://app.example.test','content-type':'application/json'},body:JSON.stringify({...value,programId:null})});
  assert.equal((await route.POST(request)).status,403);
  assert.equal(state.calls,calls,'flag désactivé : aucune lecture ni écriture de stockage fidélité');
 }
});

test('statistiques : validation des filtres, refus et absence de cache', async () => {
 let calls=0, allowed=true;
 const route=load('../app/api/loyalty/statistics/route.ts',{
  '@/lib/loyalty-statistics-server':{readLoyaltyDashboard:async()=>{calls++;return allowed ? { totals:{stamps:0} } : null;}},
 },{});
 const get=query=>route.GET(new Request(`https://app.example.test/api/loyalty/statistics${query}`));
 assert.equal((await get('?period=custom&from=invalid&until=2026-01-01')).status,400);
 assert.equal((await get('?program=invalid')).status,400);
 assert.equal(calls,0);
 const response=await get('?period=7d');
 assert.equal(response.status,200); assert.equal(response.headers.get('cache-control'),'no-store');
 allowed=false; assert.equal((await get('?period=today')).status,403);
});

test('la route refuse les origines étrangères et les données invalides', async () => {
 const env={NODE_ENV:'production'}; let calls=0;
 const security=load('./request-security.ts',{},env);
 const validation=load('./loyalty-program.ts',{},env);
 const route=load('../app/api/loyalty/program/route.ts',{
  '@/lib/request-security':security, '@/lib/loyalty-program':validation,
  '@/lib/loyalty-repository':{saveLoyaltyProgram:async()=>{calls++;return '00000000-0000-0000-0000-000000000002';}},
 },env);
 const post=(origin,threshold)=>new Request('https://app.example.test/api/loyalty/program',{
  method:'POST',headers:{origin,'content-type':'application/json'},
  body:JSON.stringify({programId:null,threshold,reward:'Café',conditions:'',locationIds:['a']}),
 });
 assert.equal((await route.POST(post('https://elsewhere.test',10))).status,403);
 assert.equal((await route.POST(post('https://app.example.test',21))).status,400);
 assert.equal(calls,0);
 assert.equal((await route.POST(post('https://app.example.test',10))).status,200);
 assert.equal(calls,1);
});

test('la création exige une clé UUID valide si une reprise est demandée',async()=>{
 let calls=0, captured;
 const route=load('../app/api/loyalty/program/route.ts',{
  '@/lib/request-security':{assertTrustedMutationRequest:()=>{}},
  '@/lib/loyalty-program':load('./loyalty-program.ts',{},{}),
  '@/lib/loyalty-repository':{saveLoyaltyProgram:async(_input,id,requestId)=>{calls++;captured={id,requestId};return '00000000-0000-4000-8000-000000000002';}},
 },{});
 const post=value=>route.POST(new Request('https://app.example.test/api/loyalty/program',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(value)}));
 const base={threshold:3,reward:'Café',conditions:'',locationIds:['a'],programId:null};
 assert.equal((await post({...base,requestId:'invalid'})).status,400);
 assert.equal((await post({...base,programId:'00000000-0000-4000-8000-000000000002',requestId:'00000000-0000-4000-8000-000000000001'})).status,400);
 assert.equal(calls,0);
 assert.equal((await post({...base,requestId:'00000000-0000-4000-8000-000000000001'})).status,200);
 assert.equal(captured.requestId,'00000000-0000-4000-8000-000000000001');
});
test('la clé de reprise est associée au contexte issu du serveur',async()=>{
 let call;
 const repo=load('./loyalty-repository.ts',{
  '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>({userId:'server-user',workspaceId:'server-workspace',locationId:'server-site',scopeId:'server-scope'})},
  '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{call={name,args};return {data:'program',error:null};}})},
 },{});
 const result=await repo.saveLoyaltyProgram({threshold:3,reward:'Café',conditions:'',locationIds:['server-site']},null,'00000000-0000-4000-8000-000000000001');
 assert.equal(result,'program'); assert.equal(call.name,'loyalty_create_once_1111');
 assert.equal(call.args.p_user,'server-user'); assert.equal(call.args.p_workspace,'server-workspace');
 assert.equal(call.args.p_scope,'server-scope'); assert.equal(call.args.p_location,'server-site');
});

test('statistiques : les libellés Fidélité sont lus dans le scope vérifié et limités aux programmes autorisés', async () => {
 const filters = {};
 let denied = false;
 const admin = {
  from(table) {
   assert.equal(table, 'loyalty_programs_1051');
   return {
    select(columns) { assert.equal(columns, 'id,reward:reward_terms->>reward'); return this; },
    eq(key, value) { filters[key] = value; return this; },
    then(resolve) { return resolve({ data: [{ id: 'a', reward: 'Un café offert' }, { id: 'other', reward: 'Autre programme' }], error: null }); },
   };
  },
  async rpc(name, args) {
   assert.equal(name, 'loyalty_dashboard_1063');
   assert.equal(args.p_scope, 'scope-a');
   return { data: denied ? null : {
    programs: [{ id: 'a', active: true }],
    totals: { usedRewards: 0, availableRewards: 0, rewardUsageRate: null },
    series: [],
    sites: [],
   }, error: null };
  },
 };
 const { readLoyaltyDashboard } = load('./loyalty-statistics-server.ts', {
  '@/lib/loyalty-scope-server': { resolveLoyaltyContext: async () => ({ userId: 'owner', workspaceId: 'workspace-a', scopeId: 'scope-a', locationId: 'site-a' }) },
  '@/lib/supabase': { getSupabaseAdmin: () => admin },
 }, {});
 const filter = { period: '30d', from: null, until: null, program: null, site: null };
 const dashboard = await readLoyaltyDashboard(filter);
 assert.deepEqual(filters, { workspace_id: 'workspace-a', scope_id: 'scope-a' });
 assert.equal(JSON.stringify(dashboard.programs), JSON.stringify([{ id: 'a', active: true, reward: 'Un café offert' }]));
 denied = true;
 assert.equal(await readLoyaltyDashboard(filter), null);
});
