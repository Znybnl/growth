import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isContactsPilot, isContactsRollout } from "@/lib/contacts-pilot-server";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { makeContactsAnchors } from "@/lib/contacts-private-state-server";
import { parseManualAnchor, parseManualEditor } from "@/lib/contacts-manual-b2";

export async function readManualEditor(anchor: string, authorized?: Awaited<ReturnType<typeof resolveContactsContext>>) {
  const target = parseManualAnchor(anchor);
  if (!target) return null;
  const context = authorized === undefined ? await resolveContactsContext("contacts_manage") : authorized;
  if (!context || (!isContactsRollout(context.locationId) && process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED !== "true")) return null;
  const args = {
    p_user:context.userId,p_workspace:context.workspaceId,p_location:context.locationId,
    p_contact:target.contact,p_point:target.point,
  };
  const db = getSupabaseAdmin();
  const {data,error} = isContactsPilot(context.locationId)
    ? await db.rpc("contacts_pilot_1098", {p_operation:"editor",p_scope:context.scopeId,p_args:args})
    : await db.rpc("contacts_manual_editor_b2", {...args,p_scope:context.scopeId});
  const values = !error && parseManualEditor(data);
  if (!values) return null;
  const [token] = await makeContactsAnchors([anchor]);
  return { ...values, token };
}
