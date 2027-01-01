import { after } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { isContactsPilot } from "@/lib/contacts-pilot-server";
import { wakeContactsProjection } from "@/lib/contacts-projection-wake-server";
import { makeContactsAnchors, readContactsAnchor } from "@/lib/contacts-private-state-server";
import { manualJson, manualSaveResponse, parseManualAnchor, readManualSubmission } from "@/lib/contacts-manual-b2";

function wake(locationId: string) {
  if (process.env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED !== "true" ||
      (isContactsPilot() && process.env.OKADO_CONTACTS_HOME_R10_CHECKPOINT_ENABLED !== "true")) return;
  try { after(() => wakeContactsProjection(locationId)); }
  catch { /* The durable queue will be retried by the next wake. */ }
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (request.headers.get("origin") !== url.origin) return new Response("Interdit", { status: 403 });
  const context = await resolveContactsContext("contacts_manage");
  if (!context) return new Response("Indisponible", { status: 404 });
  if (request.headers.get("accept") === "application/json") {
    if (process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED !== "true") return manualJson({ code:"unavailable" }, 404);
    const input = await readManualSubmission(request);
    if (!input) return manualJson({ code:"invalid" }, 400);
    try {
      const target = input.target ? parseManualAnchor(await readContactsAnchor(input.target)) : null;
      if (input.target && !target) return manualJson({ code:"unavailable" }, 404);
      const args = {
        p_user:context.userId,p_workspace:context.workspaceId,p_location:context.locationId,
        p_request:input.requestId,p_contact:target?.contact??null,p_point:target?.point??null,
        p_revision:input.revision,p_email:input.email,p_first_name:input.firstName,p_last_name:input.lastName,p_confirm_split:input.confirmSplit,
      };
      const db = getSupabaseAdmin();
      const {data,error} = isContactsPilot()
        ? await db.rpc("contacts_pilot_1098", {p_operation:"save",p_scope:context.scopeId,p_args:args})
        : await db.rpc("contacts_manual_save_b2", {...args,p_scope:context.scopeId});
      if (error) return manualJson({ code:"unavailable" }, 503);
      if (data?.code === "saved") wake(context.locationId);
      return await manualSaveResponse(data,"/contacts",async anchor => (await makeContactsAnchors([anchor]))[0]);
    } catch { return manualJson({ code:"unavailable" }, 503); }
  }
  if (isContactsPilot()) return manualJson({ code:"unavailable" }, 404);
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
  wake(context.locationId);
  return Response.redirect(new URL(`/contacts/${encodeURIComponent(data)}`, url), 303);
}
