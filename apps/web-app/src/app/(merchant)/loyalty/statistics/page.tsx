import { notFound } from "next/navigation";
import { LoyaltyDashboardView } from "@/components/merchant/loyalty-dashboard";
import { getAuthenticatedMerchantRequest } from "@/lib/auth";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { LoyaltyStatisticsEmpty } from "@/components/merchant/loyalty-statistics-empty";

export const dynamic = "force-dynamic";
export default async function LoyaltyStatisticsPage() {
  const request = await getAuthenticatedMerchantRequest();
  if (!request) notFound();
  const context = await resolveLoyaltyContext("statistics_aggregate_read", request);
  if (!context) notFound();
  // Only test existence after authorizing the scope. A failed read is not an empty scope.
  const { data, error } = await getSupabaseAdmin().from("loyalty_programs_1051").select("id")
    .eq("workspace_id", context.workspaceId).eq("scope_id", context.scopeId).limit(1);
  if (error) throw new Error("Lecture du programme indisponible.");
  if (!data?.length) {
    const configuration = await resolveLoyaltyContext("loyalty_configure", request);
    return <LoyaltyStatisticsEmpty canConfigure={configuration?.workspaceId === context.workspaceId && configuration.scopeId === context.scopeId} />;
  }
  return <LoyaltyDashboardView />;
}
