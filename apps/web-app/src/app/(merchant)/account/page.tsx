import { measureServerStage } from "@/lib/server-performance";
import { AccountSettingsForm } from "@/components/merchant/account-settings-form";
import { Settings2 } from "lucide-react";
import { PageHeader } from "@/components/ui/workspace";
import { requireAuthenticatedSession } from "@/lib/auth";
import { getStripeBillingTarget } from "@/lib/merchant-user-billing";
import { getSupabaseMerchantProfile, syncMerchantBillingFromStripeCustomerIdInSupabase } from "@/lib/merchant-account-repository";
import { getMerchantBillingSummary } from "@/lib/billing";
import { getMerchantRedemptionPinStates } from "@/lib/store";
import { isStripeMulticurrencyEnabled } from "@/lib/stripe";

type AccountPageProps = {
  searchParams?: Promise<{
    billing?: string;
  }>;
};

export default async function AccountPage(props: Parameters<typeof AccountPageContent>[0]) {
  return measureServerStage("page.account", () => AccountPageContent(props));
}

async function AccountPageContent({ searchParams }: AccountPageProps) {
  const session = await requireAuthenticatedSession();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  let merchant = session.merchant;
  const paymentReturn = resolvedSearchParams?.billing === "success";
  try {
    const target = await getStripeBillingTarget(merchant.id);
    if (paymentReturn && target.stripe_customer_id) await syncMerchantBillingFromStripeCustomerIdInSupabase(target.stripe_customer_id);
    const profile = await getSupabaseMerchantProfile(target.id);
    if (profile) merchant = {
      ...merchant, stripeCustomerId:profile.stripeCustomerId, stripeSubscriptionId:profile.stripeSubscriptionId,
      stripeSubscriptionStatus:profile.stripeSubscriptionStatus, subscriptionCancelAtPeriodEnd:profile.subscriptionCancelAtPeriodEnd,
      trialStartDate:profile.trialStartDate, trialEndDate:profile.trialEndDate,
      subscriptionCurrentPeriodEnd:profile.subscriptionCurrentPeriodEnd,
      stripeScheduledCancelAt:profile.stripeScheduledCancelAt, stripeSyncedAt:profile.stripeSyncedAt,
      stripeCollectionPaused:profile.stripeCollectionPaused, stripePaymentMethodPresent:profile.stripePaymentMethodPresent,
      stripeLatestPaymentStatus:profile.stripeLatestPaymentStatus, stripeLatestInvoiceStatus:profile.stripeLatestInvoiceStatus,
      stripeLatestInvoiceCurrency:profile.stripeLatestInvoiceCurrency, stripeLatestInvoiceExcludingTax:profile.stripeLatestInvoiceExcludingTax,
      stripeLatestInvoiceTax:profile.stripeLatestInvoiceTax, stripeLatestInvoiceTotal:profile.stripeLatestInvoiceTotal,
      stripeLatestInvoicePaid:profile.stripeLatestInvoicePaid, stripeLastPaidInvoiceAt:profile.stripeLastPaidInvoiceAt,
    };
  } catch { console.error("Stripe billing information unavailable on account page"); }
  const billing = getMerchantBillingSummary(merchant);
  const redemptionPinStates = await getMerchantRedemptionPinStates([merchant.id]).catch(() => ({}));
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Compte marchand"
        title="Mon compte"
        description="Profil, abonnement et réglages de l’établissement sélectionné."
        icon={<Settings2 className="h-5 w-5" />}
      />
      <AccountSettingsForm
        merchant={merchant}
        user={session.user}
        locations={session.locations}
        redemptionPinStates={redemptionPinStates}
        billing={billing}
        multicurrencyBilling={isStripeMulticurrencyEnabled()}
        paymentReturn={paymentReturn}
      />
    </div>
  );
}
