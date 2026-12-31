import { measureServerStage } from "@/lib/server-performance";

import { MerchantDashboardContent } from "@/components/merchant/merchant-dashboard-content";
import { requireAuthenticatedSession } from "@/lib/auth";
import { readLegacyContactData } from "@/lib/crm-legacy-history-server";
import { getMerchantDashboard, getMerchantRecentLeads, getMerchantWorkspaceDashboard } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function DashboardPage(props: Parameters<typeof DashboardPageContent>[0]) {
  return measureServerStage("page.home", () => DashboardPageContent(props));
}

async function DashboardPageContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; scope?: string; welcome?: string }>;
}) {
  const session = await requireAuthenticatedSession();
  const params = await searchParams;
  const query = params.q?.trim().toLowerCase() ?? "";
  const isWorkspaceView = params.scope === "all" && session.locations.length > 1;
  const contacts = isWorkspaceView
    ? Promise.resolve([])
    : readLegacyContactData(session.merchant.id, () => getMerchantRecentLeads(session.merchant.id, 5, query)).catch(() => null);
  const dashboard = isWorkspaceView
    ? await getMerchantWorkspaceDashboard(session.locations, session.merchant)
    : await getMerchantDashboard(session.merchant.id, session.merchant);

  return (
    <MerchantDashboardContent
      dashboard={dashboard}
      contacts={contacts}
      query={query}
      welcomeOpen={params.welcome === "1"}
      isWorkspaceView={isWorkspaceView}
    />
  );
}
