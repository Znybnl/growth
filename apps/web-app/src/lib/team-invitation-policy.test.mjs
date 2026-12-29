import assert from "node:assert/strict";
import test from "node:test";
import { invitationExpiry, INVITATION_VALIDITY_MS, isInvitationUsable, isVerifiedInvitationRecipient } from "./team-invitation-policy.ts";

test("an invitation expires exactly seven days after creation", () => {
  const createdAt = 1_800_000_000_000;
  const expiresAt = invitationExpiry(createdAt);
  const invitation = { createdAt, expiresAt, revokedAt: null, acceptedAt: null };
  assert.equal(expiresAt, createdAt + 7 * 24 * 60 * 60 * 1000);
  assert.equal(isInvitationUsable(invitation, createdAt - 1), false);
  assert.equal(isInvitationUsable(invitation, createdAt), true);
  assert.equal(isInvitationUsable(invitation, expiresAt - 1), true);
  assert.equal(isInvitationUsable(invitation, expiresAt), false);
  assert.equal(INVITATION_VALIDITY_MS, 604_800_000);
});

test("acceptance requires the verified Auth user's confirmed invitation email", () => {
  const user = { id: "auth-1", email: "person@example.test", email_confirmed_at: "2026-01-01T00:00:00Z" };
  assert.equal(isVerifiedInvitationRecipient("Person@EXAMPLE.TEST", user), true);
  assert.equal(isVerifiedInvitationRecipient("different@example.test", user), false);
  for (const invalid of [null, { ...user, id: "" }, { ...user, email_confirmed_at: null }, { ...user, email_confirmed_at: "invalid" }, { ...user, email: null }]) {
    assert.equal(isVerifiedInvitationRecipient("person@example.test", invalid), false);
  }
});

test("used, revoked or malformed invitations fail closed", () => {
  const invitation = { createdAt: 1000, expiresAt: invitationExpiry(1000), revokedAt: null, acceptedAt: null };
  assert.equal(isInvitationUsable(null, 1000), false);
  for (const invalid of [
    { ...invitation, revokedAt: 1000 }, { ...invitation, acceptedAt: 1000 },
    { ...invitation, expiresAt: invitation.expiresAt + 1 }, { ...invitation, createdAt: NaN },
    { ...invitation, acceptedAt: undefined },
  ]) assert.equal(isInvitationUsable(invalid, 1000), false);
  for (const now of [-1, NaN, Infinity, 1000.5]) assert.equal(isInvitationUsable(invitation, now), false);
  assert.equal(invitationExpiry(Number.MAX_SAFE_INTEGER), null);
});
