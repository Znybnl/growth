import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
import {runWalletSynchronization} from './wallet-sync-scheduler.ts';

test('bounded scheduler retries provider failures and preserves revoked and stale jobs',async()=>{
 const events=[],claim=(cardId,provider,revoked,version)=>({cardId,leaseId:'lease',version,provider,revoked,projection:revoked?null:{}});
 const queue=[claim('a','apple',false,'2'),claim('b','google',false,'1'),claim('c','apple',true,'3'),claim('d','apple',false,'4')];
 const stats={pending:2,retrying:1,leased:0,oldestDueSeconds:10};
 const store={reconcile:async()=>{events.push('page');return 'page';},stats:async()=>stats,claim:async()=>queue.shift()||null,finish:async(c,ok)=>{events.push(['finish',c.cardId,ok]);return c.cardId!=='d';}};
 const apple={synchronize:async id=>events.push(['update',id]),deactivate:async id=>events.push(['revoke',id])};
 const google={synchronize:async()=>{throw Error('offline');},deactivate:async()=>{throw Error('offline');}};
 const result=await runWalletSynchronization(store,{apple,google},{now:()=>1,budgetMs:1000,maxJobs:10,maxPages:2});
 assert.deepEqual(result,{completed:2,retry:1,stale:1,pages:2,stats});
 assert.deepEqual(events,[ ['update','a'],['finish','a',true],['finish','b',false],['revoke','c'],['finish','c',true],['update','d'],['finish','d',true],'page','page' ]);
});

test('existing backlog is processed before creating reconciliation work',async()=>{
 let pages=0,remaining=3;
 const claim={cardId:'a',leaseId:'lease',version:'1',provider:'apple',revoked:false,projection:{}};
 const store={claim:async()=>remaining-->0?claim:null,finish:async()=>true,reconcile:async()=>{pages++;return 'page';},stats:async()=>({pending:remaining,retrying:0,leased:0,oldestDueSeconds:0})};
 const provider={synchronize:async()=>{},deactivate:async()=>{}};
 const result=await runWalletSynchronization(store,{apple:provider,google:provider},{now:()=>1,budgetMs:1000,maxJobs:2,maxPages:2});
 assert.equal(result.completed,2);assert.equal(pages,0);
});

test('post-response wake-up drains work without starting reconciliation',async()=>{
 let claims=0,pages=0;const claim={cardId:'a',leaseId:'lease',version:'1',provider:'apple',revoked:false,projection:{}};
 const store={claim:async()=>claims++===0?claim:null,finish:async()=>true,reconcile:async()=>{pages++;return 'page';},stats:async()=>({pending:0,retrying:0,leased:0,oldestDueSeconds:0})};
 const provider={synchronize:async()=>{},deactivate:async()=>{}};
 const result=await runWalletSynchronization(store,{apple:provider,google:provider},{now:()=>1,budgetMs:1000,maxJobs:3,maxPages:0});
 assert.equal(result.completed,1);assert.equal(pages,0);
});

test('existing recovery job authorizes and isolates the disabled or failing Wallet tick',async()=>{
 const require=createRequire(import.meta.url),env={CRON_SECRET:'synthetic-secret',OKADO_LOYALTY_WALLET_SYNC_ENABLED:'false'},calls=[];
 const deps={'@/app/api/internal/gain-notifications/route':{GET:async req=>new Response(null,{status:req.headers.get('authorization')==='Bearer synthetic-secret'?200:401})},
  '@/lib/google-wallet-sync-server':{optionalGoogleWalletSyncTransport:()=>undefined},'@/lib/wallet-sync-scheduler-server':{runScheduledWalletSynchronization:async()=>{calls.push('run');throw Error('private');}},'@/lib/support-log':{logSupportEvent:(...args)=>calls.push(args)}};
 const mod={exports:{}},code=ts.transpileModule(readFileSync(new URL('../app/api/internal/gain-notifications/recovery/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},Request,Response,require:name=>deps[name]??require(name)});
 const req=auth=>new Request('https://synthetic.test/',{headers:{authorization:auth}});
 assert.equal((await mod.exports.GET(req('Bearer synthetic-secret'))).status,200);assert.equal(calls.length,0);
 env.OKADO_LOYALTY_WALLET_SYNC_ENABLED='true';assert.equal((await mod.exports.GET(req('Bearer wrong'))).status,401);assert.equal(calls.length,0);
 assert.equal((await mod.exports.GET(req('Bearer synthetic-secret'))).status,200);assert.deepEqual(calls,['run',['error','wallet_synchronization_failed']]);
 assert(!JSON.stringify(calls).includes('private'));
});

test('scheduler claims only configured providers and alternates when Google is supplied',async()=>{
 const require=createRequire(import.meta.url),env={OKADO_LOYALTY_WALLET_SYNC_ENABLED:'false'},calls=[];
 const db={rpc:async(name,args)=>{calls.push([name,args]);return {data:{cardId:'card',provider:args.p_provider},error:null};}};
 const deps={'server-only':{},'@/lib/supabase':{getSupabaseAdmin:()=>db},'@/lib/wallet-sync-server':{walletSyncStore:()=>({finish:async()=>true})},'@/lib/apple-wallet-sync-server':{appleWalletProvider:()=>({})},
  '@/lib/wallet-sync-scheduler':{runWalletSynchronization:async store=>[await store.claim(),await store.claim()]}};
 const mod={exports:{}},code=ts.transpileModule(readFileSync(new URL('./wallet-sync-scheduler-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},Date,Number,require:name=>deps[name]??require(name)});
 assert.equal(await mod.exports.runScheduledWalletSynchronization(),null);env.OKADO_LOYALTY_WALLET_SYNC_ENABLED='true';
 const none=await mod.exports.runScheduledWalletSynchronization();assert.equal(none[0],null);assert.equal(calls.length,0);
 env.OKADO_LOYALTY_APPLE_APNS_ENABLED='true';env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED='true';
 const both=await mod.exports.runScheduledWalletSynchronization({});assert.equal(both[0].provider,'apple');assert.equal(both[1].provider,'google');
 assert.deepEqual(calls.map(x=>x[1].p_provider),['apple','google']);
});


test('la reprise planifiée transmet le transport Google uniquement après autorisation',async()=>{
 const require=createRequire(import.meta.url),env={CRON_SECRET:'synthetic-secret',OKADO_LOYALTY_WALLET_SYNC_ENABLED:'true',OKADO_LOYALTY_GOOGLE_WALLET_ENABLED:'false'},calls=[],google={synthetic:true};
 const deps={'@/app/api/internal/gain-notifications/route':{GET:async req=>new Response(null,{status:req.headers.get('authorization')==='Bearer synthetic-secret'?200:401})},
  '@/lib/google-wallet-sync-server':{optionalGoogleWalletSyncTransport:()=>env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED==='true'?google:undefined},
  '@/lib/wallet-sync-scheduler-server':{runScheduledWalletSynchronization:async value=>{calls.push(value);return null;}},'@/lib/support-log':{logSupportEvent:()=>{}}};
 const mod={exports:{}},code=ts.transpileModule(readFileSync(new URL('../app/api/internal/gain-notifications/recovery/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,process:{env},Request,Response,require:name=>deps[name]??require(name)});
 const req=auth=>new Request('https://synthetic.test/',{headers:{authorization:auth}});
 await mod.exports.GET(req('Bearer wrong'));assert.equal(calls.length,0);
 await mod.exports.GET(req('Bearer synthetic-secret'));assert.equal(calls[0],undefined);
 env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED='true';await mod.exports.GET(req('Bearer synthetic-secret'));assert.equal(calls[1],google);
});
