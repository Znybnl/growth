import { Suspense } from "react";
import CampaignsLoading from "@/app/(merchant)/campaigns/(list)/loading";
import { DelayedProof } from "../delayed-proof";
import { notFound } from "next/navigation";
import { CampaignList } from "@/components/merchant/campaign-list";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import type { CampaignListItem } from "@/lib/types";

const merchant = {
  id: "campaign-list-proof", companyName: "Établissement de test", logoText: "Démo",
  onboardingCompleted: true, createdAt: "2026-11-06T09:00:00Z",
};
const campaigns: CampaignListItem[] = [
  { id: "wheel", title: "Roue de bienvenue", subtitle: "Lots de démonstration", gameType: "wheel", isActive: true, games: 12345678, wins: 4, redeemed: 2 },
  { id: "scratch", title: "Ticket du samedi au nom volontairement très long", subtitle: "Une surprise fictive à gagner", gameType: "scratch", isActive: false, games: 4, wins: 0, redeemed: 0 },
  ...Array.from({ length: 38 }, (_, index) => ({
    id: `campaign-${index + 3}`,
    title: index === 0
      ? "Cadeaux exceptionnels pour les clients de l'Atelier Camélia — été 2026"
      : index === 1
        ? "IntergénérationnellesRecommandationsExceptionnelles"
        : `Jeu de démonstration ${String(index + 3).padStart(2, "0")}`,
    subtitle: index === 0
      ? "Participez à notre animation estivale pour découvrir des surprises préparées par l’équipe de l’Atelier Camélia à Saint‑Émilion"
      : "Une campagne fictive pour le contrôle des longues listes",
    gameType: index % 2 ? "wheel" as const : "scratch" as const,
    isActive: index % 3 !== 1,
    games: index * 23,
    wins: index % 5,
    redeemed: index % 3,
  })),
];

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; type?: string; page?: string; empty?: string; slow?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const params = await searchParams;
  const content = <CampaignList campaigns={params.empty === "1" ? [] : campaigns}
    params={params} action="/dev/campaign-list-proof" />;

  return (
    <MerchantShell merchant={merchant}
      user={{ id: "campaign-list-user", merchantId: merchant.id, firstName: "Camille", lastName: "Test",
        email: "campaign-list@example.test", password: "", createdAt: merchant.createdAt }}
      locations={[{ merchant, role: "owner" }]} activeLocationId={merchant.id} isSaasAdmin={false} syntheticOnly>
      {params.slow === "1" ? (
        <Suspense fallback={<CampaignsLoading />}><DelayedProof>{content}</DelayedProof></Suspense>
      ) : content}
    </MerchantShell>
  );
}
