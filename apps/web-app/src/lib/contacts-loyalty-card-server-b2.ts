import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { contactsSiteEnabled, isContactsPilot } from "@/lib/contacts-pilot-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { parseLoyaltyDetail,readCardAnchor } from "@/lib/contacts-loyalty-card-b2";

type LoyaltyContext = NonNullable<Awaited<ReturnType<typeof resolveLoyaltyContext>>>;

export async function readAuthorizedLoyaltyCard(anchor: string, context: LoyaltyContext | null, page: number, limit: number) {
  const identity=readCardAnchor(anchor);
  if (!identity || !context || !contactsSiteEnabled(context.locationId) || process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED!=="true" ||
      process.env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED!=="true") return null;
  const args = {
    p_user:context.userId,p_workspace:context.workspaceId,p_location:context.locationId,
    p_contact:identity,p_page:page,p_limit:limit,
  };
  const db = getSupabaseAdmin();
  const {data,error} = isContactsPilot(context.locationId)
    ? await db.rpc("contacts_pilot_1098", {p_operation:"card",p_scope:context.scopeId,p_args:args})
    : await db.rpc("contacts_loyalty_card_b2", {...args,p_scope:context.scopeId});
  if (error) throw new Error("Historique Fidélité temporairement indisponible.");
  return parseLoyaltyDetail(data,anchor);
}
