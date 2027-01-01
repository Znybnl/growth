import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { createLoyaltyIdentityService } from "./loyalty-identity-service.ts";
import { digestLoyaltySessionToken } from "./loyalty-identity-crypto.ts";

const scope = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
const sql = path => readFile(new URL("../../../../supabase/" + path + ".sql", import.meta.url), "utf8");
const migration = name => sql("migrations/" + name);

test("le registre commun reçoit uniquement un choix vérifié et conserve retrait, opposition et isolation", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls;" +
      "create table customer_scopes(id uuid primary key,workspace_id text not null,status text not null,unique(workspace_id,id));" +
      "insert into customer_scopes values ('" + scope + "','a','active'),('" + other + "','b','active');");
    for (const file of [
      "20261220170000_crm_contacts_1033", "20261220180000_crm_consent_1033",
      "20261221130000_loyalty_identity_1049", "20261223170000_loyalty_identity_contact_1058",
    ]) await db.exec(await migration(file));
    await db.exec("create function loyalty_pilot_public_scope_1066(uuid,boolean) returns boolean language sql as 'select true';" +
      "create table restricted_ids(id uuid);" +
      "create function loyalty_identity_restricted_1066(text,uuid,uuid) returns boolean language sql as 'select exists(select 1 from restricted_ids where id=$3)';");
    const installDir = "install/loyalty-marketing-1177/";
    const pre = await sql(installDir + "01-precontrole");
    const install = await sql(installDir + "02-installation");
    const post = await sql(installDir + "03-postcontrole");
    const rollback = await sql(installDir + "04-retour");
    const before = (await db.query(pre)).rows[0];
    assert.deepEqual(Object.entries(before).filter(([, result]) => result !== true), []);
    await db.exec(install);
    await assert.rejects(() => db.exec(install), /extension_absente/);
    await db.exec("rollback");
    assert.deepEqual((await db.query(post)).rows[0], { droits_conformes: true, interne_isolee: true, avant_activation: true });
    const scalar = async (sql, args=[]) => (await db.query(sql,args)).rows[0].value;
    const issue = async (email, checked, previous=null) => {
      const id = randomUUID();
      assert.equal(await scalar("select issue_loyalty_marketing_challenge($1,$2,$3,$4,$5,$6) value", [id,scope,email,"a".repeat(64),checked,previous]), true);
      return id;
    };
    const consume = (id, token, where=scope, code="a") => scalar("select consume_loyalty_marketing_challenge($1,$2,$3,$4) value", [id,where,code.repeat(64),token]);
    const prefs = (token, withdraw=false, where=scope) => scalar("select loyalty_marketing_preferences($1,$2,$3) value", [where,token,withdraw]);
    const count = () => scalar("select count(*)::int value from crm_consent_events");
    const no = await issue("sans@example.test",false);
    assert.equal(await consume(no,"b".repeat(64)),true);
    assert.equal(await count(),0);
    const initial = await issue("renvoi@example.test",true);
    const renewed = await issue("renvoi@example.test",true,initial);
    assert.equal(await scalar("select a.marketing_act_id=b.marketing_act_id and a.marketing_occurred_at=b.marketing_occurred_at as value from loyalty_challenges a,loyalty_challenges b where a.id=$1 and b.id=$2",[initial,renewed]),true);
    const yes = await issue("avec@example.test",true);
    const token="c".repeat(64);
    assert.equal(await consume(yes,token,other),false);
    assert.equal(await consume(yes,token,scope,"f"),false);
    assert.equal(await count(),0);
    assert.equal(await consume(yes,token),true);
    assert.equal(await count(),1);
    assert.equal(await consume(yes,"d".repeat(64)),false);
    assert.equal(await prefs(token,false,other),null);
    assert.equal(await prefs(token),"subscribed");
    const proof = (await db.query("select e.id=c.marketing_act_id as stable,e.occurred_at=c.marketing_occurred_at as date_preserved,e.notice_version,c.scope_id=e.scope_id as same_scope,p.value from crm_consent_events e join loyalty_challenges c on c.id=$1 join crm_contact_points p on p.id=e.contact_point_id", [yes])).rows[0];
    assert.deepEqual(proof,{stable:true,date_preserved:true,notice_version:"loyalty-marketing-email-v1",same_scope:true,value:"avec@example.test"});
    const again = await issue("avec@example.test",false);
    const uncheckedSession = "e".repeat(64);
    assert.equal(await consume(again,uncheckedSession),true);
    assert.equal(await prefs(uncheckedSession),"subscribed");
    assert.equal(await prefs(token),"subscribed");
    assert.equal(await count(),1);
    assert.equal(await prefs(token,true),"not_subscribed");
    assert.equal(await prefs(token,true),"not_subscribed");
    assert.equal(await count(),2);
    const returnWithCheck = await issue("avec@example.test",true);
    assert.equal(await consume(returnWithCheck,"f".repeat(64)),true);
    assert.equal(await prefs(token),"not_subscribed");
    assert.equal(await count(),2);
    // The transactional sender still issues, redraws and verifies an OTP for an unsubscribed identity.
    await db.exec("update loyalty_challenges set created_at=now()-interval '61 minutes'");
    const delivered = [];
    const identity = createLoyaltyIdentityService({
      issue: (id, requestScope, email, digest, choice, previous) => scalar(
        "select issue_loyalty_marketing_challenge($1,$2,$3,$4,$5,$6) value",
        [id, requestScope, email, digest, choice, previous ?? null],
      ),
      consume: (id, requestScope, digest, session) => scalar(
        "select consume_loyalty_marketing_challenge($1,$2,$3,$4) value", [id, requestScope, digest, session],
      ),
    }, { emails: { send: async message => delivered.push(message) } }, "x".repeat(32));
    const requested = await identity.requestCode(scope, "avec@example.test");
    const resent = await identity.requestCode(scope, "avec@example.test", false, requested.challengeId);
    assert.deepEqual(delivered.map(message => message.to), ["avec@example.test", "avec@example.test"]);
    const resentCode = delivered[1].text.match(/\b\d{6}\b/)[0];
    const authenticated = await identity.verify(scope, resent.challengeId, resentCode);
    assert.ok(authenticated);
    assert.equal(await prefs(digestLoyaltySessionToken(authenticated)), "not_subscribed");
    assert.equal(await count(),2);

    await db.exec("select record_crm_consent_1033(gen_random_uuid(),workspace_id,scope_id,contact_id,id,'opposed','fixture','fixture',null,clock_timestamp()) from crm_contact_points");
    assert.equal(await prefs(token,true),"opposed");
    const opposedEventCount = await count();
    const opposedChallenge = await issue("avec@example.test",true);
    const opposedSession = "1".repeat(64);
    assert.equal(await consume(opposedChallenge,opposedSession),true);
    assert.equal(await prefs(opposedSession),"opposed");
    assert.equal(await count(),opposedEventCount);
    await db.exec("insert into restricted_ids select id from loyalty_identities where email='avec@example.test'");
    assert.equal(await prefs(token,true),null);
    await db.exec("set role authenticated");
    await assert.rejects(() => prefs(token,true), {code:"42501"});
    await db.exec("set role service_role");
    await assert.rejects(() => db.query("select loyalty_marketing_preferences_private(null,null,'granted',null,null,null)"), {code:"42501"});
    await db.exec("reset role");
    assert.equal((await db.query(post)).rows[0].avant_activation, false);
    await assert.rejects(() => db.exec(rollback), /encore en cours/);
    await db.exec("rollback");
    assert.equal((await db.query(post)).rows[0].droits_conformes, true);
    await db.exec("update loyalty_challenges set expires_at=now()-interval '1 second' where consumed_at is null");
    await db.exec(rollback);
    assert.deepEqual((await db.query(pre)).rows[0], before);
    assert.equal(await count(), opposedEventCount);
  } finally { await db.close(); }
});
