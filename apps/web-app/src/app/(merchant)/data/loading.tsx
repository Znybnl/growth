import { DataSkeletonStatus, MetricSkeletons } from "@/components/merchant/merchant-data-skeleton";
import { ResultsDetailsSkeleton } from "@/components/merchant/results-skeleton";
import { LoadingSkeleton, PageHeader } from "@/components/ui/workspace";

export default function DataLoading() {
  return (
    <div className="space-y-6">
      <section className="px-1 py-1">
        <PageHeader
          title="Résultats"
          description="Suivez les performances de vos jeux, vos contacts et vos gains."
          className="[&_.okado-page-title]:mt-0"
          actions={<LoadingSkeleton className="h-11 w-36" />}
        />
        <LoadingSkeleton className="mt-4 h-12 w-full max-w-2xl" />
        <LoadingSkeleton className="mt-3 h-10 w-44 max-w-full" />
      </section>
      <DataSkeletonStatus label="Chargement des indicateurs de résultats…">
        <LoadingSkeleton className="mb-4 h-6 w-48 max-w-full" />
        <MetricSkeletons count={6} className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3 md:gap-x-5 xl:grid-cols-6 [&>div]:min-h-[88px] [&>div]:!p-3" />
      </DataSkeletonStatus>
      <ResultsDetailsSkeleton />
    </div>
  );
}
