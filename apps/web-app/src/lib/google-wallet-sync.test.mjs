import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { prepareGoogleWalletMaterial } from './google-wallet-keyring.ts';
import { googleWalletSyncTransport } from './google-wallet-sync.ts';
import { processWalletSync } from './wallet-sync-worker.ts';
import { runWalletSynchronization } from './wallet-sync-scheduler.ts';
const root=new URL('../../../../',import.meta.url), read=p=>readFile(new URL(p,root),'utf8');
const scope={workspace:'w',scope:'00000000-0000-0000-0000-000000000001',program:'00000000-0000-0000-0000-000000000003'},identity='00000000-0000-0000-0000-000000000002',cycle='00000000-0000-0000-0000-000000000005';
const keys={activeVersion:'v1',getKey:()=>Buffer.alloc(32,7)},policy={periodSeconds:30,maxAgeSeconds:30,futureSkewSeconds:3};
test('worker commun Google : projection réelle, reprise, désordre et révocation',async()=>{
 const db=new PGlite(); try {
  for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql','supabase/migrations/20261225160000_wallet_issue_1076.sql','supabase/migrations/20261225170000_wallet_resolve_1076.sql','supabase/migrations/20261225180000_wallet_revoke_1076.sql']) await db.exec(await read(p));
  await db.exec(`create table loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid); create table merchants(workspace_id text,id text,location_status text,company_name text,logo_url text); create table customer_scope_locations(workspace_id text,scope_id uuid,location_id text,valid_from timestamptz,valid_until timestamptz); insert into merchants values('w','site','active','Commerce','https://synthetic.test/logo'); insert into customer_scope_locations values('w','${scope.scope}','site',now()-interval '1 day',null);`);
  for(const p of ['supabase/migrations/20261225190000_wallet_sync_1076.sql','supabase/migrations/20261225210000_google_wallet_material_1077.sql']) await db.exec(await read(p));
  assert.ok(Object.values((await db.query(await read('scripts/precheck-google-wallet-sync-1077.sql'))).rows[0]).every(Boolean));
  await db.exec(await read('supabase/migrations/20261226040000_google_wallet_sync_1077.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/check-google-wallet-sync-1077.sql'))).rows[0]).every(Boolean));
  const envelope=prepareGoogleWalletMaterial(scope,keys), session='a'.repeat(64);
  const id=(await db.query('select google_wallet_issue_1077($1,$2,$3,$4,$5,$6,$7,$8) id',[scope.workspace,scope.scope,session,scope.program,envelope.referenceDigest,envelope.version,envelope.encryptedReference,envelope.encryptedSecret])).rows[0].id;
  let remote=null,ambiguous=true,fail=false,delay=false,release,started; const waiting=new Promise(r=>started=r); let creates=0;
  const client={classExists:async()=>({ok:true}),insertClass:async()=>assert.fail(),objectExists:async()=>remote?{ok:true}:{ok:false,status:404},
   insertObject:async body=>{creates++;remote=body;if(ambiguous){ambiguous=false;return {ok:false,status:0,retryable:true,ambiguous:true};}return {ok:true};},
   updateObject:async(_id,p)=>{if(fail) return {ok:false,status:503,retryable:true}; if(delay){delay=false;started();await new Promise(r=>release=r);}remote={...remote,...p};return {ok:true};},
   expireObject:async()=>{if(!remote)return {ok:false,status:404};remote={...remote,state:'EXPIRED'};return {ok:true};}};
  const store={claim:async()=>(await db.query('select wallet_sync_claim_1076(30) v')).rows[0].v,finish:async(c,ok,seconds)=>(await db.query('select wallet_sync_finish_1076($1,$2,$3,$4,$5) v',[c.cardId,c.leaseId,c.version,ok,seconds])).rows[0].v};
  const readState=async(card,version)=>(await db.query('select google_wallet_sync_state_1077($1,$2) v',[card,version])).rows[0].v;
  const google=googleWalletSyncTransport({issuer:'123',client,read:readState,keyring:()=>keys,policy:()=>policy,ownedLogo:()=>true}); const apple={synchronize:async()=>assert.fail(),deactivate:async()=>assert.fail()};
  const run=()=>processWalletSync(store,{google,apple});
  const schedulerStore={...store,reconcile:async()=>"idle",stats:async()=>({pending:0,retrying:0,leased:0,oldestDueSeconds:0})};
  const scheduled=await runWalletSynchronization(schedulerStore,{google,apple},{now:()=>1,budgetMs:1000,maxJobs:1,maxPages:1});
  assert.equal(scheduled.completed,1); assert.equal(creates,1); assert.equal(remote.loyaltyPoints.balance.string,'1 / 5'); assert.equal(remote.textModulesData.find(x=>x.id==='available').body,'1');
  assert.equal(await run(),'idle');
  await db.query('insert into loyalty_stamps_1051 values($1,$2,$3,$4,$5)',[scope.workspace,scope.scope,scope.program,identity,cycle]);
  fail=true; assert.equal(await run(),'retry'); fail=false;await db.exec('update wallet_sync_jobs_1076 set next_attempt_at=now()');
  assert.equal(await run(),'completed'); assert.equal(remote.loyaltyPoints.balance.string,'2 / 5');assert.equal(creates,1);
  await db.query('insert into loyalty_reward_redemptions_1062 values($1,$2,$3)',['00000000-0000-0000-0000-000000000006',scope.workspace,scope.scope]);
  assert.equal(await run(),'completed');assert.equal(remote.textModulesData.find(x=>x.id==='available').body,'0');

  await db.query('insert into loyalty_stamps_1051 values($1,$2,$3,$4,$5)',[scope.workspace,scope.scope,scope.program,identity,cycle]);
  delay=true; const stale=run(); await waiting;
  await db.query('insert into loyalty_stamps_1051 values($1,$2,$3,$4,$5)',[scope.workspace,scope.scope,scope.program,identity,cycle]);
  await db.exec("update wallet_sync_jobs_1076 set lease_until=now()-interval '1 second'"); assert.equal(await run(),'completed');assert.equal(remote.loyaltyPoints.balance.string,'4 / 5');
  release();assert.equal(await stale,'stale');assert.equal(remote.loyaltyPoints.balance.string,'3 / 5');
  await db.query('select wallet_sync_reconcile_1076($1,$2)',[null,200]);assert.equal(await run(),'completed');assert.equal(remote.loyaltyPoints.balance.string,'4 / 5');
  await db.query('update wallet_cards_1076 set revoked_at=now() where id=$1',[id]); assert.equal(await run(),'completed');assert.equal(remote.state,'EXPIRED');
  await db.query('select wallet_sync_reconcile_1076($1,$2)',[null,200]);assert.equal(await run(),'completed');assert.equal(remote.state,'EXPIRED');assert.equal(creates,1);
  assert.equal((await db.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n,4);
  for(const role of ['anon','authenticated']){await db.exec(`set role ${role}`);await assert.rejects(()=>db.query('select google_wallet_sync_state_1077($1,$2)',[id,1]),{code:'42501'});await db.exec('reset role');}
  await db.exec(await read('supabase/rollback/20261226040000_google_wallet_sync_1077.sql'));
 } finally {await db.close();}
});
test('le transport refuse de synchroniser une association révoquée ou Apple et accepte une absence distante à la révocation',async()=>{
 let reads=0,expires=0; const client={expireObject:async()=>{expires++;return {ok:false,status:404};}};
 const transport=googleWalletSyncTransport({issuer:'123',client,read:async()=>{reads++;return {cardId:'x',referenceDigest:'a'.repeat(64),revoked:true};},keyring:()=>keys,policy:()=>policy,ownedLogo:()=>true});
 await assert.rejects(()=>transport.synchronize('x','1',{}));await transport.deactivate('x','1');assert.equal(expires,1);assert.equal(reads,3);
});

test('une création distante retardée après révocation exige la réconciliation commune',async()=>{
 const envelope=prepareGoogleWalletMaterial(scope,keys),projection={commerce:'Test',stamps:1,threshold:5,reward:'Café',conditions:'',availableRewards:0};
 let revoked=false,remote=null,release,started; const waiting=new Promise(r=>started=r);
 const live=()=>({cardId:'card',referenceDigest:envelope.referenceDigest,revoked,...scope,...envelope,projection,brand:{merchantId:'site',name:'Test',logoUrl:'https://synthetic.test/logo'}});
 const client={objectExists:async()=>remote?{ok:true}:{ok:false,status:404},classExists:async()=>({ok:true}),insertClass:async()=>assert.fail(),updateObject:async()=>assert.fail(),
  insertObject:async body=>{started();await new Promise(r=>release=r);remote=body;return {ok:true};},expireObject:async()=>{if(!remote)return {ok:false,status:404};remote={...remote,state:'EXPIRED'};return {ok:true};}};
 const transport=googleWalletSyncTransport({issuer:'123',client,read:async()=>live(),keyring:()=>keys,policy:()=>policy,ownedLogo:()=>true});
 const pending=transport.synchronize('card','1',projection);await waiting;revoked=true;await transport.deactivate('card','2');release();await assert.rejects(()=>pending);
 assert.equal(remote.state,'ACTIVE');await transport.deactivate('card','3');assert.equal(remote.state,'EXPIRED');
});

test('la réémission met à jour la nouvelle carte sans réactiver son prédécesseur',async()=>{
 const old='a'.repeat(64),next='b'.repeat(64),projection={commerce:'Test',stamps:2,threshold:5,reward:'Café',conditions:'',availableRewards:0};
 const objects=new Map([[`123.${old}`,{state:'ACTIVE'}],[`123.${next}`,{state:'ACTIVE'}]]);
 const client={objectExists:async id=>objects.has(id)?{ok:true}:{ok:false,status:404},updateObject:async(id,p)=>{objects.set(id,{...objects.get(id),...p});return {ok:true};},expireObject:async id=>{objects.set(id,{...objects.get(id),state:'EXPIRED'});return {ok:true};}};
 const transport=googleWalletSyncTransport({issuer:'123',client,read:async id=>({cardId:id,referenceDigest:id==='old'?old:next,revoked:id==='old',projection}),keyring:()=>keys,policy:()=>policy,ownedLogo:()=>true});
 await transport.deactivate('old','1');await transport.synchronize('new','1',projection);await transport.deactivate('old','1');
 assert.equal(objects.get(`123.${old}`).state,'EXPIRED');assert.equal(objects.get(`123.${next}`).state,'ACTIVE');assert.equal(objects.get(`123.${next}`).loyaltyPoints.balance.string,'2 / 5');
});
