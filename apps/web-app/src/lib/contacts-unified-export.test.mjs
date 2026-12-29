import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {parseContactsQuery} from './contacts-query.mjs';
import {CONTACTS_EXPORT_MAX_ROWS,serializeUnifiedContactsCsv} from './contacts-export.mjs';
const require=createRequire(import.meta.url);

test('export unifié refuse sources partielles, dépassement et identité non autorisée',async()=>{
  const state={data:null,fail:false,calls:[]};
  const deps={'@/lib/contacts-query.mjs':{parseContactsQuery},'@/lib/contacts-export.mjs':{CONTACTS_EXPORT_MAX_ROWS,serializeUnifiedContactsCsv},'@/lib/contacts-history-server':{readHistoricalContacts:async(query,options)=>{state.calls.push({query,options});if(state.fail)throw new Error('sensitive');return state.data;}}};
  const mod={exports:{}},src=ts.transpileModule(readFileSync(new URL('../app/(merchant)/contacts/export-unified/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(src,{module:mod,exports:mod.exports,Request,Response,URL,require:name=>deps[name]??require(name)});
  const call=(query='')=>mod.exports.GET(new Request(`https://fixture.test/contacts/export-unified${query}`));
  assert.equal((await call('?workspace_id=other')).status,400);
  assert.equal((await call()).status,404);
  state.data={partial:true,total:1,rows:[]}; assert.equal((await call()).status,503);
  state.data={partial:false,total:1001,rows:[]}; assert.equal((await call()).status,413);
  state.data={partial:false,total:1,rows:[]}; assert.equal((await call()).status,503);
  state.data={partial:false,total:1,rows:[{firstName:'=FORMULA()',email:'fixture@example.test',sourceTypes:['game'],marketing:'unknown'}]};
  const response=await call('?q=fixture&source=game');
  assert.equal(response.status,200); assert.match(await response.text(),/'=FORMULA\(\)/);
  assert.equal(response.headers.get('cache-control'),'private, no-store');
  assert.equal(state.calls.at(-1).query.perPage,1001); assert.equal(state.calls.at(-1).options.forExport,true);
  state.fail=true; const failure=await call(); assert.equal(failure.status,503); assert.ok(!(await failure.text()).includes('sensitive'));
});
