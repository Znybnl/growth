import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {prepareGoogleWalletMaterial,recoverGoogleWalletMaterial} from "./google-wallet-keyring.ts";
import {syntheticGoogleCode} from "./google-wallet-rotating.ts";
import {beginGoogleCheckoutPostgres,newGoogleCheckoutContext,recordGoogleCheckoutAttempt} from "./google-wallet-postgres.ts";
const root=new URL("../../../../",import.meta.url), read=p=>readFile(new URL(p,root),"utf8");
const scope="00000000-0000-0000-0000-000000000001",program="00000000-0000-0000-0000-000000000003",auth="00000000-0000-0000-0000-000000000099";
const keys={activeVersion:"v1",getKey:()=>Buffer.alloc(32,7)}, policy={periodSeconds:30,maxAgeSeconds:30,futureSkewSeconds:3};
test("transaction SQL Google : validation, réservation, reprise, mutation et révocation",async()=>{
 const db=new PGlite(); try {
  for(const p of ["apps/web-app/src/lib/wallet-issue-1076-fixture.sql","apps/web-app/src/lib/wallet-resolve-1076-fixture.sql","supabase/migrations/20261225100000_wallet_cards_1076.sql","supabase/migrations/20261225110000_wallet_projection_1076.sql","supabase/migrations/20261225160000_wallet_issue_1076.sql","supabase/migrations/20261225170000_wallet_resolve_1076.sql","supabase/migrations/20261225180000_wallet_revoke_1076.sql","apps/web-app/src/lib/wallet-checkout-1076-fixture.sql","supabase/migrations/20261225200000_wallet_checkout_context_1076.sql","supabase/migrations/20261225210000_google_wallet_material_1077.sql","supabase/migrations/20261225230000_google_wallet_material_guard_1077.sql"]) await db.exec(await read(p));
  assert.ok(Object.values((await db.query(await read("scripts/precheck-google-wallet-checkout-1077.sql"))).rows[0]).every(Boolean));
  await db.exec(await read("supabase/migrations/20261226000000_google_wallet_checkout_1077.sql"));
  assert.ok(Object.values((await db.query(await read("scripts/check-google-wallet-checkout-1077.sql"))).rows[0]).every(Boolean));
  assert.ok(Object.values((await db.query(await read("scripts/precheck-google-wallet-checkout-route-1077.sql"))).rows[0]).every(Boolean));
  await db.exec(await read("supabase/migrations/20261226020000_google_wallet_checkout_route_1077.sql"));
  assert.ok(Object.values((await db.query(await read("scripts/check-google-wallet-checkout-route-1077.sql"))).rows[0]).every(Boolean));
  assert.ok(Object.values((await db.query(await read("scripts/check-google-wallet-checkout-1077.sql"))).rows[0]).every(Boolean));
  const scopeData={workspace:"w",scope,program}; const e=prepareGoogleWalletMaterial(scopeData,keys), material=recoverGoogleWalletMaterial(scopeData,e,keys);
  const issued=await db.query("select google_wallet_issue_1077($1,$2,$3,$4,$5,$6,$7,$8) id",["w",scope,"a".repeat(64),program,e.referenceDigest,e.version,e.encryptedReference,e.encryptedSecret]); assert.ok(issued.rows[0].id);
  for(const role of ["anon","authenticated","service_role"]) {await db.exec(`set role ${role}`); await assert.rejects(()=>db.query("select google_checkout_lock_1077($1,$2,$3,$4,$5)",[auth,"w","site",scope,e.referenceDigest]),{code:"42501"}); await db.exec("reset role");}
  await db.exec("set role okado_google_validator_1077");
  await assert.rejects(()=>db.query("select wallet_checkout_begin_verified_1076($1,$2,$3,$4,$5,$6,$7,$8,$9)",[auth,"w","site",scope,program,"google",e.referenceDigest,"a".repeat(64),300]),{code:"42501"});
  await assert.rejects(()=>db.query("select * from google_wallet_material_1077"),{code:"42501"}); await db.exec("reset role");
  await assert.rejects(()=>db.query("update google_wallet_material_1077 set key_version='v2' where card_id=$1",[issued.rows[0].id]),{code:"23514"});
  const now=Math.floor(Date.now()/1000),code=await syntheticGoogleCode(material.reference,material.secretHex,now,policy), token=newGoogleCheckoutContext();
  const input={code,contextToken:token,auth,workspace:"w",site:"site",scope,policy};
  const calls=[]; const pool={connect:async()=>{await db.exec("set role okado_google_validator_1077");return {query:(...args)=>{calls.push(args);return db.query(...args);},release:()=>{}};}};
  assert.equal(await recordGoogleCheckoutAttempt(pool,auth),"allowed"); await db.exec("reset role");
  assert.equal(await beginGoogleCheckoutPostgres(pool,keys,{...input,code:code.slice(0,-1)+(code.endsWith("0")?"1":"0")}),false); await db.exec("reset role");
  assert.equal((await db.query("select count(*)::int n from wallet_checkout_contexts_1076")).rows[0].n,0);
  assert.equal((await db.query("select count(*)::int n from google_wallet_presentation_claims_1077")).rows[0].n,0);
  assert.equal((await db.query("select attempts from loyalty_checkout_limits_1062 where auth_user_id=$1",[auth])).rows[0].attempts,1);
  await db.query("update loyalty_checkout_limits_1062 set attempts=60 where auth_user_id=$1",[auth]);
  assert.equal(await recordGoogleCheckoutAttempt(pool,auth),"limited"); await db.exec("reset role");
  await db.query("update loyalty_checkout_limits_1062 set attempts=1 where auth_user_id=$1",[auth]);
  const expired=await syntheticGoogleCode(material.reference,material.secretHex,now-90,policy);
  assert.equal(await beginGoogleCheckoutPostgres(pool,keys,{...input,code:expired}),false); await db.exec("reset role");
  assert.equal(await beginGoogleCheckoutPostgres(pool,keys,{...input,workspace:"other"}),false); await db.exec("reset role");
  assert.equal(await beginGoogleCheckoutPostgres(pool,keys,input),true); await db.exec("reset role");
  assert.equal((await db.query("select count(*)::int n from synthetic_actions")).rows[0].n,0);
  assert.equal((await db.query("select count(*)::int n from google_wallet_context_claims_1077")).rows[0].n,1);
  assert.equal(JSON.stringify(calls).includes(material.secretHex),false); assert.equal(JSON.stringify(calls).includes(code),false);
  assert.equal(await beginGoogleCheckoutPostgres(pool,keys,input),true); await db.exec("reset role");
  assert.equal(await beginGoogleCheckoutPostgres(pool,keys,{...input,contextToken:newGoogleCheckoutContext()}),true); await db.exec("reset role");
  const crypto=await import("node:crypto"); const digest=crypto.createHash("sha256").update(`wallet-context\0${token.slice(5)}`).digest("hex");
  assert.equal((await db.query("select wallet_checkout_provider_1077($1,$2,$3,$4) provider",[auth,"w","site",digest])).rows[0].provider,"google");
  const apply="select wallet_checkout_apply_1076($1,$2,$3,$4,$5,$6,$7) value";
  const stamp="00000000-0000-4000-8000-000000000101",reward="00000000-0000-0000-0000-000000000006",redeem="00000000-0000-4000-8000-000000000102";
  assert.ok((await db.query(apply,[auth,"w","site",digest,"scan",null,null])).rows[0].value);
  assert.ok((await db.query(apply,[auth,"w","site",digest,"stamp",stamp,null])).rows[0].value);
  await db.query(apply,[auth,"w","site",digest,"stamp",stamp,null]);
  assert.ok((await db.query(apply,[auth,"w","site",digest,"redeem",redeem,reward])).rows[0].value);
  assert.equal((await db.query("select count(*)::int n from synthetic_actions")).rows[0].n,2);
  await db.query("update wallet_cards_1076 set revoked_at=clock_timestamp() where id=$1",[issued.rows[0].id]);
  assert.equal(await beginGoogleCheckoutPostgres(pool,keys,input),false); await db.exec("reset role");
  assert.equal((await db.query(apply,[auth,"w","site",digest,"scan",null,null])).rows[0].value,null);
 } finally {await db.close();}
});

test("privilèges du validateur préservés après toutes les migrations Wallet P1-15 et P1-16",async()=>{
 const db=new PGlite(); try {
  for(const p of ["apps/web-app/src/lib/wallet-issue-1076-fixture.sql","apps/web-app/src/lib/wallet-resolve-1076-fixture.sql","supabase/migrations/20261225100000_wallet_cards_1076.sql","supabase/migrations/20261225110000_wallet_projection_1076.sql","supabase/migrations/20261225160000_wallet_issue_1076.sql","supabase/migrations/20261225170000_wallet_resolve_1076.sql","supabase/migrations/20261225180000_wallet_revoke_1076.sql"]) await db.exec(await read(p));
  await db.exec("create table loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid); create table merchants(workspace_id text,id text,location_status text,company_name text,logo_url text); create table customer_scope_locations(workspace_id text,scope_id uuid,location_id text,valid_from timestamptz,valid_until timestamptz)");
  for(const p of ["supabase/migrations/20261225190000_wallet_sync_1076.sql","apps/web-app/src/lib/wallet-checkout-1076-fixture.sql","supabase/migrations/20261225200000_wallet_checkout_context_1076.sql","supabase/migrations/20261225210000_google_wallet_material_1077.sql","supabase/migrations/20261225220000_wallet_checkout_scan_1076.sql","supabase/migrations/20261225230000_google_wallet_material_guard_1077.sql","supabase/migrations/20261226000000_google_wallet_checkout_1077.sql","supabase/migrations/20261226010000_apple_wallet_reference_1076.sql","supabase/migrations/20261226020000_google_wallet_checkout_route_1077.sql","supabase/migrations/20261226030000_google_wallet_customer_1077.sql","supabase/migrations/20261226040000_google_wallet_sync_1077.sql","supabase/migrations/20261226100000_apple_wallet_updates_1076.sql","supabase/migrations/20261226110000_apple_wallet_push_1076.sql","supabase/migrations/20261226120000_wallet_schedule_1076.sql"]) await db.exec(await read(p));
  const checks=await db.query(await read("scripts/check-google-wallet-checkout-1077.sql"));assert.ok(Object.values(checks.rows[0]).every(Boolean),JSON.stringify(checks.rows[0]));
  for(const role of ["anon","authenticated","service_role"]) {await db.exec(`set role ${role}`);await assert.rejects(()=>db.query("select google_checkout_claim_1077(null,null,null,null,null,null,null,null,null,null,null,null,null)"),{code:"42501"});await db.exec("reset role");}
  await db.exec("set role okado_google_validator_1077");await assert.rejects(()=>db.query("select wallet_sync_claim_provider_1076(30,'google')"),{code:"42501"});await assert.rejects(()=>db.query("select apple_wallet_push_targets_1076(null,1)"),{code:"42501"});await db.exec("reset role");
 } finally {await db.close();}
});

test("migrations Google seules après déploiement complet P1-15",async()=>{
 const db=new PGlite(); try {
  for(const p of ["apps/web-app/src/lib/wallet-issue-1076-fixture.sql","apps/web-app/src/lib/wallet-resolve-1076-fixture.sql","supabase/migrations/20261225100000_wallet_cards_1076.sql","supabase/migrations/20261225110000_wallet_projection_1076.sql","supabase/migrations/20261225160000_wallet_issue_1076.sql","supabase/migrations/20261225170000_wallet_resolve_1076.sql","supabase/migrations/20261225180000_wallet_revoke_1076.sql"]) await db.exec(await read(p));
  await db.exec("create table loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid); create table merchants(workspace_id text,id text,location_status text,company_name text,logo_url text); create table customer_scope_locations(workspace_id text,scope_id uuid,location_id text,valid_from timestamptz,valid_until timestamptz)");
  for(const p of ["supabase/migrations/20261225190000_wallet_sync_1076.sql","apps/web-app/src/lib/wallet-checkout-1076-fixture.sql","supabase/migrations/20261225200000_wallet_checkout_context_1076.sql","supabase/migrations/20261225220000_wallet_checkout_scan_1076.sql","supabase/migrations/20261226010000_apple_wallet_reference_1076.sql","supabase/migrations/20261226100000_apple_wallet_updates_1076.sql","supabase/migrations/20261226110000_apple_wallet_push_1076.sql","supabase/migrations/20261226120000_wallet_schedule_1076.sql"]) await db.exec(await read(p));
  await db.exec(await read('apps/web-app/src/lib/google-wallet-validator-privileges-fixture.sql'));
  const steps=[['material','20261225210000_google_wallet_material_1077.sql'],['material-guard','20261225230000_google_wallet_material_guard_1077.sql'],['checkout','20261226000000_google_wallet_checkout_1077.sql'],['checkout-route','20261226020000_google_wallet_checkout_route_1077.sql'],['customer','20261226030000_google_wallet_customer_1077.sql'],['sync','20261226040000_google_wallet_sync_1077.sql']];
  for(const [name,file] of steps){if(name==='checkout'){const initial=(await db.query(await read('scripts/precheck-google-wallet-checkout-1077.sql'))).rows[0];assert.equal(initial.no_public_privileged_functions,false);const migration=await read('supabase/migrations/20261226000000_google_wallet_checkout_1077.sql');await assert.rejects(()=>db.exec(migration),/Validator inherits privileged function access/);await db.exec('rollback');assert.equal((await db.query("select to_regrole('okado_google_validator_1077') is null v")).rows[0].v,true);await db.exec(await read('scripts/prepare-google-wallet-validator-privileges-1077.sql'));}const pre=(await db.query(await read(`scripts/precheck-google-wallet-${name}-1077.sql`))).rows[0];assert.ok(Object.values(pre).every(Boolean),`${name} pre ${JSON.stringify(pre)}`);await db.exec(await read(`supabase/migrations/${file}`));const post=(await db.query(await read(`scripts/check-google-wallet-${name}-1077.sql`))).rows[0];assert.ok(Object.values(post).every(Boolean),`${name} post ${JSON.stringify(post)}`);}
  const final=(await db.query(await read('scripts/check-google-wallet-checkout-1077.sql'))).rows[0];assert.ok(Object.values(final).every(Boolean),JSON.stringify(final));
 } finally {await db.close();}
});

test("durcissement ciblé des cinq déclencheurs et garde du validateur",async()=>{
 const db=new PGlite(); try {
  await db.exec("create role anon;create role authenticated;create role service_role");
  await db.exec(await read("apps/web-app/src/lib/google-wallet-validator-privileges-fixture.sql"));
  const prep=await read("scripts/prepare-google-wallet-validator-privileges-1077.sql"),rollback=await read("scripts/rollback-google-wallet-validator-privileges-1077.sql");
  const pre=(await db.query(await read("scripts/precheck-google-wallet-validator-privileges-1077.sql"))).rows[0];assert.ok(Object.values(pre).every(Boolean),JSON.stringify(pre));
  await db.exec("create function public.unexpected_privileged() returns int language sql security definer as $$select 1$$");
  await assert.rejects(()=>db.exec(prep),/Other PUBLIC privileged functions present/);await db.exec("rollback");
  await db.exec("drop function public.unexpected_privileged();revoke execute on function public.normalize_lead_consent_evidence() from anon");
  await assert.rejects(()=>db.exec(prep),/Expected explicit application grant missing/);await db.exec("rollback");
  await db.exec("grant execute on function public.normalize_lead_consent_evidence() to anon");await db.exec(prep);
  const post=(await db.query(await read("scripts/check-google-wallet-validator-privileges-1077.sql"))).rows[0];assert.ok(Object.values(post).every(Boolean),JSON.stringify(post));
  for(const role of ["anon","authenticated","service_role"]) {await db.exec(`set role ${role}`);await db.exec("insert into public.leads values(1);insert into public.draw_sessions values(1)");await db.exec("reset role");}
  const audit=(await db.query("select name,count(*)::int n from public.validator_privilege_test_audit where name<>'event' group by name order by name")).rows;
  assert.deepEqual(audit,[{name:"normalize",n:3},{name:"require",n:3},{name:"snapshot",n:3},{name:"sync",n:3}]);
  const before=(await db.query("select count(*)::int n from public.validator_privilege_test_audit where name='event'")).rows[0].n;
  await db.exec("create table public.validator_event_probe(id int)");
  assert.ok((await db.query("select count(*)::int n from public.validator_privilege_test_audit where name='event'")).rows[0].n>before);
  await db.exec("create role okado_google_validator_1077 nologin;grant usage on schema public to okado_google_validator_1077;set role okado_google_validator_1077;create temp table validator_probe(id integer)");
  for(const name of ["normalize_lead_consent_evidence","require_lead_capture_consent","snapshot_draw_session_configuration","sync_lead_configuration_from_draw_session"]) await assert.rejects(()=>db.exec(`create trigger probe_${name} before insert on validator_probe for each row execute function public.${name}()`),{code:"42501"});
  await db.exec("reset role");await assert.rejects(()=>db.exec(rollback),/validator role exists/);await db.exec("rollback");
  await db.exec("drop table pg_temp.validator_probe;revoke usage on schema public from okado_google_validator_1077;drop role okado_google_validator_1077");await db.exec(rollback);
  assert.equal((await db.query("select exists(select 1 from aclexplode(proacl) a where a.grantee=0 and a.privilege_type='EXECUTE') v from pg_proc where oid='public.normalize_lead_consent_evidence()'::regprocedure")).rows[0].v,true);
 } finally {await db.close();}
});
