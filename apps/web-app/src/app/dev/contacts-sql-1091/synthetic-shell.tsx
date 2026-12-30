import type { ReactNode } from "react";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import type { Merchant } from "@/lib/types";
import { SyntheticNavigationGuard } from "./synthetic-navigation-guard";

export function SyntheticShell({children}:{children:ReactNode}) {
  const merchant:Merchant={id:"site-demo",workspaceId:"demo",companyName:"Maison Démo",logoText:"Maison Démo",industry:"Commerce",createdAt:"2026-01-01T00:00:00Z",onboardingCompleted:true};
  const user={id:"owner-demo",merchantId:merchant.id,role:"owner" as const,firstName:"Camille",lastName:"Démo",email:"fixture@example.test",password:"",createdAt:merchant.createdAt};
  return <MerchantShell merchant={merchant} user={user} locations={[{merchant,role:"owner"}]} activeLocationId={merchant.id} isSaasAdmin={false} contactsVisible syntheticOnly>
    <SyntheticNavigationGuard />
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="rounded-md bg-purple-haze px-2.5 py-1 text-xs font-medium text-primary">Données fictives</span>
      <form action="/dev/contacts-sql-1091/reset" method="post">
        <button type="submit" className="rounded-[4px] px-2 py-1 text-ash hover:text-primary">Réinitialiser mes données fictives</button>
      </form>
    </div>
    {children}
  </MerchantShell>;
}
