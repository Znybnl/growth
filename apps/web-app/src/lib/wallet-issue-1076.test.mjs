import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const root = new URL('../../../../', import.meta.url);
const read = p => readFile(new URL(p, root), 'utf8');
const scope='00000000-0000-0000-0000-000000000001', program='00000000-0000-0000-0000-000000000003';
const otherScope='00000000-0000-0000-0000-000000000011', otherProgram='00000000-0000-0000-0000-000000000013';
const call='select public.wallet_issue_1076($1,$2,$3,$4,$5,$6) as id';
test('Wallet issuance is authorized, idempotent and scope isolated', async () => {
 const db=new PGlite();
 try {
  await db.exec(await read('apps/web-app/src/lib/wallet-issue-1076-fixture.sql'));
  await db.exec(await read('supabase/migrations/20261225100000_wallet_cards_1076.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/precheck-wallet-issue-1076.sql'))).rows[0]).every(Boolean));
  await db.exec(await read('supabase/migrations/20261225160000_wallet_issue_1076.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/check-wallet-issue-1076.sql'))).rows[0]).every(Boolean));
  const args=['w',scope,'a'.repeat(64),program,'apple','c'.repeat(64)];
  const issue=async a=>(await db.query(call,a)).rows[0].id;
  await db.exec('set role service_role'); const id=await issue(args); assert.ok(id); assert.equal(await issue(args),id); await db.exec('reset role');
  assert.equal(await issue([...args.slice(0,5),args[2]]),null);
  const otherId=await issue(['other',otherScope,'b'.repeat(64),otherProgram,'google','e'.repeat(64)]); assert.ok(otherId); assert.notEqual(otherId,id);
  assert.equal(await issue([...args.slice(0,5),'d'.repeat(64)]),null);
  assert.equal(await issue(['other',scope,...args.slice(2)]),null);
  assert.equal(await issue(['w',otherScope,...args.slice(2)]),null);
  assert.equal(await issue(['w',scope,'b'.repeat(64),program,'apple','e'.repeat(64)]),null);
  assert.equal(await issue(['w',scope,'f'.repeat(64),program,'apple','c'.repeat(64)]),null);
  const secondIdentity=await issue(['w',scope,'f'.repeat(64),program,'apple','1'.repeat(64)]); assert.ok(secondIdentity); assert.notEqual(secondIdentity,id);
  assert.equal(await issue(['w',scope,'a'.repeat(64),otherProgram,'apple','e'.repeat(64)]),null);
  assert.equal(await issue(['w',scope,'x'.repeat(64),program,'apple','e'.repeat(64)]),null);
  await db.exec("update entitlements set enabled=false where scope_id='"+scope+"'"); assert.equal(await issue(args),null);
  await db.exec("update entitlements set enabled=true; insert into restrictions values ('w','"+scope+"','00000000-0000-0000-0000-000000000002')"); assert.equal(await issue(args),null);
  await db.exec('delete from restrictions; update loyalty_programs_1051 set active=false'); assert.equal(await issue(args),null);
  await db.exec("update loyalty_programs_1051 set active=true; update loyalty_sessions set revoked_at=now() where token_digest=repeat('a',64)"); assert.equal(await issue(args),null);
  await db.exec("update loyalty_sessions set revoked_at=null,expires_at=now()-interval '1 second' where token_digest=repeat('a',64)"); assert.equal(await issue(args),null);
  assert.equal((await db.query('select count(*)::int n from wallet_cards_1076')).rows[0].n,3);
  for(const role of ['anon','authenticated']) {await db.exec(`set role ${role}`); await assert.rejects(()=>db.query(call,args),{code:'42501'}); await db.exec('reset role');}
  await db.exec(await read('supabase/rollback/20261225160000_wallet_issue_1076.sql'));
  assert.equal((await db.query('select count(*)::int n from wallet_cards_1076')).rows[0].n,3);
 } finally {await db.close();}
});
