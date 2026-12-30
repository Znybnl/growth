import type { ReactNode } from "react";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import type { Merchant } from "@/lib/types";
import { SyntheticNavigationGuard } from "./synthetic-navigation-guard";

export function SyntheticShell({children}:{children:ReactNode}) {
  const merchant:Merchant={id:"site-demo",workspaceId:"demo",companyName:"Maison Démo",logoText:"Maison Démo",industry:"Commerce",createdAt:"2026-01-01T00:00:00Z",onboardingCompleted:true};
  const user={id:"owner-demo",merchantId:merchant.id,role:"owner" as const,firstName:"Camille",lastName:"Démo",email:"fixture@example.test",password:"",createdAt:merchant.createdAt};
  return <MerchantShell merchant={merchant} user={user} locations={[{merchant,role:"owner"}]} activeLocationId={merchant.id} isSaasAdmin={false} contactsVisible syntheticOnly><SyntheticNavigationGuard /><div className="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm"><p>Recette locale sur données fictives dans une base PGlite temporaire, sans connexion à Supabase. Les contacts de jeu et les ajouts manuels utilisent la projection dans la liste. La fiche et l’export conservent leur lecture habituelle.</p><form action="/dev/contacts-sql-1091/reset" method="post" className="mt-2"><button type="submit" className="rounded border border-primary px-3 py-1 font-medium text-primary">Réinitialiser mes données fictives</button></form></div>{children}</MerchantShell>;
}
