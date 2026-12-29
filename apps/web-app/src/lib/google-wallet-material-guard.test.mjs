import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const root=new URL("../../../../",import.meta.url), read=p=>readFile(new URL(p,root),"utf8");
test("la base interdit une carte Google active sans matériel, mais préserve Apple",async()=>{
 const db=new PGlite(); try {
  for(const p of ["apps/web-app/src/lib/wallet-issue-1076-fixture.sql","apps/web-app/src/lib/wallet-resolve-1076-fixture.sql","supabase/migrations/20261225100000_wallet_cards_1076.sql","supabase/migrations/20261225110000_wallet_projection_1076.sql","supabase/migrations/20261225160000_wallet_issue_1076.sql","supabase/migrations/20261225170000_wallet_resolve_1076.sql","supabase/migrations/20261225180000_wallet_revoke_1076.sql","supabase/migrations/20261225210000_google_wallet_material_1077.sql"]) await db.exec(await read(p));
  assert.ok(Object.values((await db.query(await read("scripts/precheck-google-wallet-material-guard-1077.sql"))).rows[0]).every(Boolean));
  await db.exec(await read("supabase/migrations/20261225230000_google_wallet_material_guard_1077.sql"));
  assert.ok(Object.values((await db.query(await read("scripts/check-google-wallet-material-guard-1077.sql"))).rows[0]).every(Boolean));
  const scope="00000000-0000-0000-0000-000000000001",program="00000000-0000-0000-0000-000000000003";
  const args=["w",scope,"a".repeat(64),program,"google","c".repeat(64)];
  await assert.rejects(()=>db.query("select wallet_issue_1076($1,$2,$3,$4,$5,$6)",args),{code:"23514"});
  assert.equal((await db.query("select count(*)::int n from wallet_cards_1076 where provider='google'")).rows[0].n,0);
  const apple=await db.query("select wallet_issue_1076($1,$2,$3,$4,$5,$6) id",[...args.slice(0,4),"apple","d".repeat(64)]); assert.ok(apple.rows[0].id);
  const issue="select google_wallet_issue_1077($1,$2,$3,$4,$5,$6,$7,$8) id";
  const card=(await db.query(issue,[...args.slice(0,4),args[5],"v1","A".repeat(80),"B".repeat(80)])).rows[0].id; assert.ok(card);
  assert.equal((await db.query(issue,[...args.slice(0,4),args[5],"v1","A".repeat(80),"B".repeat(80)])).rows[0].id,card);
  await assert.rejects(()=>db.query("delete from google_wallet_material_1077 where card_id=$1",[card]),{code:"23514"});
  assert.equal((await db.query("select count(*)::int n from google_wallet_material_1077 where card_id=$1",[card])).rows[0].n,1);
  await assert.rejects(()=>db.query("select wallet_replace_1076($1,$2,$3,$4,$5,$6,$7)",[...args,"e".repeat(64)]),{code:"23514"});
  assert.equal((await db.query("select revoked_at from wallet_cards_1076 where id=$1",[card])).rows[0].revoked_at,null);
  const replaced=await db.query("select google_wallet_replace_1077($1,$2,$3,$4,$5,$6,$7,$8,$9) id",[...args.slice(0,4),args[5],"e".repeat(64),"v1","C".repeat(80),"D".repeat(80)]); assert.ok(replaced.rows[0].id);
  const rollback=await read("supabase/rollback/20261225230000_google_wallet_material_guard_1077.sql"); await assert.rejects(()=>db.exec(rollback),/Rollback refusé/); await db.exec("rollback");
  for(const role of ["anon","authenticated","service_role"]) {await db.exec(`set role ${role}`); await assert.rejects(()=>db.query("select google_wallet_require_material_1077()"),{code:"42501"}); await db.exec("reset role");}
 } finally {await db.close();}
});

test("la migration refuse les associations Google préexistantes sans matériel",async()=>{
 const db=new PGlite(); try {
  for(const p of ["apps/web-app/src/lib/wallet-issue-1076-fixture.sql","apps/web-app/src/lib/wallet-resolve-1076-fixture.sql","supabase/migrations/20261225100000_wallet_cards_1076.sql","supabase/migrations/20261225110000_wallet_projection_1076.sql","supabase/migrations/20261225160000_wallet_issue_1076.sql","supabase/migrations/20261225170000_wallet_resolve_1076.sql","supabase/migrations/20261225180000_wallet_revoke_1076.sql","supabase/migrations/20261225210000_google_wallet_material_1077.sql"]) await db.exec(await read(p));
  await db.query("select wallet_issue_1076($1,$2,$3,$4,$5,$6)",["w","00000000-0000-0000-0000-000000000001","a".repeat(64),"00000000-0000-0000-0000-000000000003","google","c".repeat(64)]);
  assert.equal((await db.query(await read("scripts/precheck-google-wallet-material-guard-1077.sql"))).rows[0].no_incomplete_google_cards,false);
  const migration=await read("supabase/migrations/20261225230000_google_wallet_material_guard_1077.sql");
  await assert.rejects(()=>db.exec(migration),/lack material/); await db.exec("rollback");
 } finally {await db.close();}
});
