import { MerchantShell } from "@/components/merchant/merchant-shell";
import { LoyaltyProgramForm } from "@/components/merchant/loyalty-program-form";
import type { Merchant } from "@/lib/types";

const merchant: Merchant = { id: "site-a", workspaceId: "demo", companyName: "Maison Douceur", logoText: "Maison Douceur", industry: "Beauté", createdAt: "2026-01-01T00:00:00Z", onboardingCompleted: true };
const otherMerchant = { ...merchant, id: "site-b", companyName: "Maison Douceur — Centre" };
const user = { id: "demo-user", merchantId: "site-a", role: "owner" as const, firstName: "Camille", lastName: "Durand", email: "camille@example.test", password: "", createdAt: merchant.createdAt };
export function LoyaltyFixture({ activeLocationId }: { activeLocationId?: string }) {
  const active = activeLocationId === otherMerchant.id ? otherMerchant : merchant;
  const sites = [merchant, otherMerchant];
  return <MerchantShell merchant={active} user={user} locations={(activeLocationId ? sites : [merchant]).map(site => ({ merchant: site, role: "owner" }))} activeLocationId={active.id} isSaasAdmin={false} loyaltyVisible>
    <LoyaltyProgramForm currentLocationId={active.id} scopeId="00000000-0000-4000-8000-000000000022" locations={sites.map(site => ({ id: site.id, name: site.companyName }))} initial={{ threshold: 10, reward: "", conditions: "", locationIds: [active.id] }} />
  </MerchantShell>;
}
