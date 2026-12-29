import { MerchantShell } from "@/components/merchant/merchant-shell";
import { LoyaltyPilotAdmin } from "@/components/merchant/loyalty-pilot-admin";
import type { Merchant } from "@/lib/types";
const merchant: Merchant = { id:"site-a",workspaceId:"demo",companyName:"Maison Douceur",logoText:"Maison Douceur",industry:"Beauté",createdAt:"2026-01-01T00:00:00Z",onboardingCompleted:true };
const user = { id:"admin-test",merchantId:"site-a",role:"owner" as const,firstName:"Camille",lastName:"Durand",email:"admin@example.test",password:"",createdAt:merchant.createdAt };
export function LoyaltyPilotAdminFixture() {
 return <MerchantShell merchant={merchant} user={user} locations={[{merchant,role:"owner"}]} activeLocationId={merchant.id} isSaasAdmin><LoyaltyPilotAdmin /></MerchantShell>;
}
