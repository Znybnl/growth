import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { getAuthenticatedSession } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";
import { isVerifiedInvitationRecipient } from "@/lib/team-invitation-policy";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenFormat = /^[A-Za-z0-9_-]{43}$/;
const digest = (token: string) => createHash("sha256").update(token, "utf8").digest("hex");
const isEnabled = () => process.env.OKADO_TEAMS_ENABLED === "true";

async function verifiedAuth() {
  if (!isEnabled()) return null;
  const { data, error } = await (await createAppRouterSupabaseServerClient()).auth.getUser();
  const user = data.user;
  if (error || !user || typeof user.app_metadata?.merchant_user_id !== "string" ||
      !user.app_metadata.merchant_user_id || !user.email_confirmed_at || !user.email) return null;
  return { user, merchantUserId: user.app_metadata.merchant_user_id as string };
}

async function verifiedActor() {
  if (!isEnabled()) return null;
  const [session, auth] = await Promise.all([getAuthenticatedSession(), verifiedAuth()]);
  if (!session?.workspace?.id || !auth || session.user.id !== auth.merchantUserId) return null;
  return { userId: auth.merchantUserId, workspaceId: session.workspace.id };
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

export async function changeTeamAccess(input: { userId: string; action: "update" | "suspend" | "revoke"; role: string | null; locations: string[] }) {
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
    const { data, error } = await db.rpc("accept_team_invitation_1048", {
      p_invitation: id, p_digest: digest(token), p_user: auth.merchantUserId,
    });
    return !error && typeof data === "string" && data.length > 0;
  } catch { return false; }
}
