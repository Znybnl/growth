import { LoadingSkeleton, PageHeader, SectionCard } from "@/components/ui/workspace";

export function LoyaltyLoading({ statistics = false }: { statistics?: boolean }) {
  return <div className="space-y-6 font-inter" role="status" aria-label={statistics ? "Chargement des statistiques de fidélité" : "Chargement de la fidélité"}>
    <PageHeader title={statistics ? "Statistiques de fidélité" : "Fidélité"} description={statistics ? "Suivez l’activité de votre programme et les clients qui y participent." : "Configurez votre programme et choisissez les établissements participants."} />
    {statistics ? <>
      <SectionCard><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map(i => <LoadingSkeleton key={i} className="h-12" />)}</div></SectionCard>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map(i => <LoadingSkeleton key={i} className="h-28 rounded-2xl" />)}</div>
      <LoadingSkeleton className="h-80 rounded-2xl" />
    </> : <div className="grid gap-6 xl:grid-cols-2">
      <SectionCard className="space-y-5"><LoadingSkeleton className="h-7 w-48" />{[1, 2, 3, 4].map(i => <LoadingSkeleton key={i} className="h-14" />)}</SectionCard>
      <SectionCard className="space-y-4"><LoadingSkeleton className="h-7 w-40" /><LoadingSkeleton className="h-48 rounded-2xl" /></SectionCard>
    </div>}
  </div>;
}
