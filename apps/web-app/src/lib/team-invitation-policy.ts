/** Pure invitation lifecycle; storage must enforce these transitions atomically. */
export const INVITATION_VALIDITY_MS = 7 * 24 * 60 * 60 * 1000;

export type InvitationState = {
  createdAt: number;
  expiresAt: number;
  revokedAt: number | null;
  acceptedAt: number | null;
};

export function invitationExpiry(createdAt: number): number | null {
  if (!Number.isSafeInteger(createdAt) || createdAt < 0 || !Number.isSafeInteger(createdAt + INVITATION_VALIDITY_MS)) return null;
  return createdAt + INVITATION_VALIDITY_MS;
}

/** An invalid or incomplete record never establishes a right of acceptance. */
export function isInvitationUsable(invitation: InvitationState | null, now: number): boolean {
  if (!invitation || !Number.isSafeInteger(now) || now < 0 ||
      invitation.revokedAt !== null || invitation.acceptedAt !== null) return false;
  const expectedExpiry = invitationExpiry(invitation.createdAt);
  return expectedExpiry !== null && invitation.expiresAt === expectedExpiry &&
    now >= invitation.createdAt && now < expectedExpiry;
}

/** Use only the user returned by the server's verified Supabase Auth call. */
export function isVerifiedInvitationRecipient(
  invitationEmail: string,
  authUser: { id: string; email?: string | null; email_confirmed_at?: string | null } | null,
): boolean {
  if (!authUser || !authUser.id || !authUser.email_confirmed_at ||
      Number.isNaN(Date.parse(authUser.email_confirmed_at)) ||
      typeof authUser.email !== "string" || typeof invitationEmail !== "string") return false;
  const expected = invitationEmail.trim().toLowerCase();
  const actual = authUser.email.trim().toLowerCase();
  return expected.length > 0 && expected === actual;
}
