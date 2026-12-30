import { after } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { wakeContactsProjection } from "@/lib/contacts-projection-wake-server";

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return new Response("Interdit", { status: 403 });
  const context = await resolveContactsContext("contacts_manage");
  if (!context) return new Response("Indisponible", { status: 404 });
  const length = request.headers.get("content-length");
  if (!length || !/^\d{1,4}$/.test(length) || Number(length) > 4096 ||
      !request.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded")) {
    return new Response("Requête invalide", { status: 400 });
  }
  const form = await request.formData().catch(() => null);
  const values = form?.getAll("email") ?? [];
  const email = values.length === 1 && typeof values[0] === "string" ? values[0].trim() : "";
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) return Response.redirect(new URL("/contacts/new?error=1", url), 303);
  const { data, error } = await getSupabaseAdmin().rpc("create_crm_contact_1044", { p_user: context.userId, p_workspace: context.workspaceId, p_location: context.locationId, p_scope: context.scopeId, p_email: email });
  if (error || typeof data !== "string") return Response.redirect(new URL("/contacts/new?error=1", url), 303);
  if (process.env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED === "true") {
    try { after(() => wakeContactsProjection(context.locationId)); }
    catch { /* The durable queue will be retried by the next wake. */ }
  }
  return Response.redirect(new URL(`/contacts/${encodeURIComponent(data)}`, url), 303);
}
