import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";

export type ContactsLoyaltyProgram = { active:boolean; threshold:number; stamps:number; reward:string; availableRewards:number };
export type ContactsLoyaltySummary = { programs:ContactsLoyaltyProgram[] };
type Context = {workspaceId:string;locationId:string;scopeId:string;userId:string};

/** Only an explicitly linked CRM anchor may identify a loyalty contact. */
export async function readContactsLoyaltySummary(anchor:string,context:Context|null):Promise<ContactsLoyaltySummary|null> {
  if (process.env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED !== "true" || !context) return null;
  const match=anchor.match(/^crm:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|none)$/i);
  if (!match) return null;
  try {
    const auth=await (await createAppRouterSupabaseServerClient()).auth.getUser();
    if (auth.error || !auth.data.user?.id) return null;
    const {data,error}=await getSupabaseAdmin().rpc("contacts_loyalty_summary_1091",{
      p_auth:auth.data.user.id,p_workspace:context.workspaceId,p_location:context.locationId,p_contact:match[1],
    });
    if (error || !data || !Array.isArray(data.programs) || data.programs.length>100) return null;
    const programs:ContactsLoyaltyProgram[]=[];
    for (const p of data.programs) {
      if (!p || typeof p.active!=="boolean" || !Number.isSafeInteger(p.threshold) || p.threshold<3 || p.threshold>20 ||
          !Number.isSafeInteger(p.stamps) || p.stamps<0 || !Number.isSafeInteger(p.availableRewards) || p.availableRewards<0 ||
          typeof p.reward!=="string" || p.reward.length>1000) return null;
      programs.push({active:p.active,threshold:p.threshold,stamps:p.stamps,reward:p.reward,availableRewards:p.availableRewards});
    }
    return {programs};
  } catch { return null; }
}
