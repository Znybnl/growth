import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
if (process.env.PGHOST !== "127.0.0.1" || process.env.PGDATABASE !== "okado_google_wallet_ci" || process.env.OKADO_LOYALTY_CI !== "true") throw new Error("Disposable Google Wallet CI database required");
const { Client } = createRequire(import.meta.url)("pg");
const [a,b,observer] = [new Client(),new Client(),new Client()];
try {
 await Promise.all([a.connect(), b.connect(), observer.connect()]);
 assert.equal((await a.query("select count(*)::int n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'")).rows[0].n,0);
 for (const p of ["apps/web-app/src/lib/wallet-issue-1076-fixture.sql","apps/web-app/src/lib/wallet-resolve-1076-fixture.sql","supabase/migrations/20261225100000_wallet_cards_1076.sql","supabase/migrations/20261225110000_wallet_projection_1076.sql","supabase/migrations/20261225160000_wallet_issue_1076.sql","supabase/migrations/20261225170000_wallet_resolve_1076.sql","supabase/migrations/20261225180000_wallet_revoke_1076.sql"]) await a.query(await readFile(p,"utf8"));
 const scope="00000000-0000-0000-0000-000000000001", program="00000000-0000-0000-0000-000000000003";
 const args=["w",scope,"a".repeat(64),program,"google","e".repeat(64)];
 const issue="select wallet_issue_1076($1,$2,$3,$4,$5,$6) id", replace="select wallet_replace_1076($1,$2,$3,$4,$5,$6,$7) id";
 assert.ok((await a.query(issue,args)).rows[0].id);
 const pid=(await b.query("select pg_backend_pid() pid")).rows[0].pid;
 async function waitLock() { for (let i=0;i<100;i++) {if ((await observer.query("select wait_event_type from pg_stat_activity where pid=$1",[pid])).rows[0]?.wait_event_type === "Lock") return; await new Promise(resolve=>setTimeout(resolve,50));} throw new Error("Expected lock not observed"); }
 const replacement=[...args,"d".repeat(64)];
 await a.query("begin"); const first=(await a.query(replace,replacement)).rows[0].id; assert.ok(first);
 let pending=b.query(replace,replacement); await waitLock(); await a.query("commit"); assert.equal((await pending).rows[0].id,first);
 const read=["w",scope,program,"google","d".repeat(64),"a".repeat(64)];
 await a.query("begin"); await a.query(replace,["w",scope,"a".repeat(64),program,"google","d".repeat(64),null]);
 pending=b.query("select wallet_read_1076($1,$2,$3,$4,$5,$6) value",read); await waitLock(); await a.query("commit"); assert.equal((await pending).rows[0].value,null);
 console.log("Google Wallet concurrent replacement and revocation verified");
} finally { await Promise.allSettled([a.end(),b.end(),observer.end()]); }
