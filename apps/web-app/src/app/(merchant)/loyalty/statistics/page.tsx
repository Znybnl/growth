import { notFound } from "next/navigation";
import { LoyaltyDashboardView } from "@/components/merchant/loyalty-dashboard";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";

export const dynamic = "force-dynamic";
export default async function LoyaltyStatisticsPage() {
  if (!await resolveLoyaltyContext("statistics_aggregate_read")) notFound();
  return <LoyaltyDashboardView />;
}
