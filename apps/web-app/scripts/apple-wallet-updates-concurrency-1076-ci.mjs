import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
if(process.env.PGHOST!=='127.0.0.1'||process.env.PGDATABASE!=='okado_apple_updates_ci'||process.env.OKADO_LOYALTY_CI!=='true') throw new Error('Disposable Wallet CI database required');
const {Client}=createRequire(import.meta.url)('pg'),[a,b,o]=[new Client(),new Client(),new Client()];
try {
 await Promise.all([a.connect(),b.connect(),o.connect()]);
 assert.equal((await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n,0);
 for(const p of ['apps/web-app/src/lib/wallet-issue-1076-fixture.sql','apps/web-app/src/lib/wallet-resolve-1076-fixture.sql','supabase/migrations/20261225100000_wallet_cards_1076.sql','supabase/migrations/20261225110000_wallet_projection_1076.sql','supabase/migrations/20261225160000_wallet_issue_1076.sql','supabase/migrations/20261225170000_wallet_resolve_1076.sql','supabase/migrations/20261225180000_wallet_revoke_1076.sql']) await a.query(await readFile(p,'utf8'));
 await a.query(`create table loyalty_identity_restrictions_1066(workspace_id text,scope_id uuid,identity_id uuid);
 create table merchants(workspace_id text,id text,location_status text,company_name text,logo_url text);
 create table customer_scope_locations(workspace_id text,scope_id uuid,location_id text,valid_from timestamptz,valid_until timestamptz);
 insert into merchants values('w','site','active','Commerce','https://synthetic.test/logo.webp');
 insert into customer_scope_locations values('w','00000000-0000-0000-0000-000000000001','site',now()-interval '1 day',null);`);
 for(const p of ['supabase/migrations/20261225190000_wallet_sync_1076.sql','supabase/migrations/20261226010000_apple_wallet_reference_1076.sql','supabase/migrations/20261226100000_apple_wallet_updates_1076.sql','supabase/migrations/20261226110000_apple_wallet_push_1076.sql']) await a.query(await readFile(p,'utf8'));
 const card=(await a.query("insert into wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values('w','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','apple',repeat('a',64)) returning id")).rows[0].id;
 await a.query("insert into apple_wallet_references_1076(card_id,key_version,ciphertext) values($1,'v1',repeat('a',95))",[card]);
 await a.query("select apple_wallet_service_ensure_1076($1,'v1')",[card]);
 const pid=(await b.query('select pg_backend_pid() pid')).rows[0].pid;
 async function waitLock(){for(let i=0;i<100;i++){if((await o.query('select wait_event_type from pg_stat_activity where pid=$1',[pid])).rows[0]?.wait_event_type==='Lock')return;await new Promise(r=>setTimeout(r,50));}throw Error('Expected lock not observed');}
 const sql="select apple_wallet_registration_1076($1,repeat('a',64),'v1',repeat('x',60),false) value";
 await a.query('begin'); assert.equal((await a.query(sql,[card])).rows[0].value,2);
 const pending=b.query(sql,[card]);await waitLock();await a.query('commit');assert.equal((await pending).rows[0].value,1);
 assert.equal((await a.query('select count(*)::int n from apple_wallet_registrations_1076')).rows[0].n,1);
 const old=(await a.query('select apple_wallet_push_targets_1076($1,1) value',[card])).rows[0].value[0];
 await b.query("select apple_wallet_registration_1076($1,repeat('a',64),'v1',repeat('y',60),false)",[card]);
 assert.equal((await a.query('select apple_wallet_push_remove_1076($1,$2,$3,$4) value',[card,old.deviceDigest,old.keyVersion,old.ciphertext])).rows[0].value,false);
 assert.equal((await a.query('select count(*)::int n from apple_wallet_registrations_1076')).rows[0].n,1);
 await a.query('begin');await a.query("select loyalty_pilot_public_scope_1066('00000000-0000-0000-0000-000000000001',true)");await a.query('update wallet_cards_1076 set revoked_at=now() where id=$1',[card]);
 const blocked=b.query(sql,[card]);await waitLock();await a.query('commit');assert.equal((await blocked).rows[0].value,0);
 console.log('Apple Wallet registration serializes duplicates and refuses a concurrently revoked card.');
} finally {await Promise.allSettled([a.end(),b.end(),o.end()]);}
