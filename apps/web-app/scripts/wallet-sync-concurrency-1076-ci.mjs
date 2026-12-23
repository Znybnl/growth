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
} finally {await Promise.allSettled([a.end(),b.end()]);}
