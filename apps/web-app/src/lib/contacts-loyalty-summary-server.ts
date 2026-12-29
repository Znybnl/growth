import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";

export type ContactsLoyaltyProgram = { active:boolean; threshold:number; stamps:number; reward:string; availableRewards:number };
export type ContactsLoyaltyEvent = {id:string;kind:"loyalty_stamp"|"loyalty_reward"|"loyalty_redemption";at:string;reward:string|null};
export type ContactsLoyaltySummary = { programs:ContactsLoyaltyProgram[];timelineIncomplete:boolean;events:ContactsLoyaltyEvent[] };
type Context = {workspaceId:string;locationId:string;scopeId:string;userId:string};

/** Only an explicitly linked CRM anchor may identify a loyalty contact. */
export async function readContactsLoyaltySummary(anchor:string,context:Context|null):Promise<ContactsLoyaltySummary|null> {
  if (process.env.OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED !== "true" || !context) return null;
  const match=anchor.match(/^crm:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|none)$/i);
  if (!match) return null;
  try {
    const auth=await (await createAppRouterSupabaseServerClient()).auth.getUser();
    if (auth.error || !auth.data.user?.id) return null;
    const {data,error}=await getSupabaseAdmin().rpc("contacts_loyalty_summary_1091",{
      p_auth:auth.data.user.id,p_workspace:context.workspaceId,p_location:context.locationId,p_contact:match[1],p_point:match[2]==="none"?null:match[2],
    });
    if (error || !data || !Array.isArray(data.programs) || data.programs.length>100 ||
      typeof data.timelineIncomplete!=="boolean" || !Array.isArray(data.events) || data.events.length>100 ||
      (data.timelineIncomplete && data.events.length>0)) return null;
    const programs:ContactsLoyaltyProgram[]=[];
    for (const p of data.programs) {
      if (!p || typeof p.active!=="boolean" || !Number.isSafeInteger(p.threshold) || p.threshold<3 || p.threshold>20 ||
          !Number.isSafeInteger(p.stamps) || p.stamps<0 || !Number.isSafeInteger(p.availableRewards) || p.availableRewards<0 ||
          typeof p.reward!=="string" || p.reward.length>1000) return null;
      programs.push({active:p.active,threshold:p.threshold,stamps:p.stamps,reward:p.reward,availableRewards:p.availableRewards});
    }
    const events:ContactsLoyaltyEvent[]=[];
    for (const event of data.events) {
      if (!event || !["loyalty_stamp","loyalty_reward","loyalty_redemption"].includes(event.kind) ||
          typeof event.id!=="string" || !/^loyalty-(stamp|reward|redemption):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event.id) ||
          !event.id.startsWith(`loyalty-${event.kind.slice("loyalty_".length)}:`) ||
          typeof event.at!=="string" || !Number.isFinite(Date.parse(event.at)) ||
          (event.reward!==null && (typeof event.reward!=="string" || event.reward.length>1000))) return null;
      events.push({id:event.id,kind:event.kind,at:event.at,reward:event.reward});
    }
    return {programs,timelineIncomplete:data.timelineIncomplete,events};
  } catch { return null; }
}
