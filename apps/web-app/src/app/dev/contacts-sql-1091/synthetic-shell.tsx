import Link from "next/link";
import type { ReactNode } from "react";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import { Button } from "@/components/ui/button";
import type { Merchant } from "@/lib/types";
import { SyntheticNavigationGuard } from "./synthetic-navigation-guard";

export function SyntheticShell({children}:{children:ReactNode}) {
  const merchant:Merchant={id:"site-demo",workspaceId:"demo",companyName:"Maison Démo",logoText:"Maison Démo",industry:"Commerce",
    createdAt:"2026-01-01T00:00:00Z",onboardingCompleted:true,stripeSubscriptionStatus:"active",subscriptionCurrentPeriodEnd:"2099-01-01T00:00:00Z"};
  const user={id:"owner-demo",merchantId:merchant.id,role:"owner" as const,firstName:"Camille",lastName:"Démo",email:"fixture@example.test",password:"",createdAt:merchant.createdAt};
  return <MerchantShell merchant={merchant} user={user} locations={[{merchant,role:"owner"}]} activeLocationId={merchant.id} isSaasAdmin={false} contactsVisible syntheticOnly syntheticContactsNavigation={{listPath:"/dev/contacts-sql-1091",returnFrom:"/dev/contacts-sql-1091/ailleurs"}}>
    <SyntheticNavigationGuard />
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="rounded-md bg-purple-haze px-2.5 py-1 text-xs font-medium text-primary">Données fictives</span>
      <Link href="/dev/contacts-sql-1091/ailleurs" className="text-sm text-primary" prefetch={false}>Résultats de recette</Link>
      <form action="/dev/contacts-sql-1091/reset" method="post">
        <button type="submit" className="rounded-[4px] px-2 py-1 text-ash hover:text-primary">Réinitialiser mes données fictives</button>
      </form>
    </div>
    <details className="mb-4 text-sm">
      <summary className="cursor-pointer text-ash">Actions de recette</summary>
      <form className="mt-2 flex flex-wrap gap-2" method="post" action="/dev/contacts-sql-1091/activity">
        <Button type="submit" size="sm" name="action" value="game">Enregistrer une participation fictive</Button>
        <Button type="submit" size="sm" name="action" value="stamp">Ajouter un tampon fictif à Camille</Button>
        <Button type="submit" size="sm" name="action" value="restrict">Restreindre la carte fictive de Louise</Button>
        <Button type="submit" size="sm" name="action" value="pause">Simuler une couverture historique manquante</Button>
      </form>
    </details>
    {children}
  </MerchantShell>;
}
