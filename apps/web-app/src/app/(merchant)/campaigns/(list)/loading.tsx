import { CampaignListHeader } from "@/components/merchant/campaign-list-header";
import { DataSkeletonStatus } from "@/components/merchant/merchant-data-skeleton";
import { LoadingSkeleton } from "@/components/ui/workspace";
import styles from "@/components/merchant/campaign-list.module.css";

export default function CampaignsLoading() {
  return (
    <div className="space-y-6">
      <CampaignListHeader counts={<LoadingSkeleton className="h-4 w-28 motion-reduce:animate-none" />} />
      <DataSkeletonStatus label="Chargement des jeux…">
        <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
          <div className="flex gap-2 sm:hidden">
            <LoadingSkeleton className="h-11 w-14" />
            <LoadingSkeleton className="h-11 w-20" />
            <LoadingSkeleton className="h-11 w-24" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <LoadingSkeleton className="h-5 w-28" />
            <LoadingSkeleton className="h-11 w-full" />
          </div>
          <div className="flex items-end gap-2">
            <div className="hidden space-y-1 sm:block">
              <LoadingSkeleton className="h-5 w-12" />
              <LoadingSkeleton className="h-11 w-28" />
            </div>
            <LoadingSkeleton className="h-11 w-20" />
          </div>
        </div>
        <div className={styles.section}>
          <div className={styles.header}>
            <div className={`okado-table-header ${styles.row}`}>
              {Array.from({ length: 6 }, (_, index) => (
                <LoadingSkeleton key={index} className="h-3 w-16 max-w-full" />
              ))}
            </div>
          </div>
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className={`okado-table-row ${styles.row}`}>
              <div className={styles.identity}>
                <div className={styles.identityMain}>
                  <LoadingSkeleton className={`${styles.statusBadge} h-5 w-12`} />
                  <LoadingSkeleton className={`${styles.title} h-5 w-36 max-w-full`} />
                </div>
                <LoadingSkeleton className="h-4 w-24 max-w-full" />
              </div>
              <LoadingSkeleton className={`${styles.metric} h-4 w-12`} />
              <LoadingSkeleton className={`${styles.metric} h-4 w-12`} />
              <LoadingSkeleton className={`${styles.secondaryMetric} h-4 w-12`} />
              <LoadingSkeleton className={`${styles.consumption} h-4 w-12`} />
              <div className={styles.actions}>
                <LoadingSkeleton className="h-8 w-20" />
                <LoadingSkeleton className="h-8 w-16" />
                <LoadingSkeleton className="size-8" />
              </div>
            </div>
          ))}
        </div>
      </DataSkeletonStatus>
    </div>
  );
}
