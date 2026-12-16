import { getSupabaseAdmin } from "@/lib/supabase";

export type MerchantUserBillingDates = {
  user_id: string;
  trial_start_date: string | null;
  trial_end_date: string | null;
  subscription_current_period_end: string | null;
};

export async function getBillingDatesForEstablishment(merchantId: string) {
  const supabase = getSupabaseAdmin();
  const { data: establishment, error: establishmentError } = await supabase
    .from("merchants")
    .select("billing_user_id")
    .eq("id", merchantId)
    .maybeSingle<{ billing_user_id: string | null }>();

  if (establishmentError) throw new Error("Titulaire de facturation introuvable.");
  if (!establishment?.billing_user_id) return null;

  const { data, error } = await supabase
    .from("merchant_user_billing")
    .select("user_id,trial_start_date,trial_end_date,subscription_current_period_end")
    .eq("user_id", establishment.billing_user_id)
    .maybeSingle<MerchantUserBillingDates>();

  if (error) throw new Error("Échéances du titulaire indisponibles.");
  return data;
}

export async function getBillingUserIdForEstablishment(merchantId: string) {
  const { data, error } = await getSupabaseAdmin()
    .from("merchants")
    .select("billing_user_id")
    .eq("id", merchantId)
    .maybeSingle<{ billing_user_id: string | null }>();
  if (error || !data?.billing_user_id) {
    throw new Error("Titulaire de facturation introuvable.");
  }
  return data.billing_user_id;
}

export async function saveBillingDatesForUser(
  userId: string,
  dates: Pick<MerchantUserBillingDates, "trial_start_date" | "trial_end_date" | "subscription_current_period_end">,
) {
  const { error } = await getSupabaseAdmin()
    .from("merchant_user_billing")
    .upsert({ user_id: userId, ...dates }, { onConflict: "user_id" });
  if (error) throw new Error("Échéances du titulaire non enregistrées.");
}

export async function assignEstablishmentBillingUser(merchantId: string, userId: string) {
  const { data, error } = await getSupabaseAdmin()
    .from("merchants")
    .update({ billing_user_id: userId })
    .eq("id", merchantId)
    .select("id")
    .maybeSingle();
  if (error || !data) throw new Error("Titulaire de facturation non enregistré.");
}

export async function getStripeBillingTarget(merchantId:string) {
  const db=getSupabaseAdmin();
  const {data:location,error}=await db.from("merchants").select("id,workspace_id,billing_user_id").eq("id",merchantId).maybeSingle();
  if(error || !location?.billing_user_id) throw new Error("Titulaire de facturation introuvable.");
  const {data:user,error:userError}=await db.from("merchant_users").select("merchant_id").eq("id",location.billing_user_id).maybeSingle();
  if(userError || !user?.merchant_id) throw new Error("Titulaire de facturation introuvable.");
  const {data:target,error:targetError}=await db.from("merchants")
    .select("id,workspace_id,billing_user_id,stripe_customer_id,stripe_subscription_id,stripe_subscription_status,company_name")
    .eq("id",user.merchant_id).maybeSingle();
  if(targetError || !target || target.billing_user_id!==location.billing_user_id || target.workspace_id!==location.workspace_id)
    throw new Error("Association de facturation incohérente.");
  return target;
}
