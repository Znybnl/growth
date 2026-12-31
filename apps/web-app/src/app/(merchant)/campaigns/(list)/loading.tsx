import { CampaignListHeader } from "@/components/merchant/campaign-list-header";
import { DataSkeletonStatus } from "@/components/merchant/merchant-data-skeleton";
import { LoadingSkeleton, SectionCard } from "@/components/ui/workspace";
import styles from "@/components/merchant/campaign-list.module.css";

export default function CampaignsLoading() {
  return (
    <div className={styles.page}>
      <CampaignListHeader />
      <DataSkeletonStatus label="Chargement des jeux…">
        <SectionCard className={styles.section}>
          <div className={styles.statusTabs}>
            <LoadingSkeleton className="my-4 h-4 w-24" />
            <LoadingSkeleton className="my-4 h-4 w-16" />
            <LoadingSkeleton className="my-4 h-4 w-20" />
          </div>
          <div className={styles.toolbar}>
            <LoadingSkeleton className="h-11 flex-[1_1_15rem]" />
            <LoadingSkeleton className="h-11 w-44" />
          </div>
          <div className={styles.header}>
            <div className={styles.row}>
              {Array.from({ length: 7 }, (_, index) => (
                <LoadingSkeleton key={index} className="my-1 h-3 w-16 max-w-full" />
              ))}
            </div>
          </div>
          <div className={styles.body}>
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className={styles.row}>
                <div className={styles.identity}>
                  <LoadingSkeleton className="h-5 w-36 max-w-full" />
                  <LoadingSkeleton className="mt-1 h-4 w-24 max-w-full" />
                </div>
                <LoadingSkeleton className={`${styles.status} h-5 w-12`} />
                {Array.from({ length: 4 }, (_, metric) => (
                  <LoadingSkeleton key={metric} className={`${styles.metric} h-4 w-12 max-w-full`} />
                ))}
                <div className={styles.actions}>
                  <LoadingSkeleton className="h-8 w-20" />
                  <LoadingSkeleton className="h-8 w-16" />
                  <LoadingSkeleton className="size-8" />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </DataSkeletonStatus>
    </div>
  );
}
