import { DataSkeletonStatus, MetricSkeletons, SkeletonPanel } from "@/components/merchant/merchant-data-skeleton";
import { LoadingSkeleton, PageHeader } from "@/components/ui/workspace";

export const loyaltyTitle = "Fidélité";
export const loyaltyDescription = "Gérez votre programme et partagez la carte avec vos clients.";
export const loyaltyStatisticsTitle = "Statistiques de fidélité";
export const loyaltyStatisticsDescription = "Suivez l’activité de votre programme et les clients qui y participent.";

export function LoyaltyPageSkeleton({ statistics = false, immediate = false }: { statistics?: boolean; immediate?: boolean }) {
  return <div data-loyalty-preview={immediate ? "" : undefined} className="okado-loyalty-page okado-loyalty-loading space-y-6 font-inter">
    <PageHeader title={statistics ? loyaltyStatisticsTitle : loyaltyTitle}
      description={statistics ? loyaltyStatisticsDescription : loyaltyDescription}
      actions={statistics ? undefined : <LoadingSkeleton className="h-11 w-44" />} />
    <DataSkeletonStatus label={statistics ? "Chargement des statistiques de fidélité…" : "Chargement du programme de fidélité…"}>
      {statistics ? <>
        <SkeletonPanel>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => <LoadingSkeleton key={index} className="h-10 w-full" />)}
          </div>
        </SkeletonPanel>
        <MetricSkeletons count={4} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" />
        <SkeletonPanel><LoadingSkeleton className="h-64 w-full" /></SkeletonPanel>
      </> : <>
        <div className="space-y-2 border-t border-fog pt-5">
          <LoadingSkeleton className="h-12 w-48 max-w-full" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,51fr)_minmax(0,49fr)]">
            <SkeletonPanel><LoadingSkeleton className="aspect-[500/266] w-full max-w-[500px]" /></SkeletonPanel>
            <SkeletonPanel><LoadingSkeleton className="h-64 w-full sm:h-72" /></SkeletonPanel>
          </div>
        </div>
        <SkeletonPanel><LoadingSkeleton className="h-28 w-full" /></SkeletonPanel>
      </>}
    </DataSkeletonStatus>
  </div>;
}
