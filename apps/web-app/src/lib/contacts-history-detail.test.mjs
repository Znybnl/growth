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
    '@/lib/auth':{getAuthenticatedSession:async()=>({activeLocationId:'site-a'})},
    '@/lib/contacts-pilot-server':{contactsSiteEnabled:()=>true,isContactsPilot:()=>false},
    'next/navigation':{notFound:()=>{throw new Error('NOT_FOUND');}},
    '@/lib/contacts-history-server':{readHistoricalContacts:async()=>({rows:[{id:'fixture',sources:state.sources,sourceTypes:['game']}],history:[],historyTotal:0})},
    '@/lib/contacts-private-state-server':{readContactsAnchor:async()=> 'legacy:fixture'},
    '@/lib/contacts-query.mjs':{parseContactsQuery:()=>({})},
    '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async capability=>{state.calls++;assert.equal(capability,'loyalty_card_read');return state.pilot?{}:null;}},
    '@/lib/contacts-loyalty-summary-server':{readContactsLoyaltySummary:async()=>{state.summaryCalls++;return env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED==='true'?{programs:[],events:[],timelineIncomplete:false}:null;}},
    '@/lib/contacts-loyalty-history':{mergeContactsLoyaltyHistory:(base)=>({...base,historyTotal:42})},
    '@/components/merchant/contacts-unified-detail':{ContactsUnifiedDetail:()=>null},
    '@/components/merchant/contact-editor':{ContactEditor:()=>null},
    '@/lib/contacts-manual-reader-b2':{readManualEditor:async()=>null},
    '@/lib/contacts-loyalty-card-server-b2':{readAuthorizedLoyaltyCard:async()=>null},
    '@/lib/contacts-history-filters':{readHistoryFilter:()=> 'all'},
    '@/lib/customer-scope-server':{resolveContactsContext:async()=>null},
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
