import Link from "next/link";
import { loyaltyStatisticsDescription, loyaltyStatisticsTitle } from "@/components/merchant/loyalty-page-skeleton";
import { PageHeader, SectionCard } from "@/components/ui/workspace";

export function LoyaltyStatisticsEmpty({ canConfigure }: { canConfigure: boolean }) {
  return <div className="okado-loyalty-page space-y-6 font-inter">
    <PageHeader title={loyaltyStatisticsTitle} description={loyaltyStatisticsDescription} />
    <SectionCard className="space-y-3"><h2 className="okado-section-title">{canConfigure ? "Créez votre programme de fidélité" : "Aucun programme de fidélité"}</h2>
      <p className="text-sm text-ash">Vos statistiques apparaîtront ici lorsque votre programme sera créé.</p>
      {canConfigure && <Link href="/loyalty?new=1" prefetch={false} className="okado-secondary-action inline-flex px-4 py-2 text-sm">Créer mon programme</Link>}
    </SectionCard>
  </div>;
}
