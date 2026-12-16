import { readAllRows } from "@/lib/paginated-read";
import { buildAffiliateAccountDirectory } from "@/lib/affiliate-account-directory";
import { readAdminLastSignIns, type AdminLastSignIn } from "@/lib/admin-last-sign-in";
import { activeSubscriptionOrTrial } from "@/lib/metric-rules";
import { getSupabaseAdmin } from "@/lib/supabase";
import { stripeLiveMode, syncStripeSubscription } from "@/lib/stripe-billing";
import { getStripeClient } from "@/lib/stripe";
import { assertStripeEnvironment } from "@/lib/stripe-environment";
import {
  canExtendMerchantTrial,
  getTrialExtensionDate,
  MAX_TRIAL_EXTENSION_DAYS,
} from "@/lib/admin-trial";

type MerchantRow = {
  id: string;
  workspace_id: string;
  billing_user_id?: string | null;
  company_name: string;
  location_status?: string | null;
  onboarding_completed: boolean;
  stripe_subscription_status: string | null;
  stripe_subscription_id: string | null;
  subscription_cancel_at_period_end: boolean;
  stripe_synced_at: string|null;
  stripe_latest_invoice_status: string|null;
  stripe_payment_method_present: boolean|null;
  created_at: string;
};

type MerchantUserRow = {
  id: string;
  merchant_id: string;
  first_name: string;
  last_name: string;
  email: string;
  created_at: string;
};

type WorkspaceRow = {
  id: string;
  name: string;
  created_at: string;
  stripe_subscription_id?: string | null;
  stripe_subscription_status?: string | null;
  subscription_cancel_at_period_end?: boolean | null;
};
type MembershipRow = { workspace_id: string; merchant_user_id: string; role: string; status: string };

export type SaasAdminEstablishment = { id: string; name: string; archived: boolean };

export type SaasAdminUserRow = {
  id: string;
  merchantId: string;
  billingMerchantId: string;
  merchantName: string;
  establishments: SaasAdminEstablishment[];
  firstName: string;
  lastName: string;
  email: string;
  createdAt: string;
  lastSignIn: AdminLastSignIn;
  onboardingCompleted: boolean;
  subscriptionStatus: string | null;
  stripeSubscriptionId: string | null;
  trialEndDate: string | null;
  subscriptionCurrentPeriodEnd: string | null;
  subscriptionCancelAtPeriodEnd: boolean;
  stripeSyncedAt?: string|null;
  stripeInvoiceStatus?: string|null;
  stripePaymentMethodPresent?: boolean|null;
  campaignCount: number;
  leadCount: number;
  lowStockCount: number;
  exhaustedStockCount: number;
  failedEmailCount: number;
};

export type SaasAdminOverview = {
  totals: {
    accounts: number;
    /** Historical name: rows in merchants represent establishments. */
    merchants: number;
    onboardedMerchants: number;
    activeAccounts: number;
    activeCampaigns: number;
    leads: number;
    pendingRewards: number;
    lowStockPrizes: number;
    failedRewardEmails: number;
  };
  users: SaasAdminUserRow[];
};


export async function getSaasAdminOverview(query = ""): Promise<SaasAdminOverview> {
  const supabase = getSupabaseAdmin();
  const userRead = readAllRows((offset,end) => supabase.from("merchant_users").select("id, merchant_id, first_name, last_name, email, created_at", { count: "exact" }).order("id").range(offset,end));
  const lastSignInRead = userRead.then((result) => result.error
    ? new Map<string, AdminLastSignIn>()
    : readAdminLastSignIns(supabase, (result.data as MerchantUserRow[] ?? []).map((user) => user.id)));
  const [merchantResult, userResult, campaignResult, metricResult, lastSignIns, membershipResult, workspaceResult, billingResult] =
    await Promise.all([
      readAllRows((offset,end) => supabase.from("merchants").select("id, workspace_id, billing_user_id, company_name, location_status, onboarding_completed, stripe_subscription_status, stripe_subscription_id, subscription_cancel_at_period_end, stripe_synced_at, stripe_latest_invoice_status, stripe_payment_method_present, created_at", { count: "exact" }).order("id").range(offset,end)),
      userRead,
      readAllRows((offset,end) => supabase.from("campaigns").select("id, merchant_id, is_active", { count: "exact" }).order("id").range(offset,end)),
      readAllRows((offset,end) => supabase.rpc("get_platform_operational_metrics", {}, { count: "exact" }).order("merchant_id").range(offset,end)),
      lastSignInRead,
      readAllRows((offset,end) => supabase.from("merchant_workspace_memberships").select("id, workspace_id, merchant_user_id, role, status", { count: "exact" }).order("id").range(offset,end)),
      readAllRows((offset,end) => supabase.from("merchant_workspaces").select("id, name, created_at, stripe_subscription_id, stripe_subscription_status, subscription_cancel_at_period_end", { count: "exact" }).order("id").range(offset,end)),
      readAllRows((offset,end) => supabase.from("merchant_user_billing").select("user_id,trial_end_date,subscription_current_period_end", { count: "exact" }).order("user_id").range(offset,end)),
    ]);

  const error = [
    merchantResult.error,
    userResult.error,
    campaignResult.error,
    metricResult.error,
    membershipResult.error,
    workspaceResult.error,
    billingResult.error,
  ].find(Boolean);
  if (error) throw new Error("Lecture du pilotage impossible.");

  const merchants = (merchantResult.data ?? []) as MerchantRow[];
  const users = (userResult.data ?? []) as MerchantUserRow[];
  const accounts = buildAffiliateAccountDirectory(merchants, users,
    (membershipResult.data ?? []) as MembershipRow[], (workspaceResult.data ?? []) as WorkspaceRow[]);
  const workspaceById = new Map(((workspaceResult.data ?? []) as WorkspaceRow[]).map((workspace) => [workspace.id, workspace]));
  const billingByUserId = new Map(((billingResult.data ?? []) as Array<{ user_id: string; trial_end_date: string | null; subscription_current_period_end: string | null }>).map((billing) => [billing.user_id, billing]));
  const accountByWorkspace = new Map(accounts.map((account) => [account.workspaceId, account]));
  const campaigns = campaignResult.data ?? [];
  const metrics = (metricResult.data ?? []) as Array<{ merchant_id: string; contacts: number; pending_rewards: number; low_stock: number; exhausted_stock: number; failed_emails: number }>;

  const campaignsByMerchant = new Map<string, typeof campaigns>();
  const campaignToMerchant = new Map<string, string>();
  for (const campaign of campaigns) {
    campaignToMerchant.set(campaign.id, campaign.merchant_id);
    const current = campaignsByMerchant.get(campaign.merchant_id) ?? [];
    current.push(campaign);
    campaignsByMerchant.set(campaign.merchant_id, current);
  }

  const leadCounts = new Map(metrics.map(m => [m.merchant_id, Number(m.contacts)]));
  const lowStockCounts = new Map(metrics.map(m => [m.merchant_id, Number(m.low_stock)]));
  const exhaustedStockCounts = new Map(metrics.map(m => [m.merchant_id, Number(m.exhausted_stock)]));
  const failedEmailCounts = new Map(metrics.map(m => [m.merchant_id, Number(m.failed_emails)]));
  const pendingRewards = metrics.reduce((n,m) => n + Number(m.pending_rewards), 0);
  const lowStockPrizes = metrics.reduce((n,m) => n + Number(m.low_stock), 0);
  const failedRewardEmails = metrics.reduce((n,m) => n + Number(m.failed_emails), 0);
  const merchantsById = new Map(merchants.map((merchant) => [merchant.id, merchant]));
  const establishmentsByWorkspace = new Map<string, SaasAdminEstablishment[]>();
  for (const merchant of merchants) {
    const establishments = establishmentsByWorkspace.get(merchant.workspace_id) ?? [];
    establishments.push({
      id: merchant.id,
      name: merchant.company_name || "Établissement sans nom",
      archived: merchant.location_status === "archived",
    });
    establishmentsByWorkspace.set(merchant.workspace_id, establishments);
  }
  for (const establishments of establishmentsByWorkspace.values()) {
    establishments.sort((left, right) => left.name.localeCompare(right.name, "fr"));
  }
  const normalizedQuery = query.trim().toLowerCase();
  const rows = users
    .map((user) => {
      const merchant = merchantsById.get(user.merchant_id);
      const workspaceId = merchant?.workspace_id;
      const workspace = workspaceId ? workspaceById.get(workspaceId) : undefined;
      const account = workspaceId ? accountByWorkspace.get(workspaceId) : undefined;
      const billingMerchant = (account ? merchantsById.get(account.merchantId) : undefined) ?? merchant;
      const merchantCampaigns = campaignsByMerchant.get(user.merchant_id) ?? [];
      return {
        id: user.id,
        merchantId: user.merchant_id,
        billingMerchantId: billingMerchant?.id ?? user.merchant_id,
        merchantName: workspace?.name ?? merchant?.company_name ?? "Commerce introuvable",
        establishments: workspaceId ? (establishmentsByWorkspace.get(workspaceId) ?? []) : [],
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        createdAt: user.created_at,
        lastSignIn: lastSignIns.get(user.id) ?? { status: "unavailable" },
        onboardingCompleted: merchant?.onboarding_completed ?? false,
        subscriptionStatus: workspace?.stripe_subscription_status ?? billingMerchant?.stripe_subscription_status ?? null,
        stripeSubscriptionId: workspace?.stripe_subscription_id ?? billingMerchant?.stripe_subscription_id ?? null,
        trialEndDate: billingByUserId.get(billingMerchant?.billing_user_id ?? "")?.trial_end_date ?? null,
        subscriptionCurrentPeriodEnd: billingByUserId.get(billingMerchant?.billing_user_id ?? "")?.subscription_current_period_end ?? null,
        subscriptionCancelAtPeriodEnd: workspace?.subscription_cancel_at_period_end ?? billingMerchant?.subscription_cancel_at_period_end ?? false,
        stripeSyncedAt: billingMerchant?.stripe_synced_at ?? null,
        stripeInvoiceStatus: billingMerchant?.stripe_latest_invoice_status ?? null,
        stripePaymentMethodPresent: billingMerchant?.stripe_payment_method_present ?? null,
        campaignCount: merchantCampaigns.length,
        leadCount: leadCounts.get(user.merchant_id) ?? 0,
        lowStockCount: lowStockCounts.get(user.merchant_id) ?? 0,
        exhaustedStockCount: exhaustedStockCounts.get(user.merchant_id) ?? 0,
        failedEmailCount: failedEmailCounts.get(user.merchant_id) ?? 0,
      } satisfies SaasAdminUserRow;
    })
    .filter((row) => {
      if (!normalizedQuery) return true;
      return `${row.merchantName} ${row.establishments.map((establishment) => establishment.name).join(" ")} ${row.firstName} ${row.lastName} ${row.email}`
        .toLowerCase()
        .includes(normalizedQuery);
    })
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  return {
    totals: {
      accounts: accounts.length,
      merchants: merchants.length,
      onboardedMerchants: merchants.filter((merchant) => merchant.onboarding_completed).length,
      activeAccounts: accounts.filter((account) => {
        const workspace = workspaceById.get(account.workspaceId);
        const accountMerchant = merchantsById.get(account.merchantId);
        return activeSubscriptionOrTrial(
          workspace?.stripe_subscription_status ?? accountMerchant?.stripe_subscription_status ?? null,
          billingByUserId.get(accountMerchant?.billing_user_id ?? "")?.trial_end_date ?? null,
        );
      }).length,
      activeCampaigns: campaigns.filter((campaign) => campaign.is_active).length,
      leads: metrics.reduce((n,m) => n + Number(m.contacts), 0),
      pendingRewards,
      lowStockPrizes,
      failedRewardEmails,
    },
    users: rows,
  };
}

export class AdminTrialExtensionError extends Error {
  readonly status: 400 | 404 | 409;
  constructor(message: string, status: 400 | 404 | 409) { super(message); this.status=status; }
}

export async function extendMerchantTrial(
  merchantId:string, daysToAdd:number, actorId:string, operationId:string, now=Date.now(),
) {
  if (!Number.isInteger(daysToAdd) || daysToAdd<1 || daysToAdd>MAX_TRIAL_EXTENSION_DAYS)
    throw new AdminTrialExtensionError("Nombre de jours invalide.",400);
  const db=getSupabaseAdmin();
  const {data:merchant,error}=await db.from("merchants")
    .select("id,billing_user_id,stripe_subscription_status,stripe_subscription_id,stripe_customer_id,subscription_cancel_at_period_end")
    .eq("id",merchantId).maybeSingle();
  if(error) throw new Error("storage_unavailable");
  if(!merchant?.billing_user_id) throw new AdminTrialExtensionError("Titulaire de facturation introuvable.",409);
  if(merchant.stripe_subscription_id) assertStripeEnvironment();
  const {data:billing,error:billingError}=await db.from("merchant_user_billing")
    .select("user_id,trial_end_date,stripe_sync_version").eq("user_id",merchant.billing_user_id).maybeSingle();
  if(billingError) throw new Error("storage_unavailable");
  if(!billing) throw new AdminTrialExtensionError("Échéances du titulaire introuvables.",409);
  const {data:existing,error:lookupError}=await db.from("stripe_trial_operations").select("*").eq("id",operationId).maybeSingle();
  if(lookupError) throw new Error("storage_unavailable");
  if(existing && (existing.merchant_id!==merchantId || existing.billing_user_id!==merchant.billing_user_id ||
    existing.actor_id!==actorId || existing.days!==daysToAdd))
    throw new AdminTrialExtensionError("Demande de prolongation incohérente.",409);
  if(existing?.status==="completed") return {merchantId,previousTrialEnd:existing.old_end,trialEndDate:existing.new_end};
  if(!existing && !canExtendMerchantTrial(merchant.stripe_subscription_status,billing.trial_end_date,
    merchant.subscription_cancel_at_period_end??false,merchant.stripe_subscription_id,now))
    throw new AdminTrialExtensionError("Cet essai ne peut pas être prolongé. Rechargez Pilotage.",409);
  const oldEnd=existing?.old_end??billing.trial_end_date;
  const newEnd=existing?.new_end??getTrialExtensionDate(oldEnd,daysToAdd,now);
  if(!existing){
    const {error:insertError}=await db.from("stripe_trial_operations").insert({
      id:operationId,merchant_id:merchantId,billing_user_id:merchant.billing_user_id,actor_id:actorId,days:daysToAdd,
      subscription_id:merchant.stripe_subscription_id,old_end:oldEnd,new_end:newEnd,status:"pending",
    });
    if(insertError) throw new AdminTrialExtensionError("Une prolongation est déjà en cours. Rechargez Pilotage.",409);
  }
  if(existing && existing.subscription_id!==merchant.stripe_subscription_id)
    throw new AdminTrialExtensionError("L’abonnement associé a changé.",409);
  if(existing?.status==="error") throw new AdminTrialExtensionError("Cette demande nécessite une vérification.",409);
  if(merchant.stripe_subscription_id){
    const stripe=getStripeClient();
    const sub=await stripe.subscriptions.retrieve(merchant.stripe_subscription_id);
    const customer=typeof sub.customer==="string"?sub.customer:sub.customer.id;
    const end=sub.trial_end?sub.trial_end*1000:NaN;
    if(sub.livemode!==stripeLiveMode() || customer!==merchant.stripe_customer_id || (sub.metadata?.merchantId && sub.metadata.merchantId!==merchantId) ||
      sub.status!=="trialing" || sub.cancel_at_period_end || sub.cancel_at || !Number.isFinite(end) ||
      (Math.abs(end-Date.parse(oldEnd))>1000 && Math.abs(end-Date.parse(newEnd))>1000)){
      await db.from("stripe_trial_operations").update({status:"error",updated_at:new Date().toISOString()}).eq("id",operationId);
      throw new AdminTrialExtensionError("L’essai Stripe a changé. Vérifiez la demande avant de réessayer.",409);
    }
    if(Math.abs(end-Date.parse(newEnd))>1000)
      await stripe.subscriptions.update(sub.id,{trial_end:Math.floor(Date.parse(newEnd)/1000),proration_behavior:"none"},
        {idempotencyKey:"okado-trial-"+operationId});
    await syncStripeSubscription(sub.id,merchantId,customer);
  } else {
    if(merchant.stripe_subscription_status || (billing.trial_end_date!==oldEnd && billing.trial_end_date!==newEnd))
      throw new AdminTrialExtensionError("Le statut de l’essai a changé.",409);
    if(billing.trial_end_date!==newEnd){
      const {data,error:updateError}=await db.from("merchant_user_billing")
        .update({trial_end_date:newEnd,stripe_sync_version:Number(billing.stripe_sync_version)+1})
        .eq("user_id",merchant.billing_user_id).eq("stripe_sync_version",billing.stripe_sync_version)
        .eq("trial_end_date",oldEnd).select("user_id").maybeSingle();
      if(updateError || !data) throw new Error("storage_unavailable");
    }
  }
  const {error:finishError}=await db.from("stripe_trial_operations")
    .update({status:"completed",last_error_code:null,updated_at:new Date().toISOString()}).eq("id",operationId);
  if(finishError) throw new Error("storage_unavailable");
  return {merchantId,previousTrialEnd:oldEnd,trialEndDate:newEnd};
}
