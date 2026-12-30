import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { parseLoyaltyDetail,readCardAnchor } from "@/lib/contacts-loyalty-card-b2";

type LoyaltyContext = NonNullable<Awaited<ReturnType<typeof resolveLoyaltyContext>>>;

export async function readAuthorizedLoyaltyCard(anchor: string, context: LoyaltyContext | null, page: number, limit: number) {
  const identity=readCardAnchor(anchor);
  if (!identity || !context || process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED!=="true" ||
      process.env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED!=="true") return null;
  const {data,error}=await getSupabaseAdmin().rpc("contacts_loyalty_card_b2",{
    p_user:context.userId,p_workspace:context.workspaceId,p_location:context.locationId,p_scope:context.scopeId,
    p_contact:identity,p_page:page,p_limit:limit,
  });
  return error ? null : parseLoyaltyDetail(data,anchor);
}
