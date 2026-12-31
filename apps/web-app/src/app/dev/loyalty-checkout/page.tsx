import { notFound } from "next/navigation";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import { LoyaltyCheckout } from "@/components/merchant/loyalty-checkout";
import { CashierScreen } from "@/components/merchant/cashier-screen";
import type { Merchant } from "@/lib/types";
const merchant: Merchant = { id: "site-a", workspaceId: "demo", companyName: "Maison Douceur", logoText: "Maison Douceur", industry: "Beauté", createdAt: "2026-01-01T00:00:00Z", onboardingCompleted: true, stripeSubscriptionStatus: "active" };
const user = { id: "demo-user", merchantId: "site-a", role: "cashier" as const, firstName: "Camille", lastName: "Durand", email: "camille@example.test", password: "", createdAt: merchant.createdAt };
export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { view } = await searchParams;
  return (
    <MerchantShell merchant={merchant} user={user} locations={[{ merchant, role: "cashier" }]} activeLocationId={merchant.id} isSaasAdmin={false}>
      {view === "withdrawal" ? <CashierScreen showLoyalty /> : <LoyaltyCheckout />}
    </MerchantShell>
  );
}
