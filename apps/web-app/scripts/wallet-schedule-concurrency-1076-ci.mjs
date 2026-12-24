import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
if(process.env.PGHOST!=='127.0.0.1'||process.env.PGDATABASE!=='okado_wallet_schedule_ci'||process.env.OKADO_LOYALTY_CI!=='true')throw Error('Disposable Wallet CI database required');
const {Client}=createRequire(import.meta.url)('pg'),[a,b]=[new Client(),new Client()];
try {
 await Promise.all([a.connect(),b.connect()]);
 assert.equal((await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n,0);
 for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql'])await a.query(await readFile(p,'utf8'));
 await a.query('create table loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid)');
 for(const p of ['supabase/migrations/20261225190000_wallet_sync_1076.sql','supabase/migrations/20261226120000_wallet_schedule_1076.sql'])await a.query(await readFile(p,'utf8'));
 await a.query("insert into wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','apple',repeat('a',64))");
 await a.query('begin');assert.equal((await a.query('select wallet_reconcile_tick_1076(1) value')).rows[0].value,'page');
 assert.equal((await b.query('select wallet_reconcile_tick_1076(1) value')).rows[0].value,'idle');
 await a.query('rollback');assert.equal((await b.query('select wallet_reconcile_tick_1076(1) value')).rows[0].value,'page');
 assert.equal((await b.query('select wallet_reconcile_tick_1076(1) value')).rows[0].value,'complete');
 assert.equal((await b.query('select version::int n from wallet_sync_jobs_1076')).rows[0].n,2);
 await a.query("insert into wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values ('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','google',repeat('b',64))");
 await a.query('begin'); const apple=(await a.query("select wallet_sync_claim_provider_1076(30,'apple') value")).rows[0].value;assert.equal(apple.provider,'apple');
 assert.equal((await b.query("select wallet_sync_claim_provider_1076(30,'apple') value")).rows[0].value,null);
 const google=(await b.query("select wallet_sync_claim_provider_1076(30,'google') value")).rows[0].value;assert.equal(google.provider,'google');await a.query('commit');
 assert.equal((await b.query('select count(*)::int n from loyalty_stamps_1051')).rows[0].n,1);
 console.log('Wallet reconciliation skips concurrent pages and resumes after rollback.');
} finally {await Promise.allSettled([a.end(),b.end()]);}
