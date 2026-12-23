import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const root=new URL('../../../../',import.meta.url), read=p=>readFile(new URL(p,root),'utf8');
test('revocation and reissuance preserve rights, isolation and idempotence',async()=>{
 const db=new PGlite(); try {
  for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql','supabase/migrations/20261225160000_wallet_issue_1076.sql','supabase/migrations/20261225170000_wallet_resolve_1076.sql']) await db.exec(await read(p));
  assert.ok(Object.values((await db.query(await read('scripts/precheck-wallet-revoke-1076.sql'))).rows[0]).every(Boolean));
  await db.exec(await read('supabase/migrations/20261225180000_wallet_revoke_1076.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/check-wallet-revoke-1076.sql'))).rows[0]).every(Boolean));
  const scope='00000000-0000-0000-0000-000000000001',program='00000000-0000-0000-0000-000000000003';
  const issue=async(provider,digest)=>(await db.query('select wallet_issue_1076($1,$2,$3,$4,$5,$6) id',['w',scope,'a'.repeat(64),program,provider,digest.repeat(64)])).rows[0].id;
  const apple=await issue('apple','c'), google=await issue('google','e'); assert.ok(apple && google);
  const before=(await db.query('select * from loyalty_cycles_1051')).rows;
  const call='select wallet_replace_1076($1,$2,$3,$4,$5,$6,$7) id', args=['w',scope,'a'.repeat(64),program,'apple','c'.repeat(64),null];
  const replace=async a=>(await db.query(call,a)).rows[0].id;
  assert.equal(await replace(['other',...args.slice(1)]),null);
  assert.equal(await replace([...args.slice(0,2),'f'.repeat(64),...args.slice(3)]),null);
  assert.equal(await replace([...args.slice(0,6),'e'.repeat(64)]),null);
  assert.equal((await db.query('select revoked_at from wallet_cards_1076 where id=$1',[apple])).rows[0].revoked_at,null);
  await db.exec('set role service_role'); assert.equal(await replace(args),apple); assert.equal(await replace(args),apple); await db.exec('reset role');
  const readCard=async(provider,digest)=>(await db.query('select wallet_read_1076($1,$2,$3,$4,$5,$6) v',['w',scope,program,provider,digest.repeat(64),'a'.repeat(64)])).rows[0].v;
  assert.equal(await readCard('apple','c'),null); assert.ok(await readCard('google','e'));
  const next=await replace([...args.slice(0,6),'d'.repeat(64)]); assert.ok(next); assert.notEqual(next,apple);
  assert.equal(await replace([...args.slice(0,6),'d'.repeat(64)]),next);
  assert.equal(await replace([...args.slice(0,6),'1'.repeat(64)]),null);
  assert.ok(await readCard('apple','d')); assert.equal(await readCard('apple','c'),null);
  const googleArgs=['w',scope,'a'.repeat(64),program,'google','e'.repeat(64),'2'.repeat(64)];
  const googleNext=await replace(googleArgs); assert.ok(googleNext); assert.equal(await replace(googleArgs),googleNext);
  assert.equal(await readCard('google','e'),null); assert.ok(await readCard('google','2')); assert.ok(await readCard('apple','d'));
  await db.exec("insert into restrictions values ('w','"+scope+"','00000000-0000-0000-0000-000000000002')");
  assert.equal(await readCard('google','2'),null); assert.equal(await readCard('apple','d'),null); assert.equal(await replace(args),null);
  assert.equal((await db.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from loyalty_rewards_1051')).rows[0].n,2);
  assert.deepEqual((await db.query('select * from loyalty_cycles_1051')).rows,before);
  const rollback=await read('supabase/rollback/20261225180000_wallet_revoke_1076.sql');
  await assert.rejects(()=>db.exec(rollback),/Rollback refusé/); await db.exec('rollback');
  for(const role of ['anon','authenticated']) {await db.exec(`set role ${role}`); await assert.rejects(()=>db.query(call,args),{code:'42501'}); await db.exec('reset role');}
 } finally {await db.close();}
});
