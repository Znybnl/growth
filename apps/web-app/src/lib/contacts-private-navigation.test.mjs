import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseContactsQuery} from './contacts-query.mjs';
import * as primitive from './contacts-private-state-1091.mjs';
const require=createRequire(import.meta.url);
function load(path,deps,env) {
  const mod={exports:{}};
  const source=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(source,{module:mod,exports:mod.exports,process:{env},Buffer,URL,URLSearchParams,Request,Response,require:name=>deps[name]??require(name)});
  return mod.exports;
}
test('search POST and opaque anchors keep contact data out of navigation URLs',async()=>{
  const jar=new Map(), options=[];
  let user='synthetic-user';
  const env={NODE_ENV:'production',OKADO_CRM_UI_ENABLED:'true',SUPABASE_SERVICE_ROLE_KEY:'synthetic-server-secret-0000000000000000'};
  const auth={getAuthenticatedSession:async()=>({user:{id:user},workspace:{id:'workspace'},activeLocationId:'site'})};
  const cookieStore={get:name=>jar.has(name)?{value:jar.get(name)}:undefined,set:(name,value,opts)=>{jar.set(name,value);options.push(opts);}};
  const server=load('./contacts-private-state-server.ts',{'server-only':{},'next/headers':{cookies:async()=>cookieStore},'@/lib/auth':auth,'@/lib/contacts-private-state-1091.mjs':primitive},env);
  const route=load('../app/(merchant)/contacts/filter/route.ts',{
    '@/lib/auth':auth,
    '@/lib/contacts-pilot-server':load('./contacts-pilot-server.ts',{'server-only':{}},env),
    '@/lib/customer-scope-server':{resolveContactsContext:async()=>null},
    '@/lib/request-security':{assertTrustedMutationRequest:req=>{if(req.headers.get('origin')!=='https://app.example.test') throw Error('untrusted');}},
    '@/lib/contacts-query.mjs':{parseContactsQuery},'@/lib/contacts-private-state-server':server,
  },env);
  const request=origin=>new Request('https://app.example.test/contacts/filter',{method:'POST',headers:{origin,'content-type':'application/x-www-form-urlencoded','content-length':'58'},body:'q=person%40example.test&source=game&marketing=all&sort=recent'});
  assert.equal((await route.POST(request('https://other.example.test'))).status,400);
  const response=await route.POST(request('https://app.example.test'));
  assert.equal(response.status,303);
  assert.ok(!response.headers.get('location').includes('person'));
  assert.equal(await server.readContactsSearch(),'person@example.test');
  assert.ok(![...jar.values()][0].includes('person'));
  assert.equal(options[0].httpOnly,true); assert.equal(options[0].secure,true); assert.equal(options[0].sameSite,'lax');
  const [id]=await server.makeContactsAnchors(['legacy:synthetic-lead']);
  assert.ok(!id.includes('synthetic-lead')); assert.equal(await server.readContactsAnchor(id),'legacy:synthetic-lead');
  env.OKADO_CRM_UI_ENABLED='pilot';
  env.OKADO_CONTACTS_PROJECTED_READ_ENABLED='true';
  env.OKADO_CONTACTS_PILOT_LOCATION_ID='other-site';
  assert.equal((await route.POST(request('https://app.example.test'))).status,404);
  assert.equal(options.length,1);
  user='other-user'; assert.equal(await server.readContactsSearch(),null); assert.equal(await server.readContactsAnchor(id),null);
});

test('rendered Contacts links and form action do not contain the search or a source identifier',()=>{
  const mod={exports:{}};
  const path='../components/merchant/contacts-unified-view.tsx';
  const source=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  const box=({children})=>React.createElement('div',null,children);
  const deps={'next/link':{__esModule:true,default:({href,children,...props})=>React.createElement('a',{href,...props},children)},
    '@/components/ui/button':{Button:box},
    './contact-editor':{ContactEditor:()=>null},
    './contacts-display':load('../components/merchant/contacts-display.tsx',{},{}),
    './contacts-secondary-filters':{ContactsSecondaryFilters:box},
    './contacts-scroll-memory':{ContactsScrollMemory:()=>null,
      ContactsRowLink:({href,children})=>React.createElement('a',{href},children)},
    '@/components/ui/workspace':{PageHeader:box,SectionCard:box}};
  vm.runInNewContext(source,{module:mod,exports:mod.exports,URLSearchParams,Intl,Date,require:name=>deps[name]??require(name)});
  const data={partial:false,total:1,uniqueAddresses:1,participations:1,rows:[{id:'p1_opaque',email:'person@example.test',firstName:'Person',participations:1,prizeSources:0,firstParticipationAt:null,lastParticipationAt:null,lastSourceAt:'2026-01-01',sourceTypes:['game'],marketing:'unknown'}]};
  const html=renderToStaticMarkup(React.createElement(mod.exports.ContactsUnifiedView,{data,query:{q:'person@example.test',page:1,perPage:25,source:'game',marketing:'all',sort:'recent'},canManage:true,canExport:true,canLegacyExport:true}));
  for (const match of html.matchAll(/(?:href|action)="([^"]*)"/g)) {
    assert.ok(!match[1].includes('person')); assert.ok(!match[1].includes('legacy:'));
  }
  assert.match(html,/action="\/contacts\/filter" method="post"/);
  assert.match(html,/\/contacts\/p1_opaque/);
  assert.ok(!html.includes('/contacts/export?'));
  const partial=renderToStaticMarkup(React.createElement(mod.exports.ContactsUnifiedView,{data:{...data,partial:true,crmAvailable:true},query:{q:'',page:1,perPage:25,source:'all',marketing:'all',sort:'recent'},canManage:true,canExport:true,canLegacyExport:true}));
  assert.ok(partial.includes('/contacts/export?'));
  assert.ok(!partial.includes('/contacts/export-unified?'));
  assert.ok(!partial.includes('/api/merchant/leads?'));
  const pilot=renderToStaticMarkup(React.createElement(mod.exports.ContactsUnifiedView,{
    data:{...data,rows:[],total:0,uniqueAddresses:0,participations:0,partial:true,independentOnly:true},
    query:{q:'',page:1,perPage:25,source:'all',marketing:'all',sort:'recent'},
    canManage:false,canExport:true,canLegacyExport:true,
  }));
  assert.match(pilot,/totaux portent sur les contacts accessibles/);
  assert.match(pilot,/Aucun contact accessible/);
  assert.doesNotMatch(pilot,/export-unified|format=csv|0 participation|value="game"|value="import"/);
});
