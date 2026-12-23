import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
if (process.env.PGHOST!=='127.0.0.1' || process.env.PGDATABASE!=='okado_wallet_issue_ci' || process.env.OKADO_LOYALTY_CI!=='true') throw new Error('Disposable Wallet CI database required');
const {Client}=createRequire(import.meta.url)('pg');
const [a,b,observer]=[new Client(),new Client(),new Client()];
try {
 await Promise.all([a.connect(),b.connect(),observer.connect()]);
 assert.equal((await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n,0);
 for (const path of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225160000_wallet_issue_1076.sql']) await a.query(await readFile(path,'utf8'));
 const args=['w','00000000-0000-0000-0000-000000000001','a'.repeat(64),'00000000-0000-0000-0000-000000000003','apple','c'.repeat(64)];
 const sql='select public.wallet_issue_1076($1,$2,$3,$4,$5,$6) id';
 const pid=(await b.query('select pg_backend_pid() pid')).rows[0].pid;
 await a.query('begin'); const first=(await a.query(sql,args)).rows[0].id; assert.ok(first);
 const second=b.query(sql,args); let waiting=false;
 for(let i=0;i<100;i++){if((await observer.query('select wait_event_type from pg_stat_activity where pid=$1',[pid])).rows[0]?.wait_event_type==='Lock'){waiting=true;break;} await new Promise(resolve=>setTimeout(resolve,50));}
 assert.ok(waiting,'concurrent issuance must wait on the scope lock');
 await a.query('commit'); assert.equal((await second).rows[0].id,first);
 assert.equal((await b.query(sql,[...args.slice(0,5),'d'.repeat(64)])).rows[0].id,null);
 assert.equal((await observer.query('select count(*)::int n from public.wallet_cards_1076 where revoked_at is null')).rows[0].n,1);
 console.log('Wallet issuance: concurrent retry waited and returned the same association.');
} finally { await Promise.allSettled([a.end(),b.end(),observer.end()]); }
