import { DataSkeletonStatus, SkeletonPanel, SkeletonRows } from "@/components/merchant/merchant-data-skeleton";
import { LoadingSkeleton } from "@/components/ui/workspace";

export function ResultsDetailsSkeleton() {
  return (
    <DataSkeletonStatus label="Chargement des contacts et des résultats…">
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {[0, 1].map((index) => (
          <SkeletonPanel key={index}>
            <LoadingSkeleton className="h-40 w-full sm:h-44" />
          </SkeletonPanel>
        ))}
      </div>
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <SkeletonPanel><SkeletonRows /></SkeletonPanel>
        <SkeletonPanel><SkeletonRows /></SkeletonPanel>
      </div>
      <SkeletonPanel><SkeletonRows /></SkeletonPanel>
      <div id="results-contacts">
        <SkeletonPanel><SkeletonRows count={4} /></SkeletonPanel>
      </div>
      <SkeletonPanel><SkeletonRows /></SkeletonPanel>
    </DataSkeletonStatus>
  );
}

export function ResultsContactsSkeleton() {
  return (
    <DataSkeletonStatus label="Chargement des contacts et des e-mails…">
      <SkeletonRows count={4} />
    </DataSkeletonStatus>
  );
}

export function ResultsTimelineSkeleton() {
  return (
    <DataSkeletonStatus label="Chargement de la chronologie…">
      <SkeletonPanel><SkeletonRows /></SkeletonPanel>
    </DataSkeletonStatus>
  );
}
