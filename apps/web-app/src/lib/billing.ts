import type { Merchant, MerchantBillingSummary, MerchantSubscriptionStatus } from "@/lib/types";

const ACTIVE_SUBSCRIPTION_STATUSES: MerchantSubscriptionStatus[] = ["active", "trialing"];
const WARNING_SUBSCRIPTION_STATUSES: MerchantSubscriptionStatus[] = ["past_due", "unpaid"];
export const CAMPAIGN_PUBLIC_BILLING_LOCKED_MESSAGE =
  "Votre essai est terminé. Activez votre abonnement pour réouvrir le jeu.";

export function daysUntilTrialEnd(endDate: string, now = new Date()) {
  const remaining = Date.parse(endDate) - now.getTime();
  return Number.isFinite(remaining) ? Math.max(0, Math.ceil(remaining / 86_400_000)) : 0;
}

export function getMerchantBillingSummary(
  merchant: Pick<
    Merchant,
    | "trialStartDate"
    | "trialEndDate"
    | "stripeCustomerId"
    | "stripeSubscriptionId"
    | "stripeSubscriptionStatus"
    | "subscriptionCurrentPeriodEnd"
    | "subscriptionCancelAtPeriodEnd"
  > & Pick<Merchant, "stripeScheduledCancelAt" | "stripeSyncedAt" | "stripeCollectionPaused" | "stripePaymentMethodPresent" | "stripeLatestInvoiceStatus" | "stripeLatestPaymentStatus" | "stripeLatestInvoiceCurrency" | "stripeLatestInvoiceExcludingTax" | "stripeLatestInvoiceTax" | "stripeLatestInvoiceTotal" | "stripeLatestInvoicePaid" | "stripeLastPaidInvoiceAt">,
  now = new Date(),
): MerchantBillingSummary {
  const trialEndDate = merchant.trialEndDate;
  const subscriptionStatus = merchant.stripeSubscriptionStatus;
  const isTrialActive = Boolean((trialEndDate && new Date(trialEndDate).getTime() >= now.getTime()) ||
    (subscriptionStatus === "trialing" && !trialEndDate));
  const isSubscribed = Boolean(
    subscriptionStatus === "active",
  );
  const isPastDue = Boolean(
    subscriptionStatus && WARNING_SUBSCRIPTION_STATUSES.includes(subscriptionStatus),
  );
  const hasPaymentMethodOnFile = merchant.stripePaymentMethodPresent;
  const nextBillingDate =
    (isTrialActive ? merchant.trialEndDate : undefined) ?? merchant.subscriptionCurrentPeriodEnd;

  return {
    trialStartDate: merchant.trialStartDate,
    trialEndDate: merchant.trialEndDate,
    subscriptionStatus,
    subscriptionCurrentPeriodEnd: merchant.subscriptionCurrentPeriodEnd,
    subscriptionCancelAtPeriodEnd: merchant.subscriptionCancelAtPeriodEnd ?? false,
    stripeCustomerId: merchant.stripeCustomerId,
    stripeSubscriptionId: merchant.stripeSubscriptionId,
    hasPaymentMethodOnFile,
    stripeScheduledCancelAt: merchant.stripeScheduledCancelAt,
    stripeSyncedAt: merchant.stripeSyncedAt, stripeCollectionPaused: merchant.stripeCollectionPaused,
    stripeLatestPaymentStatus: merchant.stripeLatestPaymentStatus,
    stripeLatestInvoiceStatus: merchant.stripeLatestInvoiceStatus, stripeLatestInvoiceCurrency: merchant.stripeLatestInvoiceCurrency,
    stripeLatestInvoiceExcludingTax: merchant.stripeLatestInvoiceExcludingTax, stripeLatestInvoiceTax: merchant.stripeLatestInvoiceTax,
    stripeLatestInvoiceTotal: merchant.stripeLatestInvoiceTotal, stripeLatestInvoicePaid: merchant.stripeLatestInvoicePaid,
    stripeLastPaidInvoiceAt: merchant.stripeLastPaidInvoiceAt,
    isTrialActive,
    isSubscribed,
    isPastDue,
    isBillingLocked: !isTrialActive && !(subscriptionStatus && ACTIVE_SUBSCRIPTION_STATUSES.includes(subscriptionStatus)),
    daysLeftInTrial: trialEndDate ? daysUntilTrialEnd(trialEndDate, now) : 0,
    nextBillingDate,
  };
}

export function assertMerchantBillingAccess(
  merchant: Pick<
    Merchant,
    | "trialStartDate"
    | "trialEndDate"
    | "stripeCustomerId"
    | "stripeSubscriptionId"
    | "stripeSubscriptionStatus"
    | "subscriptionCurrentPeriodEnd"
    | "subscriptionCancelAtPeriodEnd"
  >,
  feature: "campaign_public" | "csv_export",
) {
  const summary = getMerchantBillingSummary(merchant);

  if (!summary.isBillingLocked) {
    return summary;
  }

  if (feature === "campaign_public") {
    throw new Error(CAMPAIGN_PUBLIC_BILLING_LOCKED_MESSAGE);
  }

  throw new Error("Votre essai est terminé. Activez votre abonnement pour exporter vos saisies.");
}
