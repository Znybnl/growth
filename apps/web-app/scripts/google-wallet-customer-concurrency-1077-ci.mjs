import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
if(process.env.PGHOST!=='127.0.0.1'||process.env.PGDATABASE!=='okado_google_customer_ci'||process.env.OKADO_LOYALTY_CI!=='true') throw new Error('Disposable Wallet CI database required');
const {Client}=createRequire(import.meta.url)('pg'),[a,b,o]=[new Client(),new Client(),new Client()];
try {
 await Promise.all([a.connect(),b.connect(),o.connect()]);
 assert.equal((await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n,0);
 for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql','supabase/migrations/20261225160000_wallet_issue_1076.sql','supabase/migrations/20261225170000_wallet_resolve_1076.sql','supabase/migrations/20261225180000_wallet_revoke_1076.sql','supabase/migrations/20261225210000_google_wallet_material_1077.sql','supabase/migrations/20261226010000_apple_wallet_reference_1076.sql','supabase/migrations/20261226030000_google_wallet_customer_1077.sql']) await a.query(await readFile(p,'utf8'));
 const scope='00000000-0000-0000-0000-000000000001',program='00000000-0000-0000-0000-000000000003';
 const sql='select google_wallet_customer_material_1077($1,$2,$3,$4,$5,$6,$7,$8) value';
 const args=d=>['w',scope,'a'.repeat(64),program,d.repeat(64),'v1',d.repeat(80),d.repeat(80)];
 const pid=(await b.query('select pg_backend_pid() pid')).rows[0].pid;
 async function waitLock(){for(let i=0;i<100;i++){if((await o.query('select wait_event_type from pg_stat_activity where pid=$1',[pid])).rows[0]?.wait_event_type==='Lock') return;await new Promise(resolve=>setTimeout(resolve,50));}throw new Error('Expected concurrent lock not observed');}
 await a.query('begin'); const first=(await a.query(sql,args('c'))).rows[0].value;assert.ok(first);
 const pending=b.query(sql,args('d'));await waitLock();await a.query('commit');const second=(await pending).rows[0].value;
 assert.equal(second.cardId,first.cardId);assert.equal(second.referenceDigest,first.referenceDigest);assert.equal(second.encryptedSecret,first.encryptedSecret);
 assert.equal((await a.query("select count(*)::int n from wallet_cards_1076 where provider='google' and revoked_at is null")).rows[0].n,1);
 assert.equal((await a.query('select count(*)::int n from google_wallet_material_1077')).rows[0].n,1);
 for(const role of ['anon','authenticated']) {await a.query(`set role ${role}`);await assert.rejects(()=>a.query(sql,args('e')),{code:'42501'});await a.query('reset role');}
 console.log('Google customer Wallet issuance: concurrent requests reuse one encrypted association.');
} finally {await Promise.allSettled([a.end(),b.end(),o.end()]);}
