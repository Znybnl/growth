import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
if(process.env.PGHOST!=='127.0.0.1'||process.env.PGDATABASE!=='okado_wallet_sync_ci'||process.env.OKADO_LOYALTY_CI!=='true') throw new Error('Disposable Wallet CI database required');
const {Client}=createRequire(import.meta.url)('pg');
const [a,b]=[new Client(),new Client()];
try {
 await Promise.all([a.connect(),b.connect()]);
 assert.equal((await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n,0);
 for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql']) await a.query(await readFile(p,'utf8'));
 await a.query('create table loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid)');
 await a.query(await readFile('supabase/migrations/20261225190000_wallet_sync_1076.sql','utf8'));
 await a.query("insert into wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','apple',repeat('a',64))");
 await a.query('begin'); const first=(await a.query('select wallet_sync_claim_1076(30) job')).rows[0].job; assert.ok(first);
 assert.equal((await b.query('select wallet_sync_claim_1076(30) job')).rows[0].job,null);
 await a.query('commit'); assert.equal((await b.query('select wallet_sync_claim_1076(30) job')).rows[0].job,null);
 await a.query("update wallet_sync_jobs_1076 set lease_until=clock_timestamp()-interval '1 second'");
 const next=(await b.query('select wallet_sync_claim_1076(30) job')).rows[0].job; assert.notEqual(first.leaseId,next.leaseId);
 assert.equal((await a.query('select wallet_sync_finish_1076($1,$2,$3,true,1) ok',[first.cardId,first.leaseId,first.version])).rows[0].ok,false);
 assert.equal((await b.query('select wallet_sync_finish_1076($1,$2,$3,true,1) ok',[next.cardId,next.leaseId,next.version])).rows[0].ok,true);
 console.log('Wallet synchronization: independent claims and expired-lease fencing verified.');
 for(const p of ['supabase/migrations/20261225160000_wallet_issue_1076.sql','supabase/migrations/20261225170000_wallet_resolve_1076.sql','supabase/migrations/20261225180000_wallet_revoke_1076.sql','supabase/migrations/20261225210000_google_wallet_material_1077.sql']) await a.query(await readFile(p,'utf8'));
 await a.query("create table merchants(workspace_id text,id text,location_status text,company_name text,logo_url text); create table customer_scope_locations(workspace_id text,scope_id uuid,location_id text,valid_from timestamptz,valid_until timestamptz)");
 await a.query(await readFile('supabase/migrations/20261226040000_google_wallet_sync_1077.sql','utf8'));
 const scope='00000000-0000-0000-0000-000000000001',program='00000000-0000-0000-0000-000000000003';
 const card=(await a.query('select google_wallet_issue_1077($1,$2,$3,$4,$5,$6,$7,$8) id',['w',scope,'a'.repeat(64),program,'b'.repeat(64),'v1','b'.repeat(80),'c'.repeat(80)])).rows[0].id;
 const claim=(await a.query('select wallet_sync_claim_1076(30) job')).rows[0].job; assert.equal(claim.cardId,card);
 for(const role of ['anon','authenticated']) {await a.query(`set role ${role}`);await assert.rejects(()=>a.query('select google_wallet_sync_state_1077($1,$2)',[card,claim.version]),{code:'42501'});await a.query('reset role');}
 await a.query('begin'); const state=(await a.query('select google_wallet_sync_state_1077($1,$2) v',[card,claim.version])).rows[0].v;assert.equal(state.revoked,false);
 const pid=(await b.query('select pg_backend_pid() pid')).rows[0].pid;
 const pending=b.query('update wallet_cards_1076 set revoked_at=now() where id=$1',[card]);
 let blocked=false;for(let i=0;i<100;i++){if((await a.query('select wait_event_type from pg_stat_activity where pid=$1',[pid])).rows[0]?.wait_event_type==='Lock'){blocked=true;break;}await new Promise(r=>setTimeout(r,50));} assert.equal(blocked,true);
 await a.query('commit');await pending;
 assert.equal((await a.query('select google_wallet_sync_state_1077($1,$2) v',[card,claim.version])).rows[0].v,null);
 assert.equal((await a.query('select wallet_sync_finish_1076($1,$2,$3,true,1) ok',[claim.cardId,claim.leaseId,claim.version])).rows[0].ok,true);
 const revoke=(await a.query('select wallet_sync_claim_1076(30) job')).rows[0].job; const revoked=(await a.query('select google_wallet_sync_state_1077($1,$2) v',[card,revoke.version])).rows[0].v;
 assert.equal(revoked.revoked,true); assert.equal(revoked.encryptedSecret,undefined);
 console.log('Google Wallet synchronization: revocation fencing and SQL privileges verified.');

} finally {await Promise.allSettled([a.end(),b.end()]);}
