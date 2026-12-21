import { notFound } from "next/navigation";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import { LoyaltyCheckout } from "@/components/merchant/loyalty-checkout";
import type { Merchant } from "@/lib/types";
const merchant: Merchant = { id: "site-a", workspaceId: "demo", companyName: "Maison Douceur", logoText: "Maison Douceur", industry: "Beauté", createdAt: "2026-01-01T00:00:00Z", onboardingCompleted: true, stripeSubscriptionStatus: "active" };
const user = { id: "demo-user", merchantId: "site-a", role: "cashier" as const, firstName: "Camille", lastName: "Durand", email: "camille@example.test", password: "", createdAt: merchant.createdAt };
export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <MerchantShell merchant={merchant} user={user} locations={[{ merchant, role: "cashier" }]} activeLocationId={merchant.id} isSaasAdmin={false}><LoyaltyCheckout /></MerchantShell>;
}
