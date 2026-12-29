import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const root=new URL('../../../../',import.meta.url), read=p=>readFile(new URL(p,root),'utf8');
const scope='00000000-0000-0000-0000-000000000001', program='00000000-0000-0000-0000-000000000003', auth='00000000-0000-0000-0000-000000000099';
const checkout='select wallet_resolve_checkout_1076($1,$2,$3,$4,$5,$6,$7) value';
const customer='select wallet_read_1076($1,$2,$3,$4,$5,$6) value';
test('Wallet resolution checks scope, authorization and current registry rights',async()=>{
 const db=new PGlite(); try {
  for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql']) await db.exec(await read(p));
  assert.ok(Object.values((await db.query(await read('scripts/precheck-wallet-projection-1076.sql'))).rows[0]).every(Boolean));
  await db.exec(await read('supabase/migrations/20261225110000_wallet_projection_1076.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/check-wallet-projection-1076.sql'))).rows[0]).every(Boolean));
  assert.ok(Object.values((await db.query(await read('scripts/precheck-wallet-resolve-1076.sql'))).rows[0]).every(Boolean));
  await db.exec(await read('supabase/migrations/20261225170000_wallet_resolve_1076.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/check-wallet-resolve-1076.sql'))).rows[0]).every(Boolean));
  await db.query('insert into wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values ($1,$2,$3,$4,$5,$6)',['w',scope,'00000000-0000-0000-0000-000000000002',program,'apple','c'.repeat(64)]);
  const args=[auth,'w','site',scope,program,'apple','c'.repeat(64)], ca=['w',scope,program,'apple','c'.repeat(64),'a'.repeat(64)];
  const resolve=async a=>(await db.query(checkout,a)).rows[0].value, get=async a=>(await db.query(customer,a)).rows[0].value;
  const expected={commerce:'Test',threshold:5,stamps:1,reward:'frozen',conditions:'old terms',availableRewards:1};
  await db.exec('set role service_role'); const res=await resolve(args); assert.deepEqual(res.projection,expected); assert.deepEqual(await get(ca),expected); await db.exec('reset role');
  assert.ok(res.cardId); assert.equal(res.identityId,'00000000-0000-0000-0000-000000000002');
  await db.query('insert into wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values ($1,$2,$3,$4,$5,$6)',['w',scope,'00000000-0000-0000-0000-000000000002',program,'google','e'.repeat(64)]);
  assert.deepEqual((await resolve([...args.slice(0,5),'google','e'.repeat(64)])).projection,expected);
  assert.deepEqual(await get([...ca.slice(0,3),'google','e'.repeat(64),ca[5]]),expected);
  assert.equal(await resolve(['00000000-0000-0000-0000-000000000098',...args.slice(1)]),null);
  for(const a of [[...args.slice(0,6),'d'.repeat(64)],[auth,'other','site',scope,program,'apple','c'.repeat(64)],[auth,'w','site','00000000-0000-0000-0000-000000000011',program,'apple','c'.repeat(64)],[auth,'w','site',scope,'00000000-0000-0000-0000-000000000013','apple','c'.repeat(64)],[...args.slice(0,5),'google',args[6]],[auth,'w','wrong',scope,program,'apple',args[6]]]) assert.equal(await resolve(a),null);
  assert.equal(await get([...ca.slice(0,5),'f'.repeat(64)]),null);
  await db.exec('update loyalty_program_sites_1051 set active=false'); assert.equal(await resolve(args),null); await db.exec('update loyalty_program_sites_1051 set active=true');
  await db.exec("update loyalty_sessions set revoked_at=now() where token_digest=repeat('a',64)"); assert.equal(await get(ca),null); await db.exec("update loyalty_sessions set revoked_at=null where token_digest=repeat('a',64)");
  await db.exec('update checkout_access set allowed=false'); assert.equal(await resolve(args),null); await db.exec('update checkout_access set allowed=true');
  await db.exec("insert into restrictions values ('w','"+scope+"','00000000-0000-0000-0000-000000000002')"); assert.equal(await resolve(args),null); assert.equal(await get(ca),null); await db.exec('delete from restrictions');
  await db.exec('update wallet_cards_1076 set revoked_at=now()'); assert.equal(await resolve(args),null); assert.equal(await get(ca),null); await db.exec('update wallet_cards_1076 set revoked_at=null');
  await db.exec('update loyalty_programs_1051 set active=false'); assert.equal(await resolve(args),null); assert.deepEqual(await get(ca),expected);
  await db.exec('update loyalty_programs_1051 set active=true; update entitlements set enabled=false'); assert.equal(await get(ca),null);
  assert.equal((await db.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n,1); assert.equal((await db.query('select count(*)::int n from loyalty_rewards_1051')).rows[0].n,2); assert.equal((await db.query('select count(*)::int n from loyalty_reward_redemptions_1062')).rows[0].n,1);
  for(const role of ['anon','authenticated']) {await db.exec(`set role ${role}`); await assert.rejects(()=>db.query(checkout,args),{code:'42501'}); await assert.rejects(()=>db.query(customer,ca),{code:'42501'}); await db.exec('reset role');}
  await db.exec(await read('supabase/rollback/20261225170000_wallet_resolve_1076.sql')); await db.exec(await read('supabase/rollback/20261225110000_wallet_projection_1076.sql'));
 } finally {await db.close();}
});
