import { notFound } from "next/navigation";
import { BillingSubscriptionCard } from "@/components/merchant/billing-subscription-card";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import type { Merchant, MerchantUser } from "@/lib/types";

const trialEndDate = new Date(Date.now() + 20 * 86400000).toISOString();
const merchant: Merchant = {
  id: "billing-site", workspaceId: "billing-workspace", companyName: "Atelier de test",
  logoText: "Atelier de test", industry: "", createdAt: "2026-01-01T00:00:00Z", onboardingCompleted: true,
  trialEndDate,
};
const user: MerchantUser = {
  id: "billing-user", merchantId: merchant.id, role: "owner", firstName: "Camille",
  lastName: "Test", email: "billing@example.test", password: "", createdAt: merchant.createdAt,
};

export default function BillingOffersProof() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <MerchantShell
      merchant={merchant}
      user={user}
      locations={[{ merchant, role: "owner" }]}
      activeLocationId={merchant.id}
      isSaasAdmin={false}
    >
      <BillingSubscriptionCard multicurrency billing={{
        isSubscribed: false, isTrialActive: true, isPastDue: false,
        isBillingLocked: false, daysLeftInTrial: 20, subscriptionCancelAtPeriodEnd: false,
        hasPaymentMethodOnFile: false, trialEndDate,
      }} />
    </MerchantShell>
  );
}
