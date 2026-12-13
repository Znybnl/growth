import { readAllRows } from "@/lib/paginated-read";
import { buildAffiliateAccountDirectory } from "@/lib/affiliate-account-directory";
import { readAdminLastSignIns, type AdminLastSignIn } from "@/lib/admin-last-sign-in";
import { activeSubscriptionOrTrial } from "@/lib/metric-rules";
import { getSupabaseAdmin } from "@/lib/supabase";
import { updateMerchantBillingFromStripeSubscriptionInSupabase } from "@/lib/merchant-account-repository";
import { getStripeClient } from "@/lib/stripe";
import { getBillingDatesForEstablishment } from "@/lib/merchant-user-billing";
import { logSupportEvent } from "@/lib/support-log";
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
      readAllRows((offset,end) => supabase.from("merchants").select("id, workspace_id, billing_user_id, company_name, location_status, onboarding_completed, stripe_subscription_status, stripe_subscription_id, subscription_cancel_at_period_end, created_at", { count: "exact" }).order("id").range(offset,end)),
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
  constructor(message: string, readonly status: 400 | 404 | 409) {
    super(message);
    this.name = "AdminTrialExtensionError";
  }
}

export async function extendMerchantTrial(
  merchantId: string,
  daysToAdd: number,
  now = Date.now(),
) {
  if (
    !Number.isInteger(daysToAdd) ||
    daysToAdd < 1 ||
    daysToAdd > MAX_TRIAL_EXTENSION_DAYS
  ) {
    throw new AdminTrialExtensionError(
      `Saisissez un nombre entier de 1 à ${MAX_TRIAL_EXTENSION_DAYS} jours.`,
      400,
    );
  }

  const supabase = getSupabaseAdmin();
  const { data: merchant, error: readError } = await supabase
    .from("merchants")
    .select("id, billing_user_id, stripe_subscription_status, stripe_subscription_id, subscription_cancel_at_period_end")
    .eq("id", merchantId)
    .maybeSingle();

  if (readError) throw new Error("Lecture de la période d’essai impossible.");
  if (!merchant) throw new AdminTrialExtensionError("Compte marchand introuvable.", 404);
  if (!merchant.billing_user_id) {
    throw new AdminTrialExtensionError("Titulaire de facturation introuvable.", 409);
  }
  const billingDates = await getBillingDatesForEstablishment(merchantId);
  const currentTrialEnd = billingDates?.trial_end_date ?? null;
  if (!canExtendMerchantTrial(
    merchant.stripe_subscription_status,
    currentTrialEnd,
    merchant.subscription_cancel_at_period_end ?? false,
    merchant.stripe_subscription_id,
    now,
  )) {
    throw new AdminTrialExtensionError(
      "Cette période d’essai ne peut pas être prolongée depuis le pilotage. Vérifiez le statut de l’abonnement et rechargez la page.",
      409,
    );
  }

  const previousTrialEnd = currentTrialEnd;
  if (!previousTrialEnd) {
    throw new AdminTrialExtensionError("Date de fin d’essai introuvable.", 409);
  }
  const nextTrialEnd = getTrialExtensionDate(previousTrialEnd, daysToAdd, now);

  if (merchant.stripe_subscription_id) {
    const stripe = getStripeClient();
    const subscription = await stripe.subscriptions.retrieve(merchant.stripe_subscription_id);
    const stripeTrialEnd = subscription.trial_end
      ? new Date(subscription.trial_end * 1000).toISOString()
      : null;

    if (
      merchant.stripe_subscription_status !== "trialing" ||
      subscription.status !== "trialing" ||
      subscription.cancel_at_period_end ||
      !stripeTrialEnd ||
      Math.abs(Date.parse(stripeTrialEnd) - Date.parse(previousTrialEnd)) > 1_000
    ) {
      throw new AdminTrialExtensionError(
        "L’essai Stripe a changé ou n’est plus prolongeable. Rechargez le pilotage avant de réessayer.",
        409,
      );
    }

    const updatedSubscription = await stripe.subscriptions.update(merchant.stripe_subscription_id, {
      trial_end: Math.floor(Date.parse(nextTrialEnd) / 1_000),
      proration_behavior: "none",
    });
    try {
      await updateMerchantBillingFromStripeSubscriptionInSupabase(merchantId, updatedSubscription);
    } catch {
      logSupportEvent("error", "admin-trial-stripe-sync-failed", {
        merchantId,
        stripeSubscriptionId: merchant.stripe_subscription_id,
        trialEndDate: updatedSubscription.trial_end
          ? new Date(updatedSubscription.trial_end * 1_000).toISOString()
          : nextTrialEnd,
      });
      throw new AdminTrialExtensionError(
        "Stripe a accepté la prolongation, mais Okado n’a pas encore synchronisé la nouvelle échéance. Rechargez Pilotage avant toute nouvelle tentative.",
        409,
      );
    }

    return {
      merchantId,
      previousTrialEnd,
      trialEndDate: updatedSubscription.trial_end
        ? new Date(updatedSubscription.trial_end * 1_000).toISOString()
        : nextTrialEnd,
    };
  }

  if (merchant.stripe_subscription_status === "trialing") {
    throw new AdminTrialExtensionError(
      "L’abonnement d’essai Stripe est introuvable. Rechargez le pilotage avant de réessayer.",
      409,
    );
  }

  const { data: updatedBilling, error: updateError } = await supabase
    .from("merchant_user_billing")
    .update({ trial_end_date: nextTrialEnd })
    .eq("user_id", merchant.billing_user_id)
    .eq("trial_end_date", previousTrialEnd)
    .select("user_id,trial_end_date")
    .maybeSingle();

  if (updateError) throw new Error("La période d’essai n’a pas pu être prolongée.");
  if (!updatedBilling) {
    throw new AdminTrialExtensionError("Le statut d’abonnement a changé pendant l’opération. Rechargez la page avant de réessayer.", 409);
  }

  return {
    merchantId,
    previousTrialEnd,
    trialEndDate: updatedBilling.trial_end_date,
  };
}
