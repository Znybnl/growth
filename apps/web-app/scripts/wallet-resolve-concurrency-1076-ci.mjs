import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
if(process.env.PGHOST!=='127.0.0.1'||process.env.PGDATABASE!=='okado_wallet_resolve_ci'||process.env.OKADO_LOYALTY_CI!=='true') throw new Error('Disposable Wallet CI database required');
const {Client}=createRequire(import.meta.url)('pg');
const [a,b,o]=[new Client(),new Client(),new Client()];
try {
 await Promise.all([a.connect(),b.connect(),o.connect()]);
 assert.equal((await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n,0);
 for(const path of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql','supabase/migrations/20261225170000_wallet_resolve_1076.sql']) await a.query(await readFile(path,'utf8'));
 const scope='00000000-0000-0000-0000-000000000001',program='00000000-0000-0000-0000-000000000003',identity='00000000-0000-0000-0000-000000000002';
 await a.query('insert into wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values ($1,$2,$3,$4,$5,$6)',['w',scope,identity,program,'apple','c'.repeat(64)]);
 const sql='select wallet_resolve_checkout_1076($1,$2,$3,$4,$5,$6,$7) value', args=['00000000-0000-0000-0000-000000000099','w','site',scope,program,'apple','c'.repeat(64)];
 const pid=(await b.query('select pg_backend_pid() pid')).rows[0].pid;
 async function waitLock(){for(let i=0;i<100;i++){if((await o.query('select wait_event_type from pg_stat_activity where pid=$1',[pid])).rows[0]?.wait_event_type==='Lock') return; await new Promise(resolve=>setTimeout(resolve,50));} throw new Error('Expected concurrent lock not observed');}
 // A restriction locks the scope exactly as P1-13 does; a later read must wait.
 await a.query('begin'); await a.query('select 1 from customer_scopes where workspace_id=$1 and id=$2 for update',['w',scope]); await a.query('insert into restrictions values ($1,$2,$3)',['w',scope,identity]);
 let pending=b.query(sql,args); await waitLock(); await a.query('commit'); assert.equal((await pending).rows[0].value,null);
 await a.query('delete from restrictions');
 // A row-level revocation in progress must be observed after the lock is released.
 await a.query('begin'); await a.query('update wallet_cards_1076 set revoked_at=clock_timestamp()');
 pending=b.query(sql,args); await waitLock(); await a.query('commit'); assert.equal((await pending).rows[0].value,null);
 await a.query('update wallet_cards_1076 set revoked_at=null');
 // A successful read holds the card lock until transaction end.
 await a.query('begin'); assert.ok((await a.query(sql,args)).rows[0].value);
 pending=b.query('update wallet_cards_1076 set revoked_at=clock_timestamp()'); await waitLock(); await a.query('commit'); await pending;
 assert.equal((await a.query(sql,args)).rows[0].value,null);
 console.log('Wallet resolution: restriction and card locks observed across independent sessions.');
} finally {await Promise.allSettled([a.end(),b.end(),o.end()]);}
