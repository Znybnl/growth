import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const root=new URL('../../../../',import.meta.url), read=p=>readFile(new URL(p,root),'utf8');
test('lecture association Google isolée, sans création, et permissions',async()=>{
 const db=new PGlite();try{
  for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql','supabase/migrations/20261225160000_wallet_issue_1076.sql','supabase/migrations/20261225170000_wallet_resolve_1076.sql','supabase/migrations/20261225180000_wallet_revoke_1076.sql'])await db.exec(await read(p));
  assert.ok(Object.values((await db.query(await read('scripts/precheck-google-wallet-view-lookup.sql'))).rows[0]).every(Boolean));
  await db.exec(await read('supabase/migrations/20261226130000_google_wallet_view_lookup.sql'));
  assert.ok(Object.values((await db.query(await read('scripts/check-google-wallet-view-lookup.sql'))).rows[0]).every(Boolean));
  const scope='00000000-0000-0000-0000-000000000001',program='00000000-0000-0000-0000-000000000003',session='a'.repeat(64),digest='b'.repeat(64);
  const args=['w',scope,session,program], lookup='select google_wallet_view_lookup($1,$2,$3,$4) value';
  await db.exec('set role service_role');assert.equal((await db.query(lookup,args)).rows[0].value,null);
  await db.query('select wallet_issue_1076($1,$2,$3,$4,$5,$6)',[...args.slice(0,3),program,'google',digest]);
  assert.equal((await db.query(lookup,args)).rows[0].value,digest);
  assert.equal((await db.query(lookup,['other',...args.slice(1)])).rows[0].value,null);
  assert.equal((await db.query(lookup,['w',scope,'f'.repeat(64),program])).rows[0].value,null);
  await db.exec('reset role');
  const before=(await db.query('select count(*)::int count from wallet_cards_1076')).rows[0].count;await db.query(lookup,args);assert.equal((await db.query('select count(*)::int count from wallet_cards_1076')).rows[0].count,before);
  await db.exec(`update wallet_cards_1076 set revoked_at=clock_timestamp() where reference_digest='${digest}'`);assert.equal((await db.query(lookup,args)).rows[0].value,null);
  await db.exec(`update wallet_cards_1076 set revoked_at=null where reference_digest='${digest}'`);
  await db.exec(`update entitlements set enabled=false where scope_id='${scope}'`);assert.equal((await db.query(lookup,args)).rows[0].value,null);
  await db.exec(`update entitlements set enabled=true where scope_id='${scope}'`);
  await db.exec(`insert into restrictions values ('w','${scope}','00000000-0000-0000-0000-000000000002')`);
  assert.equal((await db.query(lookup,args)).rows[0].value,null);
  for(const role of ['anon','authenticated']){await db.exec(`set role ${role}`);await assert.rejects(()=>db.query(lookup,args),{code:'42501'});await db.exec('reset role');}
  await db.exec(await read('supabase/rollback/20261226130000_google_wallet_view_lookup.sql'));
 } finally {await db.close();}
});
