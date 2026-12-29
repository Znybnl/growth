import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { getAuthenticatedSession } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { isVerifiedInvitationRecipient } from "@/lib/team-invitation-policy";
import { getVerifiedTeamMerchantUserId } from "@/lib/team-identity-server";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenFormat = /^[A-Za-z0-9_-]{43}$/;
const digest = (token: string) => createHash("sha256").update(token, "utf8").digest("hex");
const isEnabled = () => process.env.OKADO_TEAMS_ENABLED === "true";

/** Only for the separately gated verification-email flow. Never return to clients. */
export async function resolveTeamInvitationEmail(id: string, token: string): Promise<string | null> {
  if (!isEnabled() || process.env.OKADO_TEAM_EMAIL_ENABLED !== "true" || !uuid.test(id) || !tokenFormat.test(token)) return null;
  try {
    const { data, error } = await getSupabaseAdmin().rpc("team_invitation_email_1048", { p_invitation:id, p_digest:digest(token) });
    return !error && typeof data === "string" && data.length > 0 ? data : null;
  } catch { return null; }
}

async function verifiedAuth() {
  if (!isEnabled()) return null;
  const { data, error } = await (await createAppRouterSupabaseServerClient()).auth.getUser();
  const user = data.user;
  if (error || !user || !user.id || !user.email_confirmed_at || !user.email) return null;
  return { user, merchantUserId: await getVerifiedTeamMerchantUserId(user) };
}

async function verifiedActor() {
  if (!isEnabled()) return null;
  const [session, auth] = await Promise.all([getAuthenticatedSession(), verifiedAuth()]);
  if (!session?.workspace?.id || !auth?.merchantUserId || session.user.id !== auth.merchantUserId) return null;
  return { userId: auth.merchantUserId, workspaceId: session.workspace.id };
}

export type TeamOverview = {
  role: "owner" | "admin";
  locations: Array<{ id: string; name: string }>;
  members: Array<{ userId: string; email: string; role: string; status: string; locations: string[] }>;
  invitations: Array<{ id: string; email: string; role: string; expiresAt: string; locations: string[] }>;
  hasNext: boolean;
};

export async function listTeam(offset = 0): Promise<TeamOverview | null> {
  if (!isEnabled() || !Number.isSafeInteger(offset) || offset < 0 || offset > 100000) return null;
  try {
    const actor = await verifiedActor();
    if (!actor) return null;
    const { data, error } = await getSupabaseAdmin().rpc("list_team_1048", {
      p_actor: actor.userId, p_workspace: actor.workspaceId, p_offset: offset,
    });
    if (error || !data || !["owner", "admin"].includes(data.role) || !Array.isArray(data.locations) ||
        !Array.isArray(data.members) || !Array.isArray(data.invitations)) return null;
    return { role: data.role, locations: data.locations, members: data.members.slice(0, 100),
      invitations: data.invitations.slice(0, 100), hasNext: data.members.length > 100 || data.invitations.length > 100 };
  } catch { return null; }
}

/** Server-only primitive; caller must never log or expose the token to analytics. */
export async function issueTeamInvitation(input: { email: string; role: string; locations: string[] }) {
  if (!isEnabled()) return null;
  try {
    const actor = await verifiedActor();
    const email = input.email.trim().toLowerCase();
    if (!actor || email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) ||
        !Array.isArray(input.locations)) return null;
    const token = randomBytes(32).toString("base64url");
    const { data, error } = await getSupabaseAdmin().rpc("issue_team_invitation_1048", {
      p_actor: actor.userId, p_workspace: actor.workspaceId, p_email: email,
      p_role: input.role, p_locations: input.locations, p_digest: digest(token),
    });
    return !error && typeof data === "string" && uuid.test(data) ? { id: data, token } : null;
  } catch { return null; }
}

export async function revokeTeamInvitation(id: string): Promise<boolean> {
  if (!isEnabled() || !uuid.test(id)) return false;
  try {
    const actor = await verifiedActor();
    if (!actor) return false;
    const { data, error } = await getSupabaseAdmin().rpc("revoke_team_invitation_1048", {
      p_actor: actor.userId, p_workspace: actor.workspaceId, p_invitation: id,
    });
    return !error && data === true;
  } catch { return false; }
}

export async function changeTeamAccess(input: { userId: string; action: "update" | "suspend" | "reactivate" | "revoke"; role: string | null; locations: string[] }) {
  if (!isEnabled()) return false;
  try {
    const actor = await verifiedActor();
    if (!actor || !input.userId || !Array.isArray(input.locations)) return false;
    const { data, error } = await getSupabaseAdmin().rpc("change_team_access_1048", {
      p_actor: actor.userId, p_workspace: actor.workspaceId, p_target: input.userId,
      p_action: input.action, p_role: input.role, p_locations: input.locations,
    });
    return !error && data === true;
  } catch { return false; }
}

/** Existing, Auth-linked merchant identity only; new-user onboarding is separate. */
export async function acceptTeamInvitation(id: string, token: string): Promise<boolean> {
  if (!isEnabled() || !uuid.test(id) || !tokenFormat.test(token)) return false;
  try {
    const auth = await verifiedAuth();
    if (!auth) return false;
    const db = getSupabaseAdmin();
    const { data: invitation, error: lookupError } = await db.from("merchant_team_invitations")
      .select("email").eq("id", id).maybeSingle<{ email: string }>();
    if (lookupError || !invitation || !isVerifiedInvitationRecipient(invitation.email, auth.user)) return false;
    // A verified, already-established legacy session may accept without
    // creating an explicit Auth link or changing any previous membership.
    // The existing CRM resolver still requires its own explicit proof.
    const legacy = auth.merchantUserId ? null : await getAuthenticatedSession();
    const legacyId = legacy?.user?.email?.trim().toLowerCase() === auth.user.email!.trim().toLowerCase()
      ? legacy.user.id : null;
    const existingId = auth.merchantUserId ?? legacyId;
    const { data, error } = existingId
      ? await db.rpc("accept_team_invitation_1048", { p_invitation:id, p_digest:digest(token), p_user:existingId })
      : await db.rpc("accept_new_team_invitation_1048", { p_invitation:id, p_digest:digest(token), p_auth_user:auth.user.id, p_email:auth.user.email!.trim().toLowerCase() });
    return !error && typeof data === "string" && data.length > 0;
  } catch { return false; }
}
