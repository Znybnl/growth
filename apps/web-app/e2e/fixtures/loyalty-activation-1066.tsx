import { MerchantShell } from "@/components/merchant/merchant-shell";
import { LoyaltyProgramForm } from "@/components/merchant/loyalty-program-form";
import type { Merchant } from "@/lib/types";
const merchant: Merchant={id:"site-a",workspaceId:"demo",companyName:"Maison Douceur",logoText:"Maison Douceur",industry:"Beauté",createdAt:"2026-01-01T00:00:00Z",onboardingCompleted:true};
const user={id:"demo-user",merchantId:"site-a",role:"owner" as const,firstName:"Camille",lastName:"Durand",email:"camille@example.test",password:"",createdAt:merchant.createdAt};
export function LoyaltyActivationFixture({active,multiple=false,googleWalletLogoMissing=false}:{active:boolean;multiple?:boolean;googleWalletLogoMissing?:boolean}) {
 const id = "00000000-0000-4000-8000-000000000001";
 const programs = [{ id, reward: "Un café offert", active }];
 if (multiple) programs.push({ id: "00000000-0000-4000-8000-000000000002", reward: "Un thé offert", active: false });
 return <MerchantShell merchant={merchant} user={user} locations={[{merchant,role:"owner"}]} activeLocationId={merchant.id} isSaasAdmin={false} loyaltyVisible loyaltyStatisticsVisible>
  <LoyaltyProgramForm programId={id} programs={programs} active={active} googleWalletLogoMissing={googleWalletLogoMissing} currentLocationId="site-a" scopeId="00000000-0000-4000-8000-000000000022" locations={[{id:"site-a",name:"Maison Douceur"}]} initial={{threshold:3,reward:"Un café offert",conditions:"Sur place",locationIds:["site-a"]}} />
 </MerchantShell>;
}
