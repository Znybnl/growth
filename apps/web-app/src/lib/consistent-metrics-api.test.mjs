import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import ts from "typescript";
import * as rules from "./metric-rules.ts";
import { readAllRows } from "./paginated-read.ts";
import * as merchantLogoText from "./merchant-logo-text.ts";
import { readAdminLastSignIns } from "./admin-last-sign-in.ts";
const require=createRequire(import.meta.url);
function load(relative,dependencies={}) {
  const testModule={exports:{}};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(relative,import.meta.url),'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText,{module:testModule,exports:testModule.exports,process,Buffer,Date,Map,Set,Error,URL,Headers,performance,crypto:globalThis.crypto,
    require:name=>name in dependencies?dependencies[name]:name.startsWith('@/')?{}:require(name)});
  return testModule.exports;
}
function query(rows=[], error=null) {
  let from=0,to=Infinity;const q={
    select(){return q},eq(){return q},in(){return q},not(){return q},order(){return q},limit(){return q},
    range(a,b){from=a;to=b;return q},
    then(resolve,reject){return Promise.resolve({data:rows.slice(from,to+1),count:rows.length,error}).then(resolve,reject)},
  };return q;
}
const response={json:Response.json.bind(Response)};
const unwrap=r=>{if(r.error)throw Error('Unavailable');return r.data};
function repository({error=null}={}) {
  const db={
    rpc(name){
      if(name==='get_merchant_page_overview')return query([{campaign_id:'c',
        campaign:{id:'c',merchant_id:'m',title:'Fictif',game_type:'wheel',created_at:'2026-01-01'},
        metrics:{campaign_id:'c',opt_ins:1,undated_redemptions:0,
          scans_count:100,games_count:2,leads_count:1,wins_count:1,redeemed_count:0,actions_count:2,estimated_spend:4},
        pending_redemptions:[{prizeId:'p',count:3}]}],error);
      if(name==='get_merchant_participation_activity')return query([]);
      throw Error('Unexpected RPC '+name);
    },
    from(table){if(table==='prizes')return query([{id:'p',campaign_id:'c',label:'Lot',remaining_quantity:2,total_quantity:10}]);throw Error('Unexpected read '+table)},
  };
  return load('./campaign-repository.ts',{
    '@/lib/merchant-logo-text':merchantLogoText,
    '@/lib/server-performance':{measureServerStage:(_stage,work)=>work()},
    '@/lib/metric-rules':rules,'@/lib/paginated-read':{readAllRows},
    '@/lib/supabase':{getSupabaseAdmin:()=>db,unwrapSupabaseResult:unwrap},
    '@/lib/campaign-defaults':{defaultWheelSubtitleSpacingForTemplate:()=>0},
    '@/lib/poster-utils':{resolvePosterLogoSettings:v=>v,normalizePosterSettings:(v,d)=>d,createPosterSettingsDefaults:()=>({})},
    '@/lib/email-settings':{normalizeCampaignEmailSettings:(v,d)=>d,createCampaignEmailDefaults:()=>({})},
  });
}
test('vrai repository dashboard : opt-ins exacts, attente agrégée, clics et conversion',async()=>{
  const result=await repository().getSupabaseMerchantDashboard({id:'m',companyName:'Commerce fictif'});
  assert.equal(result.campaigns[0].kpis.optIns,1);
  assert.equal(result.campaigns[0].kpis.actions,2);
  assert.equal(result.averageConversion,2);
  assert.equal(result.prizeInventory[0].pendingRedemptions,3);
  assert.equal('actionRate' in result.campaigns[0].kpis,false);
});
test('vrai repository : échec des métriques ne devient pas un zéro fabriqué',async()=>{
  await assert.rejects(()=>repository({error:{message:'database error'}}).getSupabaseMerchantDashboard({id:'m'}));
});

test('#500 sélecteur de campagnes : DTO sans configuration ni image',async()=>{
  const [campaign]=await repository().getSupabaseMerchantCampaignLibrary('m');
  assert.deepEqual(Object.keys(campaign).sort(),
    ['createdAt','gameType','id','isActive','participations','scans','title']);
  assert.equal(campaign.participations,2);
});

test('#500 Résultats : campagne étrangère refusée avant contacts ou configuration',async()=>{
  const result=await repository().getSupabaseCampaignResults('foreign',{id:'m'});
  assert.equal(result,null);
});
test('export paginé : identifiant de jeu étranger refusé avant lecture des contacts',async()=>{
  const reads=[];
  const db={from:table=>{reads.push(table);assert.equal(table,'campaigns');return query([{id:'own',title:'Fictif',merchant_id:'m'}]);}};
  const repo=load('./campaign-repository.ts',{'@/lib/paginated-read':{readAllRows},
    '@/lib/supabase':{getSupabaseAdmin:()=>db,unwrapSupabaseResult:unwrap}});
  const result=await repo.getSupabaseMerchantLeads('m','foreign');
  assert.equal(result.length,0);assert.deepEqual(reads,['campaigns']);
});
test('#1121 les commandes Résultats visent un seul gain du site de session', async () => {
  const calls = [];
  const db = { rpc(name, args) {
    assert.equal(name, 'mutate_merchant_lead_prize_1121');
    calls.push(args);
    return { async maybeSingle() {
      const currentGain = args.p_lead_id === 'own' && args.p_merchant_id === 'site-a';
      return { data: currentGain ? { id: 'own', campaign_id: 'c', status: 'claimed' } : null, error: null };
    } };
  } };
  const { mutateMerchantLeadPrizeInSupabase } = load('./campaign-repository.ts', {
    '@/lib/supabase': { getSupabaseAdmin: () => db },
  });
  const dependencies = {
    'next/server': { NextResponse: response, after() {} },
    '@/lib/auth': { requireAuthenticatedSession: async () => ({ merchant: { id: 'site-a' }, user: { id: 'operator' } }) },
    '@/lib/request-security': load('./request-security.ts'),
    '@/lib/store': {
      redeemLeadPrize: input => mutateMerchantLeadPrizeInSupabase({ ...input, action: 'redeem' }),
      resetLeadPrize: (leadId, merchantId) => mutateMerchantLeadPrizeInSupabase({ leadId, merchantId, action: 'reset' }),
      invalidateMerchantCampaignOverview() {},
    },
    '@/lib/product-analytics': { captureProductEvent() {}, merchantDistinctId() {} },
    '@/lib/support-log': { logSupportEvent() {} },
  };
  const { POST: redeem } = load('../app/api/merchant/leads/[id]/redeem/route.ts', dependencies);
  const { POST: reset } = load('../app/api/merchant/leads/[id]/reset/route.ts', dependencies);
  const { POST: legacyRedeem } = load('../app/api/public/redeem/route.ts', dependencies);
  const params = id => ({ params: Promise.resolve({ id }) });
  const request = (body, origin = 'https://example.test') => new Request('https://example.test/command', {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
  });

  assert.equal((await redeem(request({}, 'https://other.example.test'), params('own'))).status, 403);
  assert.equal(calls.length, 0);
  assert.equal((await redeem(request(undefined), params('own'))).status, 200);
  assert.equal((await redeem(request({ purchaseConfirmed: true, merchantId: 'site-b' }), params('own'))).status, 200);
  assert.equal((await legacyRedeem(request({ leadId: 'own', purchaseConfirmed: 'true' }))).status, 200);
  assert.equal((await redeem(request({ purchaseConfirmed: true }), params('foreign'))).status, 404);
  assert.equal((await legacyRedeem(request({ leadId: 'foreign', purchaseConfirmed: true }))).status, 404);
  assert.equal((await reset(request(undefined), params('foreign'))).status, 404);
  assert.equal((await reset(request(undefined), params('own'))).status, 200);
  assert.deepEqual(calls.map(x => [x.p_lead_id, x.p_merchant_id, x.p_action, x.p_operator_user_id, x.p_purchase_confirmed]), [
    ['own', 'site-a', 'redeem', 'operator', false],
    ['own', 'site-a', 'redeem', 'operator', true],
    ['own', 'site-a', 'redeem', 'operator', false],
    ['foreign', 'site-a', 'redeem', 'operator', true],
    ['foreign', 'site-a', 'redeem', 'operator', true],
    ['foreign', 'site-a', 'reset', null, false],
    ['own', 'site-a', 'reset', null, false],
  ]);
});

test('#1121 la caisse et le retrait par PIN exigent une confirmation booléenne', async () => {
  const purchaseConfirmations = [];
  const dependencies = {
    'next/server': { NextResponse: response },
    '@/lib/auth': { requireAuthenticatedSession: async () => ({ merchant: { id: 'm' }, user: { id: 'operator', role: 'cashier' } }) },
    '@/lib/merchant-access': load('./merchant-access.ts'),
    '@/lib/request-security': load('./request-security.ts'),
    '@/lib/public-security-store': { assertPersistentPublicRateLimit: async () => {} },
    '@/lib/public-redemption-context': { toPublicRedemptionView: context => context },
    '@/lib/store': {
      getPublicRedemptionContext: async () => ({ status: 'available', leadId: 'own', merchantId: 'm' }),
      verifyPublicRedemptionPin: async () => true,
      redeemMerchantLeadPrizeFromCashier: async (input) => {
        purchaseConfirmations.push(input.purchaseConfirmed);
        return { status: 'available' };
      },
    },
    '@/lib/product-analytics': { captureProductEvent() {}, merchantDistinctId() {} },
    '@/lib/support-log': { logSupportEvent() {} },
  };
  const { POST: cashier } = load('../app/api/merchant/cashier/redeem/route.ts', dependencies);
  const { POST: pinRedemption } = load('../app/api/public/redeem/[code]/route.ts', dependencies);
  const request = purchaseConfirmed => new Request('https://example.test/command', {
    method: 'POST', headers: { origin: 'https://example.test' },
    body: JSON.stringify({ leadId: 'own', mode: 'redeem', pin: '1234', idempotencyKey: 'fixture', purchaseConfirmed }),
  });
  const params = { params: Promise.resolve({ code: 'fixture-code' }) };
  for (const purchaseConfirmed of ['false', true]) {
    assert.equal((await cashier(request(purchaseConfirmed))).status, 200);
    assert.equal((await pinRedemption(request(purchaseConfirmed), params)).status, 200);
  }
  assert.deepEqual(purchaseConfirmations, [false, false, true, true]);
});

test('#1121 la caisse échoue sans écriture de secours si sa fonction SQL manque', async () => {
  const { redeemSupabaseCashierLeadPrize } = load('./campaign-repository.ts', {
    '@/lib/supabase': { getSupabaseAdmin: () => ({ rpc(name) {
      assert.equal(name, 'redeem_cashier_lead_prize');
      return { single: async () => ({ data: null, error: { message: 'schema cache unavailable' } }) };
    } }) },
  });
  await assert.rejects(() => redeemSupabaseCashierLeadPrize({ leadId: 'gain', merchantId: 'site-a',
    operatorUserId: 'operator', purchaseConfirmed: true, idempotencyKey: 'fixture' }), /schema cache unavailable/);
});
test('vrai handler stats transmet les opt-ins et la conversion du dashboard',async()=>{
  const dashboard=await repository().getSupabaseMerchantDashboard({id:'m',companyName:'Commerce fictif'});
  const route=load('../app/api/merchant/stats/route.ts',{
    'next/server':{NextResponse:response},'@/lib/auth':{requireAuthenticatedSession:async()=>({merchant:{id:'m'}})},
    '@/lib/store':{getMerchantDashboard:async()=>dashboard},
  });
  const json=await (await route.GET()).json();assert.equal(json.campaigns[0].kpis.optIns,1);assert.equal(json.averageConversion,2);
});
test('erreur SQL de clic : indisponibilité sans détail privé dans le message public',async()=>{
  const db={rpc:async()=>({data:null,error:{code:'PGRST202',message:'private@example.test secret schema'}})};
  const repo=load('./campaign-repository.ts',{'@/lib/metric-rules':rules,'@/lib/supabase':{getSupabaseAdmin:()=>db}});
  await assert.rejects(()=>repo.recordEventInSupabase('c','social_clicked',undefined,{actionId:'action',eventId:'click'}),
    error=>error.status===503 && !/private|secret/.test(error.message));
});
test('vrai Pilotage : essais applicatifs inclus, accès compté au niveau du compte, aucun appel Stripe',async()=>{
  const merchants=[{id:'m',workspace_id:'w',billing_user_id:'user',stripe_subscription_status:null},
    {id:'subscribed',workspace_id:'w',billing_user_id:'user',stripe_subscription_status:'active'},
    {id:'expired',workspace_id:'w',billing_user_id:'user',stripe_subscription_status:null}];
  const db={from:table=>query(table==='merchants'?merchants:table==='merchant_users'?[{id:'user',merchant_id:'m',created_at:'2026-01-01',email:'demo@example.test'}]:table==='merchant_workspaces'?[{id:'w'}]:table==='merchant_user_billing'?[{user_id:'user',trial_end_date:new Date(Date.now()+86400000).toISOString(),subscription_current_period_end:null}]:table==='merchant_workspace_memberships'?[{workspace_id:'w',merchant_user_id:'user',role:'owner',status:'active'}]:[]),
    rpc(name,args) {
      if(name==='get_pilotage_last_sign_ins') {
        assert.deepEqual(args.p_merchant_user_ids,['user']);
        return Promise.resolve({data:[{merchant_user_id:'user',status:'available',last_sign_in_at:'2026-10-24T23:30:00Z'}],error:null});
      }
      assert.equal(name,'get_platform_pilotage_metrics');
      return query([{merchant_id:'m',contacts:1203,pending_rewards:5,low_stock:0,exhausted_stock:1,failed_emails:0,campaigns:0,active_campaigns:0}]);
    }};
  const repo=load('./admin-repository.ts',{
    '@/lib/affiliate-account-directory':load('./affiliate-account-directory.ts'),
    '@/lib/admin-last-sign-in':{readAdminLastSignIns},
    '@/lib/paginated-read':{readAllRows},'@/lib/metric-rules':rules,'@/lib/supabase':{getSupabaseAdmin:()=>db},
    '@/lib/stripe':{getStripeClient:()=>{throw Error('Unexpected Stripe call')}},
  });
  const result=await repo.getSaasAdminOverview();
  assert.equal(result.totals.accounts,1);assert.equal(result.totals.merchants,3);
  assert.equal(result.totals.activeAccounts,1);assert.equal(result.totals.pendingRewards,5);
  assert.equal(result.totals.leads,1203);assert.equal(result.totals.lowStockPrizes,0);
  assert.equal(result.users[0].lastSignIn.status,'available');
  assert.equal(result.users[0].lastSignIn.at,'2026-10-24T23:30:00.000Z');
  assert.equal('app_metadata' in result.users[0],false);
});
test('vrai handler public : action étrangère ou type falsifié refusé, legacy accepté sans fabriquer de partie',async()=>{
  const api=load('./public-api.ts');let calls=0;
  const route=load('../app/api/public/event/route.ts',{
    "@/lib/public-visit": { publicVisitId: () => undefined },
    '@/lib/participation-token':load('./participation-token.ts'),
    'next/server':{NextResponse:response},'@/lib/public-api':api,
    '@/lib/public-security-store':{assertPersistentPublicRateLimit:async()=>{}},
    '@/lib/store':{getPublicCampaign:async()=>({actions:[{id:'action-test',kind:'instagram'}]}),recordEvent:async()=>{calls++;return {id:'event'}}},
  });
  const request=body=>new Request('https://example.test/api/public/event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const base={campaignId:'campaign-test',eventType:'social_clicked',metadata:{actionId:'action-test',eventId:'click-test'}};
  assert.equal((await route.POST(request(null))).status,400);
  assert.equal((await route.POST(request({...base,metadata:{...base.metadata,actionId:'foreign'}}))).status,400);
  assert.equal((await route.POST(request({...base,eventType:'review_clicked'}))).status,400);
  assert.equal((await route.POST(request({...base,metadata:{...base.metadata,eventId:123}}))).status,400);
  assert.equal(calls,0);
  assert.equal((await route.POST(request(base))).status,201);
  assert.equal((await route.POST(request({campaignId:'campaign-test',eventType:'social_clicked'}))).status,201);
  assert.equal((await route.POST(request({...base,eventType:'game_played'}))).status,400);
  assert.equal(calls,2);
});
