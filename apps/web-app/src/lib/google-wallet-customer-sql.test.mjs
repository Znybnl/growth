import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { prepareGoogleWalletMaterial, recoverGoogleWalletMaterial } from './google-wallet-keyring.ts';
const root=new URL('../../../../',import.meta.url), read=p=>readFile(new URL(p,root),'utf8');
test('client Google : association chiffrée réutilisée, isolation et réémission',async()=>{
 const db=new PGlite(); try {
  for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql','supabase/migrations/20261225160000_wallet_issue_1076.sql','supabase/migrations/20261225170000_wallet_resolve_1076.sql','supabase/migrations/20261225180000_wallet_revoke_1076.sql','supabase/migrations/20261225210000_google_wallet_material_1077.sql']) await db.exec(await read(p));
  await db.exec(`create table merchants(workspace_id text,id text,location_status text,company_name text,logo_url text); create table customer_scope_locations(workspace_id text,scope_id uuid,location_id text,valid_from timestamptz,valid_until timestamptz);`);
  await db.exec(await read('supabase/migrations/20261226010000_apple_wallet_reference_1076.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/precheck-google-wallet-customer-1077.sql'))).rows[0]).every(Boolean));
  await db.exec(await read('supabase/migrations/20261226030000_google_wallet_customer_1077.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/check-google-wallet-customer-1077.sql'))).rows[0]).every(Boolean));
  const scope={workspace:'w',scope:'00000000-0000-0000-0000-000000000001',program:'00000000-0000-0000-0000-000000000003'}, keys={activeVersion:'v1',getKey:()=>Buffer.alloc(32,7)};
  const first=prepareGoogleWalletMaterial(scope,keys), second=prepareGoogleWalletMaterial(scope,keys), session='a'.repeat(64);
  const args=e=>[scope.workspace,scope.scope,session,scope.program,e.referenceDigest,e.version,e.encryptedReference,e.encryptedSecret];
  const query='select google_wallet_customer_material_1077($1,$2,$3,$4,$5,$6,$7,$8) value';
  await db.exec('set role service_role'); const one=(await db.query(query,args(first))).rows[0].value, again=(await db.query(query,args(second))).rows[0].value; await db.exec('reset role');
  assert.ok(one.cardId); assert.equal(again.cardId,one.cardId); assert.equal(again.referenceDigest,first.referenceDigest); assert.equal(recoverGoogleWalletMaterial(scope,again,keys).reference,recoverGoogleWalletMaterial(scope,first,keys).reference);
  assert.equal((await db.query(query,['other',...args(first).slice(1)])).rows[0].value,null);
  await db.exec(`insert into restrictions values ('w','${scope.scope}','00000000-0000-0000-0000-000000000002')`); assert.equal((await db.query(query,args(first))).rows[0].value,null); await db.exec('delete from restrictions');
  const replace='select google_wallet_replace_1077($1,$2,$3,$4,$5,$6,$7,$8,$9) id';
  const id=(await db.query(replace,[scope.workspace,scope.scope,session,scope.program,first.referenceDigest,second.referenceDigest,second.version,second.encryptedReference,second.encryptedSecret])).rows[0].id;
  assert.ok(id); assert.notEqual(id,one.cardId); const next=(await db.query(query,args(first))).rows[0].value; assert.equal(next.cardId,id); assert.equal(next.referenceDigest,second.referenceDigest);
  assert.equal((await db.query('select google_wallet_material_read_1077($1,$2,$3,$4,$5) value',[scope.workspace,scope.scope,session,scope.program,first.referenceDigest])).rows[0].value,null);
  const apple=(await db.query('select wallet_issue_1076($1,$2,$3,$4,$5,$6) id',[scope.workspace,scope.scope,session,scope.program,'apple','c'.repeat(64)])).rows[0].id; assert.ok(apple); assert.notEqual(apple,id);
  for(const role of ['anon','authenticated']) {await db.exec(`set role ${role}`); await assert.rejects(()=>db.query(query,args(first)),{code:'42501'}); await db.exec('reset role');}
  await db.exec(await read('supabase/rollback/20261226030000_google_wallet_customer_1077.sql'));
 } finally {await db.close();}
});
