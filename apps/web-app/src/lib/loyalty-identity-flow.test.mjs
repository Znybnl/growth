import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createLoyaltyIdentityService } from "./loyalty-identity-service.ts";
import { digestLoyaltySessionToken } from "./loyalty-identity-crypto.ts";

const scope = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
test("parcours synthétique avec boîte Resend simulée, session isolée et plafonds persistants", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table customer_scopes(id uuid primary key, workspace_id text not null, status text not null, unique(workspace_id,id));
      insert into customer_scopes values ('${scope}','a','active'),('${other}','b','active');`);
    await db.exec(await readFile(new URL("../../../../supabase/migrations/20261221130000_loyalty_identity_1049.sql", import.meta.url), "utf8"));
    const store = {
      async issue(id, s, email, digest) { return (await db.query("select issue_loyalty_challenge($1,$2,$3,$4) as ok", [id,s,email,digest])).rows[0].ok; },
      async consume(id, s, digest, token) { return (await db.query("select consume_loyalty_challenge($1,$2,$3,$4) as ok", [id,s,digest,token])).rows[0].ok; },
    };
    const inbox = [];
    const resend = { emails: { async send(message) { inbox.push(message); } } };
    const service = createLoyaltyIdentityService(store, resend, "x".repeat(32));
    const { challengeId } = await service.requestCode(scope, " CLIENT@example.test ");
    assert.equal(inbox.length, 1);
    assert.equal(inbox[0].to, "client@example.test");
    const code = inbox[0].text.match(/\b\d{6}\b/)[0];
    assert.equal(await service.verify(other, challengeId, code), null);
    assert.equal(await service.verify(scope, challengeId, code === "000000" ? "000001" : "000000"), null);
    const token = await service.verify(scope, challengeId, code);
    assert.ok(token);
    assert.equal(await service.verify(scope, challengeId, code), null);
    const rows = await db.query("select * from loyalty_sessions where token_digest = $1", [digestLoyaltySessionToken(token)]);
    assert.equal(rows.rows.length, 1);
    assert.equal(rows.rows[0].scope_id, scope);
    assert.notEqual(rows.rows[0].token_digest, token);
    const challenge = await db.query("select code_digest, attempts from loyalty_challenges where id = $1", [challengeId]);
    assert.notEqual(challenge.rows[0].code_digest, code);
    assert.equal(challenge.rows[0].attempts, 2);
    await service.requestCode(scope, "client@example.test");
    await service.requestCode(scope, "client@example.test");
    await service.requestCode(scope, "client@example.test");
    assert.equal(inbox.length, 3);
    const blocked = await service.requestCode(scope, "second@example.test");
    const blockedCode = inbox.at(-1).text.match(/\b\d{6}\b/)[0];
    const wrong = blockedCode === "000000" ? "000001" : "000000";
    for (let i = 0; i < 5; i++) assert.equal(await service.verify(scope, blocked.challengeId, wrong), null);
    assert.equal(await service.verify(scope, blocked.challengeId, blockedCode), null);
    const previous = await service.requestCode(scope, "resend@example.test");
    const previousCode = inbox.at(-1).text.match(/\b\d{6}\b/)[0];
    const renewed = await service.requestCode(scope, "resend@example.test");
    const renewedCode = inbox.at(-1).text.match(/\b\d{6}\b/)[0];
    assert.equal(await service.verify(scope, previous.challengeId, previousCode), null);
    assert.ok(await service.verify(scope, renewed.challengeId, renewedCode));
    const expired = await service.requestCode(scope, "expired@example.test");
    const expiredCode = inbox.at(-1).text.match(/\b\d{6}\b/)[0];
    await db.query("update loyalty_challenges set expires_at = now() - interval '1 second' where id = $1", [expired.challengeId]);
    assert.equal(await service.verify(scope, expired.challengeId, expiredCode), null);
    await db.query("update loyalty_sessions set revoked_at = now() where token_digest = $1", [digestLoyaltySessionToken(token)]);
    const valid = await db.query("select * from loyalty_sessions where token_digest = $1 and revoked_at is null and expires_at > now()", [digestLoyaltySessionToken(token)]);
    assert.equal(valid.rows.length, 0);
  } finally { await db.close(); }
});
