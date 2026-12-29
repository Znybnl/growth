import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("les codes expirent, sont consommés une fois et restent isolés par scope", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table customer_scopes(id uuid primary key, workspace_id text not null, status text not null, unique(workspace_id,id));
      insert into customer_scopes values ('00000000-0000-0000-0000-000000000001','a','active'),('00000000-0000-0000-0000-000000000002','b','active');`);
    await db.exec(await readFile(new URL("../../../../supabase/migrations/20261221130000_loyalty_identity_1049.sql", import.meta.url), "utf8"));
    const challenge = "00000000-0000-0000-0000-000000000003";
    await db.query(`insert into loyalty_challenges(id,workspace_id,scope_id,email,code_digest,expires_at) values ($1,'a','00000000-0000-0000-0000-000000000001','a@example.test',$2,now()+interval '5 minutes')`, [challenge, "a".repeat(64)]);
    const consume = async (digest, token) => (await db.query("select consume_loyalty_challenge($1,$2,$3,$4) ok", [challenge, "00000000-0000-0000-0000-000000000001", digest, token])).rows[0].ok;
    assert.equal(await consume("b".repeat(64), "c".repeat(64)), false);
    assert.equal(await consume("a".repeat(64), "c".repeat(64)), true);
    assert.equal(await consume("a".repeat(64), "d".repeat(64)), false);
    await db.query(`insert into loyalty_challenges(id,workspace_id,scope_id,email,code_digest,expires_at) values ('00000000-0000-0000-0000-000000000004','a','00000000-0000-0000-0000-000000000001','b@example.test',$1,now()-interval '1 second')`, ["a".repeat(64)]);
    assert.equal((await db.query("select consume_loyalty_challenge($1,$2,$3,$4) ok", ["00000000-0000-0000-0000-000000000004", "00000000-0000-0000-0000-000000000001", "a".repeat(64), "f".repeat(64)])).rows[0].ok, false);
    await assert.rejects(() => db.query("insert into loyalty_sessions(token_digest,workspace_id,scope_id,identity_id,expires_at) select $1,'b','00000000-0000-0000-0000-000000000002',id,now()+interval '1 day' from loyalty_identities", ["e".repeat(64)]), { code: "23503" });
    await db.exec("set role authenticated");
    await assert.rejects(() => db.query("select * from loyalty_sessions"), { code: "42501" });
  } finally { await db.close(); }
});

test("la correction des grants retire les privilèges implicites sans toucher aux données", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      alter default privileges in schema public grant all on tables to service_role;
      create table customer_scopes(id uuid primary key, workspace_id text not null, status text not null, unique(workspace_id,id));
      insert into customer_scopes values ('00000000-0000-0000-0000-000000000001','a','active');`);
    await db.exec(await readFile(new URL("../../../../supabase/migrations/20261221130000_loyalty_identity_1049.sql", import.meta.url), "utf8"));
    const check = await readFile(new URL("../../../../supabase/checks/20261221130000_loyalty_identity_grants_supplement.sql", import.meta.url), "utf8");
    await assert.rejects(() => db.exec(check), /Unexpected table ACL/);
    await db.exec("insert into loyalty_identities(workspace_id,scope_id,email) values ('a','00000000-0000-0000-0000-000000000001','fixture@example.test')");
    const correction = await readFile(new URL("../../../../supabase/migrations/20261222112000_loyalty_identity_grants_1056.sql", import.meta.url), "utf8");
    await db.exec(correction);
    await db.exec(check);
    assert.equal((await db.query("select count(*)::int as n from loyalty_identities")).rows[0].n, 1);
    await db.exec(correction);
    await db.exec(check);
    await db.exec("grant truncate on loyalty_sessions to authenticated");
    await assert.rejects(() => db.exec(check), /Unexpected table ACL/);
  } finally { await db.close(); }
});
