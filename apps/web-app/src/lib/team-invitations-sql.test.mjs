import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

const migration = new URL("../../../../supabase/migrations/20261222000000_team_invitations_1048.sql", import.meta.url);
const rollback = new URL("../../../../supabase/rollback/20261222000000_team_invitations_1048.sql", import.meta.url);

test("private invitation storage enforces scope, lifetime, uniqueness and safe rollback", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text not null);
      create table merchant_users(id text primary key,email text not null);
      create table merchant_workspace_memberships(id text primary key,workspace_id text not null,merchant_user_id text not null,role text not null,status text not null,created_at timestamptz not null default now(),unique(workspace_id,merchant_user_id));
      create table merchant_membership_locations(membership_id text not null,merchant_id text not null);
      insert into merchant_workspaces values ('wa'),('wb');
      insert into merchants values ('site-a','wa','active'),('site-a2','wa','active'),('site-b','wb','active');
      insert into merchant_users values ('owner-a','owner@example.test'),('admin-a','admin@example.test'),('new-user','fresh@example.test'),('wrong-user','wrong@example.test');
      insert into merchant_workspace_memberships(id,workspace_id,merchant_user_id,role,status) values ('member-owner','wa','owner-a','owner','active'),('member-admin','wa','admin-a','admin','active');
      insert into merchant_membership_locations values ('member-owner','site-a'),('member-owner','site-a2'),('member-admin','site-a');`);
    await db.exec(await readFile(migration, "utf8"));
    const insert = `insert into merchant_team_invitations(workspace_id,issued_by,email,role,token_digest,created_at,expires_at)
      values ('wa','owner-a','user@example.test','manager',repeat('a',64),'2026-01-01','2026-01-08') returning id`;
    const id = (await db.query(insert)).rows[0].id;
    await assert.rejects(() => db.query(insert), { code: "23505" });
    await assert.rejects(() => db.query("insert into merchant_team_invitation_locations values ('wa',$1,'site-b')", [id]), { code: "23503" });
    await db.query("insert into merchant_team_invitation_locations values ('wa',$1,'site-a')", [id]);
    await assert.rejects(() => db.query(`insert into merchant_team_invitations(workspace_id,issued_by,email,role,token_digest,created_at,expires_at)
      values ('wa','owner-a','x@example.test','owner',repeat('b',64),'2026-01-01','2026-01-08')`), { code: "23514" });
    await assert.rejects(() => db.query(`insert into merchant_team_invitations(workspace_id,issued_by,email,role,token_digest,created_at,expires_at)
      values ('wa','owner-a','x@example.test','cashier',repeat('b',64),'2026-01-01','2026-01-09')`), { code: "23514" });
    const acl = await db.query(`select relrowsecurity,has_table_privilege('anon',oid,'select') a,
      has_table_privilege('authenticated',oid,'select') b,has_table_privilege('service_role',oid,'select') s
      from pg_class where relname in ('merchant_team_invitations','merchant_team_invitation_locations')`);
    assert.equal(acl.rows.length, 2);
    for (const row of acl.rows) assert.deepEqual([row.relrowsecurity,row.a,row.b,row.s], [true,false,false,true]);
    const fn = "select issue_team_invitation_1048($1,'wa',$2,$3,$4,$5) id";
    const digest = char => char.repeat(64);
    await assert.rejects(() => db.query(fn, ["admin-a", "fresh@example.test", "admin", ["site-a"], digest("c")]), { code: "42501" });
    await assert.rejects(() => db.query(fn, ["owner-a", "owner@example.test", "manager", ["site-a"], digest("c")]), { code: "42501" });
    await assert.rejects(() => db.query(fn, ["owner-a", "fresh@example.test", "manager", ["site-b"], digest("c")]), { code: "42501" });
    await assert.rejects(() => db.query(fn, ["owner-a", "admin@example.test", "manager", ["site-a"], digest("c")]), { code: "42501" });
    const first = (await db.query(fn, ["owner-a", "fresh@example.test", "manager", ["site-a"], digest("c")])).rows[0].id;
    await assert.rejects(() => db.query(fn, ["owner-a", "fresh@example.test", "manager", ["site-a"], digest("a")]), { code: "23505" });
    assert.equal((await db.query("select revoked_at is null active from merchant_team_invitations where id=$1", [first])).rows[0].active, true);
    const second = (await db.query(fn, ["owner-a", "fresh@example.test", "cashier", ["site-a"], digest("d")])).rows[0].id;
    assert.notEqual(first, second);
    assert.equal((await db.query("select revoked_at is not null revoked from merchant_team_invitations where id=$1", [first])).rows[0].revoked, true);
    assert.equal((await db.query("select revoked_at is null active from merchant_team_invitations where id=$1", [second])).rows[0].active, true);
    assert.equal((await db.query("select has_function_privilege('authenticated','public.issue_team_invitation_1048(text,text,text,text,text[],text)','execute') as allowed")).rows[0].allowed, false);
    const accept = "select accept_team_invitation_1048($1,$2,$3) id";
    await assert.rejects(() => db.query(accept, [first,digest("c"),"new-user"]), { code: "42501" });
    await assert.rejects(() => db.query(accept, [second,digest("c"),"new-user"]), { code: "42501" });
    await assert.rejects(() => db.query(accept, [second,digest("d"),"wrong-user"]), { code: "42501" });
    await db.exec("update merchant_workspace_memberships set status='suspended' where id='member-owner'");
    await assert.rejects(() => db.query(accept, [second,digest("d"),"new-user"]), { code: "42501" });
    await db.exec("update merchant_workspace_memberships set status='active' where id='member-owner'; delete from merchant_membership_locations where membership_id='member-owner' and merchant_id='site-a'");
    await assert.rejects(() => db.query(accept, [second,digest("d"),"new-user"]), { code: "42501" });
    await db.exec("insert into merchant_membership_locations values ('member-owner','site-a')");
    const membership = (await db.query(accept, [second,digest("d"),"new-user"])).rows[0].id;
    assert.deepEqual((await db.query("select workspace_id,role,status from merchant_workspace_memberships where id=$1", [membership])).rows[0], { workspace_id:"wa",role:"cashier",status:"active" });
    assert.equal((await db.query("select count(*)::int n from merchant_membership_locations where membership_id=$1 and merchant_id='site-a'", [membership])).rows[0].n, 1);
    await assert.rejects(() => db.query(accept, [second,digest("d"),"new-user"]), { code: "42501" });
    assert.equal((await db.query("select has_function_privilege('authenticated','public.accept_team_invitation_1048(uuid,text,text)','execute') as allowed")).rows[0].allowed, false);
    const expired = (await db.query(`insert into merchant_team_invitations(workspace_id,issued_by,email,role,token_digest,created_at,expires_at)
      values ('wa','owner-a','wrong@example.test','manager',repeat('9',64),'2020-01-01','2020-01-08') returning id`)).rows[0].id;
    await db.query("insert into merchant_team_invitation_locations values ('wa',$1,'site-a')", [expired]);
    await assert.rejects(() => db.query(accept, [expired,digest("9"),"wrong-user"]), { code: "42501" });
    const change = "select change_team_access_1048($1,'wa',$2,$3,$4,$5)";
    await assert.rejects(() => db.query(change, ["admin-a","new-user","update","admin",["site-a"]]), { code: "42501" });
    await assert.rejects(() => db.query(change, ["admin-a","admin-a","update","manager",["site-a"]]), { code: "42501" });
    await assert.rejects(() => db.query(change, ["admin-a","owner-a","suspend",null,[]]), { code: "42501" });
    await assert.rejects(() => db.query(change, ["owner-a","new-user","update","manager",["site-b"]]), { code: "42501" });
    await db.query(change, ["admin-a","new-user","update","analyst",["site-a"]]);
    assert.equal((await db.query("select role from merchant_workspace_memberships where id=$1", [membership])).rows[0].role, "analyst");
    await db.exec("update merchant_workspace_memberships set role='cashier' where id='member-admin'");
    await assert.rejects(() => db.query(change, ["admin-a","new-user","suspend",null,[]]), { code: "42501" });
    await db.exec("update merchant_workspace_memberships set role='admin' where id='member-admin'");
    await db.query(change, ["admin-a","new-user","suspend",null,[]]);
    assert.equal((await db.query("select status from merchant_workspace_memberships where id=$1", [membership])).rows[0].status, "suspended");
    await db.query(change, ["admin-a","new-user","revoke",null,[]]);
    assert.equal((await db.query("select count(*)::int n from merchant_workspace_memberships where id=$1", [membership])).rows[0].n, 0);
    assert.equal((await db.query("select has_function_privilege('authenticated','public.change_team_access_1048(text,text,text,text,text,text[])','execute') as allowed")).rows[0].allowed, false);
    const adminInvitation = (await db.query(fn, ["owner-a", "candidate@example.test", "admin", ["site-a"], digest("e")])).rows[0].id;
    await assert.rejects(() => db.query(fn, ["admin-a", "candidate@example.test", "manager", ["site-a"], digest("f")]), { code: "42501" });
    const restricted = (await db.query(fn, ["owner-a", "restricted@example.test", "manager", ["site-a2"], digest("f")])).rows[0].id;
    await assert.rejects(() => db.query(fn, ["admin-a", "restricted@example.test", "manager", ["site-a"], digest("0")]), { code: "42501" });
    assert.equal((await db.query("select revoked_at is null active from merchant_team_invitations where id=$1", [restricted])).rows[0].active, true);
    const revokeInvitation = "select revoke_team_invitation_1048($1,'wa',$2)";
    await assert.rejects(() => db.query(revokeInvitation, ["admin-a",adminInvitation]), { code: "42501" });
    await db.query(revokeInvitation, ["owner-a",adminInvitation]);
    await assert.rejects(() => db.query(revokeInvitation, ["owner-a",adminInvitation]), { code: "42501" });
    assert.equal((await db.query("select has_function_privilege('authenticated','public.revoke_team_invitation_1048(text,text,uuid)','execute') as allowed")).rows[0].allowed, false);
    const undo = await readFile(rollback, "utf8");
    await assert.rejects(() => db.exec(undo), /not empty/);
    await db.exec("rollback; delete from merchant_team_invitation_locations; delete from merchant_team_invitations;");
    await db.exec(undo);
    assert.equal((await db.query("select to_regclass('public.merchant_team_invitations') name")).rows[0].name, null);
  } finally { await db.close(); }
});
