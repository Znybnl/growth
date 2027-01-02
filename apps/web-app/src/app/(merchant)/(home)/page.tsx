import { measureServerStage } from "@/lib/server-performance";

import { MerchantDashboardContent } from "@/components/merchant/merchant-dashboard-content";
import { getAuthenticatedMerchantRequest, requireAuthenticatedSession } from "@/lib/auth";
import { readContactsHomeForRender } from "@/lib/contacts-home-indicators-server";
import { readStandardContactsHomeForRender } from "@/lib/contacts-home-standard-indicators-server";
import { readCustomerScopeEvidence } from "@/lib/customer-scope-evidence-server";
import { getContactsAccess } from "@/lib/customer-scope-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { readLoyaltyHomeIndicators } from "@/lib/loyalty-home-indicators-server";
import { MerchantHomeHeader, MerchantHomeOverview } from "@/components/merchant/merchant-home-overview";
import { MerchantHomeContactsVisibility } from "@/components/merchant/merchant-home-contacts-visibility";
import { MerchantHomeActivity } from "@/components/merchant/merchant-home-activity";
import { canAccessMerchantRole } from "@/lib/merchant-access";
import { DashboardOperationalAlerts } from "@/components/merchant/dashboard-operational-alerts";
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
  const dashboardRead = isWorkspaceView
    ? getMerchantWorkspaceDashboard(session.locations, session.merchant)
    : getMerchantDashboard(session.merchant.id, session.merchant);
  const request = process.env.OKADO_MERCHANT_HOME_R10_ENABLED === "true" ? await getAuthenticatedMerchantRequest() : null;
  if (request) {
    const isStandardContacts = !isWorkspaceView && process.env.OKADO_CRM_UI_ENABLED === "rollout";
    const proof = isWorkspaceView || (isStandardContacts && process.env.OKADO_LOYALTY_ENABLED !== "true")
      ? undefined : readCustomerScopeEvidence(request);
    const contactsBinding = !isStandardContacts && proof
      ? getContactsAccess(request, proof).then(access => access?.contacts_read ?? null)
      : Promise.resolve(null);
    const contactIndicators = isStandardContacts
      ? readStandardContactsHomeForRender(request)
      : contactsBinding.then(access => access ? readContactsHomeForRender(request, access.scopeId) : null);
    const contactsAccess = isStandardContacts
      ? contactIndicators.then(Boolean)
      : contactsBinding.then(Boolean);
    const statistics = isWorkspaceView ? Promise.resolve(null) : resolveLoyaltyContext("statistics_aggregate_read", request, proof);
    const loyalty = statistics.then(context => context ? readLoyaltyHomeIndicators(context) : null);
    const canConfigure = isWorkspaceView ? Promise.resolve(false) : resolveLoyaltyContext("loyalty_configure", request, proof).then(Boolean);
    const checkout = !isWorkspaceView && process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true" && loyaltyEnabled()
      ? resolveLoyaltyContext("loyalty_card_read", request, proof).then(Boolean) : Promise.resolve(false);
    const role = session.user.role;
    const legacy = !session.workspace?.id && role === undefined;
    const canCreate = legacy || canAccessMerchantRole(role, ["owner", "admin", "manager"]);
    const canRedeem = legacy || canAccessMerchantRole(role, ["owner", "admin", "manager", "cashier"]);
    const dashboard = await dashboardRead.catch(() => null);
    const allCampaigns = dashboard?.campaigns ?? [];
    const wins = allCampaigns.reduce((sum, item) => sum + item.kpis.wins, 0);
    const redeemed = allCampaigns.reduce((sum, item) => sum + item.kpis.redeemed, 0);
    const games = dashboard ? {
      active: allCampaigns.filter(item => item.campaign.isActive).length,
      participations: allCampaigns.reduce((sum, item) => sum + item.kpis.games, 0),
      redeemed,
      consumption: wins > 0 ? Math.round(redeemed * 100 / wins) : null,
    } : null;
    const points = dashboard?.activityPoints.map(point => ({ date: point.label, values: [point.scans, point.participations] })) ?? null;
    const home = {
      header: <MerchantHomeHeader contacts={contactsAccess} checkout={checkout} canCreate={canCreate} canRedeem={canRedeem} workspaceView={isWorkspaceView} />,
      overview: <MerchantHomeOverview games={games} contacts={contactIndicators} loyalty={loyalty} canConfigure={canConfigure}
        contactsBinding={contactsBinding} />,
      activity: <MerchantHomeActivity games={points} contacts={contactIndicators} loyalty={loyalty} />,
      canWrite: canCreate,
    };
    const content = dashboard ? <MerchantDashboardContent dashboard={dashboard} contacts={contacts} query={query}
      welcomeOpen={params.welcome === "1"} isWorkspaceView={isWorkspaceView} home={home} />
      : <div className="min-w-0 space-y-5">{home.header}<DashboardOperationalAlerts />{home.overview}{home.activity}</div>;
    const scopeKey = [session.user.id, session.workspace?.id, session.activeLocationId].join(":");
    return <MerchantHomeContactsVisibility key={scopeKey}>{content}</MerchantHomeContactsVisibility>;
  }
  const dashboard = await dashboardRead;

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
