import { MerchantShell } from "@/components/merchant/merchant-shell";
import { LoyaltyProgramForm } from "@/components/merchant/loyalty-program-form";
import type { Merchant } from "@/lib/types";

const merchant: Merchant = { id: "site-a", workspaceId: "demo", companyName: "Maison Douceur", logoText: "Maison Douceur", industry: "Beauté", createdAt: "2026-01-01T00:00:00Z", onboardingCompleted: true };
const user = { id: "demo-user", merchantId: "site-a", role: "owner" as const, firstName: "Camille", lastName: "Durand", email: "camille@example.test", password: "", createdAt: merchant.createdAt };
export function LoyaltyFixture() {
  return <MerchantShell merchant={merchant} user={user} locations={[{ merchant, role: "owner" }]} activeLocationId={merchant.id} isSaasAdmin={false} loyaltyVisible loyaltyStatisticsVisible>
    <LoyaltyProgramForm currentLocationId="site-a" scopeId="00000000-0000-4000-8000-000000000022" locations={[{ id: "site-a", name: "Maison Douceur" }, { id: "site-b", name: "Maison Douceur — Centre" }]} initial={{ threshold: 10, reward: "", conditions: "", locationIds: ["site-a"] }} />
  </MerchantShell>;
}
