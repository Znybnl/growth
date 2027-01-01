import { PageHeader } from "@/components/ui/workspace";
import { DashboardHeader } from "@/components/merchant/dashboard-header";
import { DashboardOperationalAlerts } from "@/components/merchant/dashboard-operational-alerts";
import { DataSkeletonStatus, MetricSkeletons, SkeletonPanel, SkeletonRows } from "@/components/merchant/merchant-data-skeleton";
import { LoadingSkeleton } from "@/components/ui/workspace";
import styles from "@/components/merchant/merchant-dashboard-content.module.css";

export default function DashboardLoading() {
  return (
    <div className="min-w-0 space-y-5 overflow-x-hidden">
      {process.env.OKADO_MERCHANT_HOME_R10_ENABLED === "true"
        ? <PageHeader title="Accueil" description="Jeux, contacts et fidélité de votre établissement." descriptionOnMobile />
        : <DashboardHeader actions={<LoadingSkeleton className="h-11 w-36 motion-reduce:animate-none" />} />}
      <DashboardOperationalAlerts />
      <DataSkeletonStatus label="Chargement des données de l’accueil…">
        <MetricSkeletons count={4} className={`grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4 ${styles.kpis}`} />
        <SkeletonPanel><LoadingSkeleton className="h-44 w-full sm:h-56" /></SkeletonPanel>
        <SkeletonPanel><SkeletonRows /></SkeletonPanel>
        <SkeletonPanel><SkeletonRows count={5} /></SkeletonPanel>
        <SkeletonPanel><SkeletonRows /></SkeletonPanel>
      </DataSkeletonStatus>
    </div>
  );
}
