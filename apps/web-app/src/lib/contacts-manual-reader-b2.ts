import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { makeContactsAnchors } from "@/lib/contacts-private-state-server";
import { parseManualAnchor, parseManualEditor } from "@/lib/contacts-manual-b2";

export async function readManualEditor(anchor: string, mixed: boolean) {
  const target = parseManualAnchor(anchor);
  if (!target || process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED !== "true") return null;
  const context = await resolveContactsContext("contacts_manage");
  if (!context) return null;
  const { data,error } = await getSupabaseAdmin().rpc("contacts_manual_editor_b2", {
    p_user:context.userId,p_workspace:context.workspaceId,p_location:context.locationId,p_scope:context.scopeId,
    p_contact:target.contact,p_point:target.point,
  });
  const values = !error && parseManualEditor(data);
  if (!values) return null;
  const [token] = await makeContactsAnchors([anchor]);
  return { ...values, token, mixed };
}
