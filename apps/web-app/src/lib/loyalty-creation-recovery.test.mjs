import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(file,deps={}) {
 const mod={exports:{}};
 const src=ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(src,{module:mod,exports:mod.exports,JSON,Error,Array,Set,Number,require:name=>deps[name]});
 return mod.exports;
}
test('réponse perdue : la même demande reprend la même clé et le programme connu',()=>{
 const program=load('./loyalty-program.ts');
 const recovery=load('./loyalty-creation-recovery.ts',{'@/lib/loyalty-program':program});
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const input={threshold:3,reward:'Café',conditions:'',locationIds:['a']},id='00000000-0000-4000-8000-000000000001';
 const first=recovery.preparePendingCreation(storage,'scope',input,()=>id);
 const second=recovery.preparePendingCreation(storage,'scope',input,()=>{throw Error('nouvelle clé interdite');});
 assert.equal(first.requestId,second.requestId);
 assert.throws(()=>recovery.preparePendingCreation(storage,'scope',{...input,reward:'Thé'},()=>id),/attend sa confirmation/);
 recovery.rememberCreatedProgram(storage,'scope',second,'00000000-0000-4000-8000-000000000002');
 assert.equal(recovery.readPendingCreation(storage,'scope').programId,'00000000-0000-4000-8000-000000000002');
 recovery.clearConfirmedCreation(storage,'scope','00000000-0000-4000-8000-000000000003'); assert.ok(recovery.readPendingCreation(storage,'scope'));
 recovery.clearConfirmedCreation(storage,'scope','00000000-0000-4000-8000-000000000002'); assert.equal(recovery.readPendingCreation(storage,'scope'),null);
 assert.equal(recovery.readPendingCreation(storage,'other'),null);
});
