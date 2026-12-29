import Link from "next/link";
import { PageHeader, SectionCard } from "@/components/ui/workspace";

export function LoyaltyStatisticsEmpty() {
  return <div className="space-y-6 font-inter">
    <PageHeader title="Statistiques de fidélité" description="Suivez l’activité de votre programme et les clients qui y participent." />
    <SectionCard className="space-y-3"><h2 className="okado-section-title">Créez votre programme de fidélité</h2>
      <p className="text-sm text-ash">Vos statistiques apparaîtront ici lorsque votre programme sera créé.</p>
      <Link href="/loyalty" className="okado-secondary-action inline-flex px-4 py-2 text-sm">Créer mon programme</Link>
    </SectionCard>
  </div>;
}
