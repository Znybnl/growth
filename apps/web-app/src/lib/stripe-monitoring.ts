import { getSupabaseAdmin } from "@/lib/supabase";
import { isSaasAdminEmail } from "@/lib/admin";
import type { SupportParams } from "@/lib/support-monitoring";

export type StripeMonitorFilters = { q:string; merchant:string; type:string; status:string; from:string; to:string; page:number; provider:string; error?:string };
export type StripeMonitorRow = {id:string; event_type:string; emitted_at:string; received_at:string; processed_at:string|null;
  merchant_id:string|null; company_name:string|null; customer_id:string|null; subscription_id:string|null;
  object_id:string|null; status:string; attempts:number; result:string|null; error_code:string|null};
const first = (v:string|string[]|undefined) => typeof v === "string" ? v : v?.[0] ?? "";
const validDate = (s:string) => !s || (/^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s);
export function stripeMonitorFilters(p:SupportParams): StripeMonitorFilters {
  const from=first(p.sbFrom), to=first(p.sbTo), page=Number(first(p.sbPage));
  return {q:first(p.sbQ).slice(0,200),merchant:first(p.sbMerchant).slice(0,200),type:first(p.sbType).slice(0,100),
    status:first(p.sbStatus).slice(0,30),from,to,page:Number.isSafeInteger(page) ? Math.max(1,Math.min(1000000,page)) : 1,
    provider:["stripe","resend","brevo"].includes(first(p.sbProvider)) ? first(p.sbProvider) : "stripe",
    ...(!validDate(from) || !validDate(to) || (from && to && from > to) ? {error:"Période invalide."} : {})};
}
export async function getStripeMonitoring(email:string|undefined, f:StripeMonitorFilters) {
  if (!isSaasAdminEmail(email)) throw new Error("Accès administrateur requis.");
  if (f.error) return null;
  try {
    const {data,error} = await getSupabaseAdmin().rpc("get_stripe_billing_monitoring",{
      p_query:f.q,p_merchant:f.merchant,p_type:f.type,p_status:f.status,
      p_from:f.from ? f.from+"T00:00:00Z" : null,
      p_until:f.to ? new Date(Date.parse(f.to)+86400000).toISOString() : null,p_page:f.page,
    });
    if (error || !data || !Array.isArray(data.rows) || !Number.isSafeInteger(data.total) || !Number.isSafeInteger(data.review)) return null;
    return data as {rows:StripeMonitorRow[];total:number;review:number};
  } catch { return null; }
}
