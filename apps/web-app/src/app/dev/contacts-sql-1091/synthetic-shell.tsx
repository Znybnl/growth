import type { ReactNode } from "react";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import type { Merchant } from "@/lib/types";
import { SyntheticNavigationGuard } from "./synthetic-navigation-guard";

export function SyntheticShell({children}:{children:ReactNode}) {
  const merchant:Merchant={id:"site-demo",workspaceId:"demo",companyName:"Maison Démo",logoText:"Maison Démo",industry:"Commerce",createdAt:"2026-01-01T00:00:00Z",onboardingCompleted:true};
  const user={id:"owner-demo",merchantId:merchant.id,role:"owner" as const,firstName:"Camille",lastName:"Démo",email:"fixture@example.test",password:"",createdAt:merchant.createdAt};
  return <MerchantShell merchant={merchant} user={user} locations={[{merchant,role:"owner"}]} activeLocationId={merchant.id} isSaasAdmin={false} contactsVisible syntheticOnly><SyntheticNavigationGuard /><div className="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm">Recette locale sur données fictives : aucune connexion à Supabase. Lecture SQL dynamique dans une base PGlite temporaire, sans projection cible. Seul le parcours Contacts est actif ; les ajouts persistent au rechargement pendant cette session locale.</div>{children}</MerchantShell>;
}
