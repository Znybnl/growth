import assert from "node:assert/strict";
import test from "node:test";
import { canManageTeamAccess } from "./team-access-policy.ts";

const base = { actorId: "actor", targetUserId: "target", recipientIsActor: null, actorRole: "owner", currentRole: "manager", requestedRole: "cashier", actorLocations: ["site-a"], targetLocations: ["site-a"], requestedLocations: ["site-a"] };

test("the owner and admin matrix applies both to existing and new roles", () => {
  const roles = ["owner", "admin", "manager", "cashier", "analyst"];
  for (const actorRole of roles) for (const target of roles) {
    const expected = actorRole === "owner" ? target !== "owner" : actorRole === "admin" && !["owner", "admin"].includes(target);
    assert.equal(canManageTeamAccess({ ...base, actorRole, currentRole: target, requestedRole: null }), expected, `${actorRole} -> ${target}`);
    assert.equal(canManageTeamAccess({ ...base, actorRole, currentRole: null, requestedRole: target }), expected, `${actorRole} invites ${target}`);
  }
  assert.equal(canManageTeamAccess({ ...base, actorRole: "admin", currentRole: "manager", requestedRole: "admin" }), false);
  assert.equal(canManageTeamAccess({ ...base, actorRole: "admin", currentRole: "admin", requestedRole: "manager" }), false);
});

test("self-modification, unauthorized locations and unrecognized roles are rejected", () => {
  assert.equal(canManageTeamAccess({ ...base, targetUserId: "actor" }), false);
  assert.equal(canManageTeamAccess({ ...base, targetUserId: null, recipientIsActor: null }), false);
  assert.equal(canManageTeamAccess({ ...base, targetUserId: null, recipientIsActor: true }), false);
  assert.equal(canManageTeamAccess({ ...base, targetUserId: null, recipientIsActor: false }), true);
  assert.equal(canManageTeamAccess({ ...base, requestedLocations: ["site-b"] }), false);
  assert.equal(canManageTeamAccess({ ...base, requestedLocations: [] }), false);
  assert.equal(canManageTeamAccess({ ...base, targetLocations: ["site-b"] }), false);
  assert.equal(canManageTeamAccess({ ...base, actorRole: "unknown" }), false);
  assert.equal(canManageTeamAccess({ ...base, currentRole: "unknown" }), false);
  assert.equal(canManageTeamAccess({ ...base, requestedRole: "owner" }), false);
  assert.equal(canManageTeamAccess({ ...base, currentRole: null, requestedRole: null }), false);
});
