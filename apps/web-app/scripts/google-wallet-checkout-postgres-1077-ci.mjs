import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {prepareGoogleWalletMaterial,recoverGoogleWalletMaterial} from "../src/lib/google-wallet-keyring.ts";
import {syntheticGoogleCode} from "../src/lib/google-wallet-rotating.ts";
import {beginGoogleCheckoutPostgres,newGoogleCheckoutContext,recordGoogleCheckoutAttempt} from "../src/lib/google-wallet-postgres.ts";
if(process.env.PGHOST!=="127.0.0.1"||process.env.PGDATABASE!=="okado_google_checkout_ci"||process.env.OKADO_LOYALTY_CI!=="true")throw Error("Disposable test database required");
const {Client,Pool}=createRequire(import.meta.url)("pg"); const [a,b,o]=[new Client(),new Client(),new Client()];
const pool=new Pool({max:4,user:"okado_google_test_login",password:"synthetic-only",application_name:"okado_google_checkout_ci"});
try {
 await Promise.all([a.connect(),b.connect(),o.connect()]);
 assert.equal((await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n,0);
 for(const p of ["apps/web-app/src/lib/wallet-issue-1076-fixture.sql","apps/web-app/src/lib/wallet-resolve-1076-fixture.sql","supabase/migrations/20261225100000_wallet_cards_1076.sql","supabase/migrations/20261225110000_wallet_projection_1076.sql","supabase/migrations/20261225160000_wallet_issue_1076.sql","supabase/migrations/20261225170000_wallet_resolve_1076.sql","supabase/migrations/20261225180000_wallet_revoke_1076.sql"]) await a.query(await readFile(p,"utf8"));
 await a.query("create table loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid); create table merchants(workspace_id text,id text,location_status text,company_name text,logo_url text); create table customer_scope_locations(workspace_id text,scope_id uuid,location_id text,valid_from timestamptz,valid_until timestamptz)");
 for(const p of ["supabase/migrations/20261225190000_wallet_sync_1076.sql","apps/web-app/src/lib/wallet-checkout-1076-fixture.sql","supabase/migrations/20261225200000_wallet_checkout_context_1076.sql","supabase/migrations/20261225220000_wallet_checkout_scan_1076.sql","supabase/migrations/20261226010000_apple_wallet_reference_1076.sql","supabase/migrations/20261226100000_apple_wallet_updates_1076.sql","supabase/migrations/20261226110000_apple_wallet_push_1076.sql","supabase/migrations/20261226120000_wallet_schedule_1076.sql"]) await a.query(await readFile(p,"utf8"));
 await a.query(await readFile("apps/web-app/src/lib/google-wallet-validator-privileges-fixture.sql","utf8"));
 // Rehearse the SQL Editor order: P1-15 is already installed; only the
 // additive Google migrations run now, with their actual boolean checks.
 for(const [name,file] of [["material","20261225210000_google_wallet_material_1077.sql"],["material-guard","20261225230000_google_wallet_material_guard_1077.sql"],["checkout","20261226000000_google_wallet_checkout_1077.sql"],["checkout-route","20261226020000_google_wallet_checkout_route_1077.sql"],["customer","20261226030000_google_wallet_customer_1077.sql"],["sync","20261226040000_google_wallet_sync_1077.sql"]]) {
  if(name==="checkout") {
   const before=(await a.query(await readFile("scripts/precheck-google-wallet-checkout-1077.sql","utf8"))).rows[0];assert.equal(before.no_public_privileged_functions,false);
   const blockedMigration=await readFile("supabase/migrations/20261226000000_google_wallet_checkout_1077.sql","utf8");
   await assert.rejects(()=>a.query(blockedMigration),/Validator inherits privileged function access/);await a.query("rollback");
   assert.equal((await a.query("select to_regrole('okado_google_validator_1077') is null v")).rows[0].v,true);
   const permissionPre=(await a.query(await readFile("scripts/precheck-google-wallet-validator-privileges-1077.sql","utf8"))).rows[0];assert.ok(Object.values(permissionPre).every(Boolean),JSON.stringify(permissionPre));
   await a.query(await readFile("scripts/prepare-google-wallet-validator-privileges-1077.sql","utf8"));
   const permissionPost=(await a.query(await readFile("scripts/check-google-wallet-validator-privileges-1077.sql","utf8"))).rows[0];assert.ok(Object.values(permissionPost).every(Boolean),JSON.stringify(permissionPost));
   for(const role of ["anon","authenticated","service_role"]) {await a.query(`set role ${role}`);await a.query("insert into public.leads values(1);insert into public.draw_sessions values(1)");await a.query("reset role");}
   const audit=(await a.query("select name,count(*)::int n from public.validator_privilege_test_audit where name<>'event' group by name order by name")).rows;
   assert.deepEqual(audit,[{name:"normalize",n:3},{name:"require",n:3},{name:"snapshot",n:3},{name:"sync",n:3}]);
   const events=(await a.query("select count(*)::int n from public.validator_privilege_test_audit where name='event'")).rows[0].n;
   await a.query("create table public.validator_ddl_probe(id int)");assert.ok((await a.query("select count(*)::int n from public.validator_privilege_test_audit where name='event'")).rows[0].n>events);
  }
  const pre=(await a.query(await readFile(`scripts/precheck-google-wallet-${name}-1077.sql`,"utf8"))).rows[0];assert.ok(Object.values(pre).every(Boolean),`${name} pre ${JSON.stringify(pre)}`);
  await a.query(await readFile(`supabase/migrations/${file}`,"utf8"));
  const post=(await a.query(await readFile(`scripts/check-google-wallet-${name}-1077.sql`,"utf8"))).rows[0];assert.ok(Object.values(post).every(Boolean),`${name} post ${JSON.stringify(post)}`);
 }
 await a.query("create role okado_google_test_login login noinherit nosuperuser nocreatedb nocreaterole noreplication password 'synthetic-only'");
 await a.query("grant okado_google_validator_1077 to okado_google_test_login");
 const scope="00000000-0000-0000-0000-000000000001",program="00000000-0000-0000-0000-000000000003",auth="00000000-0000-0000-0000-000000000099";
 const scopeData={workspace:"w",scope,program},keys={activeVersion:"v1",getKey:()=>Buffer.alloc(32,7)},policy={periodSeconds:120,maxAgeSeconds:120,futureSkewSeconds:3};
 const e=prepareGoogleWalletMaterial(scopeData,keys), material=recoverGoogleWalletMaterial(scopeData,e,keys);
 const card=(await a.query("select google_wallet_issue_1077($1,$2,$3,$4,$5,$6,$7,$8) id",["w",scope,"a".repeat(64),program,e.referenceDigest,e.version,e.encryptedReference,e.encryptedSecret])).rows[0].id; assert.ok(card);
 for(const role of ["anon","authenticated","service_role"]) {await a.query(`set role ${role}`); await assert.rejects(()=>a.query("select google_checkout_lock_1077($1,$2,$3,$4,$5)",[auth,"w","site",scope,e.referenceDigest]),{code:"42501"}); await a.query("reset role");}
 for(const role of ["anon","authenticated","service_role"]) {
  assert.equal((await a.query("select has_function_privilege($1,'public.google_checkout_claim_1077(uuid,text,text,uuid,uuid,uuid,text,text,text,bigint,bigint,bigint,text)','execute') allowed",[role])).rows[0].allowed,false);
  assert.equal((await a.query("select pg_has_role($1,'okado_google_validator_1077','member') member",[role])).rows[0].member,false);
 }
 await assert.rejects(()=>a.query("update google_wallet_material_1077 set key_version='v2' where card_id=$1",[card]),{code:"23514"});
 await a.query("set role service_role");
 await assert.rejects(()=>a.query("select google_checkout_claim_1077($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)",[auth,"w","site",scope,program,card,e.referenceDigest,e.version,e.encryptedSecret,1,1,2,"f".repeat(64)]),{code:"42501"});
 await a.query("reset role");
 await a.query("set role okado_google_validator_1077");
 await a.query("create temp table validator_trigger_probe(id integer)");
 for(const name of ["normalize_lead_consent_evidence","require_lead_capture_consent","snapshot_draw_session_configuration","sync_lead_configuration_from_draw_session"]) await assert.rejects(()=>a.query(`create trigger probe_${name} before insert on validator_trigger_probe for each row execute function public.${name}()`),{code:"42501"});
 await a.query("drop table validator_trigger_probe");
 await assert.rejects(()=>a.query("select wallet_checkout_begin_verified_1076($1,$2,$3,$4,$5,$6,$7,$8,$9)",[auth,"w","site",scope,program,"google",e.referenceDigest,"a".repeat(64),300]),{code:"42501"});
 await assert.rejects(()=>a.query("select * from google_wallet_material_1077"),{code:"42501"}); await a.query("reset role");
 const bare=await pool.connect();
 try {await assert.rejects(()=>bare.query("select google_checkout_lock_1077($1,$2,$3,$4,$5)",[auth,"w","site",scope,e.referenceDigest]),{code:"42501"});} finally {bare.release();}
 const now=Math.floor(Date.now()/1000),code=await syntheticGoogleCode(material.reference,material.secretHex,now,policy),token=newGoogleCheckoutContext();
 const input={code,contextToken:token,auth,workspace:"w",site:"site",scope,policy};
 const wrong=code.slice(0,-1)+(code.endsWith("0")?"1":"0");
 assert.equal(await recordGoogleCheckoutAttempt(pool,auth),"allowed");
 assert.equal(await beginGoogleCheckoutPostgres(pool,keys,{...input,code:wrong}),false);
 assert.equal((await a.query("select attempts from loyalty_checkout_limits_1062 where auth_user_id=$1",[auth])).rows[0].attempts,1);
 await a.query("update loyalty_checkout_limits_1062 set attempts=60 where auth_user_id=$1",[auth]);
 assert.equal(await recordGoogleCheckoutAttempt(pool,auth),"limited");
 await a.query("update loyalty_checkout_limits_1062 set attempts=1 where auth_user_id=$1",[auth]);
 assert.equal((await a.query("select count(*)::int n from wallet_checkout_contexts_1076")).rows[0].n,0);
 const countBefore=(await a.query("select count(*)::int n from google_wallet_presentation_claims_1077")).rows[0].n;
 assert.equal(await beginGoogleCheckoutPostgres(pool,{activeVersion:"v1",getKey:()=>undefined},input),false);
 assert.equal((await a.query("select count(*)::int n from google_wallet_presentation_claims_1077")).rows[0].n,countBefore);
 const simultaneous=await Promise.all([beginGoogleCheckoutPostgres(pool,keys,input),beginGoogleCheckoutPostgres(pool,keys,input)]); assert.deepEqual(simultaneous,[true,true]);
 assert.equal((await a.query("select count(*)::int n from wallet_checkout_contexts_1076")).rows[0].n,1);
 assert.equal(await beginGoogleCheckoutPostgres(pool,keys,input),true);
 // Commit succeeds, but the client loses its response; retry the same token.
 const lostInput={...input,contextToken:newGoogleCheckoutContext()}; let lost=true;
 const lostPool={connect:async()=>{const c=await pool.connect(); return {query:async (...args)=>{const result=await c.query(...args); if(args[0]==="commit" && lost){lost=false;throw Error("synthetic lost response");} return result;},release:destroy=>c.release(destroy)};}};
 assert.equal(await beginGoogleCheckoutPostgres(lostPool,keys,lostInput),false);
 assert.equal(await beginGoogleCheckoutPostgres(pool,keys,lostInput),true);
 assert.equal((await a.query("select count(*)::int n from wallet_checkout_contexts_1076")).rows[0].n,2);
 const oldCode=await syntheticGoogleCode(material.reference,material.secretHex,now-240,policy); assert.equal(await beginGoogleCheckoutPostgres(pool,keys,{...input,contextToken:newGoogleCheckoutContext(),code:oldCode}),false);
 // A different authenticated operator cannot claim the same active step.
 const auth2="00000000-0000-0000-0000-000000000098";
 await a.query("insert into auth.users values($1,$2)",[auth2,{merchant_user_id:"other"}]);
 await a.query("insert into checkout_access values($1,$2,$3,$4,true)",["other","w","site",scope]);
 assert.equal(await beginGoogleCheckoutPostgres(pool,keys,{...input,auth:auth2,contextToken:newGoogleCheckoutContext()}),false);
 // A permission change holds the common scope lock until committed.
 await a.query("begin"); await a.query("select 1 from customer_scopes where workspace_id=$1 and id=$2 for update",["w",scope]);
 await a.query("update checkout_access set allowed=false where actor='user'");
 const denied=beginGoogleCheckoutPostgres(pool,keys,{...input,contextToken:newGoogleCheckoutContext()});
 let permissionWait=false; for(let i=0;i<100;i++){if((await o.query("select 1 from pg_stat_activity where application_name='okado_google_checkout_ci' and wait_event_type='Lock'")).rowCount){permissionWait=true;break;}await new Promise(r=>setTimeout(r,50));}
 assert.equal(permissionWait,true); await a.query("commit"); assert.equal(await denied,false);
 await a.query("update checkout_access set allowed=true where actor='user'");
 // A revocation locks the card while the validator tries to resolve it.
 await a.query("begin"); await a.query("update wallet_cards_1076 set revoked_at=clock_timestamp() where id=$1",[card]);
 const blocked=beginGoogleCheckoutPostgres(pool,keys,{...input,contextToken:newGoogleCheckoutContext()});
 let waiting=false; for(let i=0;i<100;i++){const rows=(await o.query("select 1 from pg_stat_activity where application_name='okado_google_checkout_ci' and wait_event_type='Lock'" )).rowCount;if(rows){waiting=true;break;}await new Promise(r=>setTimeout(r,50));}
 assert.equal(waiting,true); await a.query("commit"); assert.equal(await blocked,false);
 assert.equal(await beginGoogleCheckoutPostgres(pool,keys,input),false);

 // Recheck all effective grants after the P1-15 and P1-16 migrations.
 const checks=await a.query(await readFile("scripts/check-google-wallet-checkout-1077.sql","utf8"));
 assert.ok(Object.values(checks.rows[0]).every(Boolean),JSON.stringify(checks.rows[0]));
 await a.query("set role okado_google_validator_1077");
 await assert.rejects(()=>a.query("select wallet_sync_claim_provider_1076(30,'google')"),{code:"42501"});
 await assert.rejects(()=>a.query("select apple_wallet_push_targets_1076(null,1)"),{code:"42501"});await a.query("reset role");
 console.log("Google validator: transaction, permissions, retry and revocation verified");
} finally {await pool.end();await Promise.allSettled([a.end(),b.end(),o.end()]);}
