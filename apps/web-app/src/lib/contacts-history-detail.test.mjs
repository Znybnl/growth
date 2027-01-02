import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);

test('la fiche ne propose la caisse Fidélité que si ses contrôles existants le permettent',async()=>{
  const env={OKADO_LOYALTY_CHECKOUT_ENABLED:'false'}, state={pilot:true,calls:0,sources:1,summaryCalls:0};
  const deps={
    '@/lib/auth':{getAuthenticatedMerchantRequest:async()=>({session:{activeLocationId:'site-a'},user:{}})},
    '@/lib/server-performance':{measureServerStage:(_stage,work)=>work()},
    '@/lib/contacts-pilot-server':{contactsSiteEnabled:()=>true,isContactsPilot:()=>false,isContactsRollout:()=>false},
    'next/navigation':{notFound:()=>{throw new Error('NOT_FOUND');}},
    '@/lib/contacts-detail-server':{readContactDetail:async()=>({rows:[{id:'fixture',sources:state.sources,sourceTypes:['game']}],history:[],historyTotal:0})},
    '@/lib/contacts-private-state-server':{readContactsAnchor:async()=> 'legacy:fixture'},
    '@/lib/contacts-query.mjs':{parseContactsQuery:()=>({})},
    '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async capability=>{state.calls++;assert.equal(capability,'loyalty_card_read');return state.pilot?{}:null;}},
    '@/lib/contacts-loyalty-summary-server':{readContactsLoyaltySummary:async()=>{state.summaryCalls++;return env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED==='true'?{programs:[],events:[],timelineIncomplete:false}:null;}},
    '@/lib/contacts-loyalty-history':{mergeContactsLoyaltyHistory:(base)=>({...base,historyTotal:42})},
    '@/components/merchant/contacts-unified-detail':{ContactsUnifiedDetail:()=>null},
    '@/components/merchant/contact-editor':{ContactEditor:()=>null},
    '@/components/merchant/contacts-display':{ContactMarketingBadge:()=>null},
    '@/lib/contacts-manual-reader-b2':{readManualEditor:async()=>null},
    '@/lib/contacts-loyalty-card-server-b2':{readAuthorizedLoyaltyCard:async()=>null},
    '@/lib/contacts-history-filters':{readHistoryFilter:()=> 'all'},
    '@/lib/customer-scope-server':{getContactsAccess:async()=>null},
    '@/lib/contacts-repository':{listContacts:async()=>null},
    '@/components/ui/workspace':{},
  };
  const mod={exports:{}},src=ts.transpileModule(readFileSync(new URL('../app/(merchant)/contacts/[id]/page.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(src,{module:mod,exports:mod.exports,process:{env},URLSearchParams,require:name=>deps[name]??require(name)});
  const props={params:Promise.resolve({id:'p1_fixture'}),searchParams:Promise.resolve({})};
  assert.equal((await mod.exports.default(props)).props.canUseCheckout,false); assert.equal(state.calls,0);
  env.OKADO_LOYALTY_CHECKOUT_ENABLED='true';
  assert.equal((await mod.exports.default(props)).props.canUseCheckout,true);
  state.pilot=false; assert.equal((await mod.exports.default(props)).props.canUseCheckout,false);
  env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED='true';state.sources=2;
  const before=state.summaryCalls;assert.equal((await mod.exports.default(props)).props.loyalty,null);assert.equal(state.summaryCalls,before);
  state.sources=1;state.pilot=true;const withLoyalty=await mod.exports.default(props);assert.equal(withLoyalty.props.data.historyTotal,42);
});

test('l’API d’historique vérifie l’accès et ne renvoie que les champs d’affichage',async()=>{
  const state={site:'a', pilot:true, calls:0, anchor:'crm:synthetic', authorized:true, cardUnavailable:false};
  const filters=await import('./contacts-history-filters.ts');
  const route=ts.transpileModule(readFileSync(new URL('../app/(merchant)/contacts/[id]/history/route.ts',import.meta.url),'utf8'),
    {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const mod={exports:{}};
  const deps={
    '@/lib/auth':{getAuthenticatedMerchantRequest:async()=>({session:{activeLocationId:state.site},user:{}})},
    '@/lib/contacts-pilot-server':{contactsSiteEnabled:site=>site==='a',isContactsPilot:()=>state.pilot,isContactsHistoryPilot:()=>false,isContactsRollout:()=>false},
    '@/lib/contacts-private-state-server':{readContactsAnchor:async id=>id==='p1_scoped'?state.anchor:null,
      makeContactsDetailVersion:async()=> 'test-revision'},
    '@/lib/contacts-history-filters':filters,
    '@/lib/server-performance':{measureServerStage:(_stage,work)=>work()},
    '@/lib/contacts-detail-server':{
      readContactDetail:async(_viewer,query)=>{
        state.calls++;
        assert.equal(query.anchor,state.anchor);
        assert.equal(query.event,'email');
        assert.equal(query.page,2);
        return state.authorized ? {rows:[{}],history:[{kind:'email',status:'delivered',id:'sensitive-fact-id',
          source:'private-source',email:'private@example.test',createdAt:'2026-01-01'}],historyTotal:27,partial:true,detailFilters:true} : null;
      },
      readContactCard:async(_viewer,_anchor,page,limit)=>{
        if(state.cardUnavailable) throw new Error('private-error');
        assert.equal(page,1);
        assert.equal(limit,1);
        return {rows:[{}],history:[{kind:'loyalty_stamp'}],historyTotal:1,partial:true};
      },
    },
  };
  vm.runInNewContext(route,{module:mod,exports:mod.exports,URL,Request,Response,require:name=>{
    assert.ok(Object.hasOwn(deps,name));
    return deps[name];
  }});
  const get=(query,id='p1_scoped')=>mod.exports.GET(new Request('https://app.example.test/contacts/p1_scoped/history?'+query),
    {params:Promise.resolve({id})});
  const ok=await get('event=email&page=2');
  assert.equal(ok.status,200);
  assert.equal(ok.headers.get('cache-control'),'private, no-store');
  assert.equal(ok.headers.get('referrer-policy'),'no-referrer');
  assert.equal(ok.headers.has('etag'),false);
  const response=await ok.json();
  assert.equal(response.version,'test-revision');
  assert.equal(response.total,27);
  assert.equal(response.partial,true);
  assert.equal(response.history[0].status,'delivered');
  assert.doesNotMatch(JSON.stringify(response),/private@example|sensitive-fact-id|private-source/);
  assert.equal((await get('event=email&page=2','p1_other')).status,404);
  assert.equal((await get('event=email&page=2&q=fictif')).status,400);
  assert.equal((await get('event=game')).status,404);
  state.site='b';
  assert.equal((await get('event=email&page=2')).status,404);
  assert.equal(state.calls,1);
  state.site='a';
  state.authorized=false;
  assert.equal((await get('event=email&page=2')).status,404);
  state.anchor='loyalty:synthetic';
  const empty=await get('event=email');
  assert.deepEqual(await empty.json(),{history:[],total:0,partial:true,version:'test-revision'});
  state.cardUnavailable=true;
  const unavailable=await get('event=loyalty');
  assert.equal(unavailable.status,503);
  assert.equal(await unavailable.text(),'');
});
