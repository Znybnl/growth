import { MerchantShell } from "@/components/merchant/merchant-shell";
import { LoyaltyDashboardView } from "@/components/merchant/loyalty-dashboard";
import { LoyaltyStatisticsEmpty } from "@/components/merchant/loyalty-statistics-empty";
import type { Merchant } from "@/lib/types";
const merchant: Merchant = { id: "site-a", workspaceId: "demo", companyName: "Maison Douceur", logoText: "Maison Douceur", industry: "Beauté", createdAt: "2026-01-01T00:00:00Z", onboardingCompleted: true };
const user = { id: "demo-user", merchantId: "site-a", role: "owner" as const, firstName: "Camille", lastName: "Durand", email: "camille@example.test", password: "", createdAt: merchant.createdAt };
export function LoyaltyStatisticsFixture({ empty = false }: { empty?: boolean }) {
  return <MerchantShell merchant={merchant} user={user} locations={[{ merchant, role: "owner" }]} activeLocationId={merchant.id} isSaasAdmin={false} loyaltyVisible loyaltyStatisticsVisible>{empty ? <LoyaltyStatisticsEmpty canConfigure /> : <LoyaltyDashboardView />}</MerchantShell>;
}
