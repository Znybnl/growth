import { getAuthenticatedSession } from "@/lib/auth";
import { isSaasAdminEmail } from "@/lib/admin";
import { assertTrustedMutationRequest } from "@/lib/request-security";
import { readLoyaltyJson } from "@/lib/loyalty-request";
import { getSupabaseAdmin } from "@/lib/supabase";

const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
async function admin() {
  const session = await getAuthenticatedSession();
  return session && isSaasAdminEmail(session.user.email) ? session : null;
}
export async function GET() {
  try {
    if (!await admin()) return json({ error: "Accès refusé." }, 403);
    const { data, error } = await getSupabaseAdmin().rpc("loyalty_pilot_admin_list_1066");
    return error ? json({ error: "Lecture indisponible." }, 503) : json({ authorizations: data });
  } catch { return json({ error: "Lecture indisponible." }, 503); }
}
export async function POST(request: Request) {
  try { assertTrustedMutationRequest(request); } catch { return json({ error: "Origine refusée." }, 403); }
  try {
    const session = await admin();
    if (!session) return json({ error: "Accès refusé." }, 403);
    const value = await readLoyaltyJson(request, 4096);
    if (!value || typeof value !== "object" || Array.isArray(value)) return json({ error: "Données invalides." }, 400);
    const body = value as Record<string, unknown>;
    if (Object.keys(body).some(k => !["workspaceId", "scopeId", "locationId", "state", "confirmed"].includes(k)) ||
      typeof body.workspaceId !== "string" || body.workspaceId.length < 1 || body.workspaceId.length > 200 ||
      typeof body.locationId !== "string" || body.locationId.length < 1 || body.locationId.length > 200 ||
      typeof body.scopeId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.scopeId) ||
      typeof body.state !== "string" || !["active", "suspended", "revoked"].includes(body.state) || body.confirmed !== true) return json({ error: "Données invalides." }, 400);
    const { data, error } = await getSupabaseAdmin().rpc("loyalty_pilot_admin_set_1066", {
      p_actor: session.user.id, p_workspace: body.workspaceId, p_scope: body.scopeId, p_location: body.locationId, p_state: body.state,
    });
    if (error) return json({ error: "Modification indisponible." }, 503);
    return data === true ? json({ ok: true }) : json({ error: "Périmètre indisponible ou invalide." }, 400);
  } catch { return json({ error: "Modification indisponible." }, 503); }
}
