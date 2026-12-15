import { requireAuthenticatedSession } from "@/lib/auth";
import { isSaasAdminEmail } from "@/lib/admin";
import { getSupportMonitoring, parseSupportFilters } from "@/lib/support-monitoring";
import type { SupportParams } from "@/lib/support-monitoring";
import { stripeMonitorFilters, getStripeMonitoring } from "@/lib/stripe-monitoring";
import { StripeMonitoringPanel } from "@/components/merchant/stripe-monitoring-panel";
import { SupportDashboard } from "@/components/merchant/support-dashboard";
import { BrevoSyncButton } from "@/components/merchant/brevo-sync-button";
import { PageHeader } from "@/components/ui/workspace";
import { redirect } from "next/navigation";

export default async function SupportPage({ searchParams }: { searchParams: Promise<SupportParams> }) {
  const session = await requireAuthenticatedSession();
  if (!isSaasAdminEmail(session.user.email)) redirect("/");
  const filters = parseSupportFilters(await searchParams);
  const params = await searchParams;
  const stripeFilters = stripeMonitorFilters(params);
  const [data, stripeData] = await Promise.all([getSupportMonitoring(session.user.email, filters), filters.section === "all" || filters.section === "webhooks" ? getStripeMonitoring(session.user.email, stripeFilters) : Promise.resolve(null)]);
  return <div className="min-w-0 space-y-6">
    <PageHeader eyebrow="Supervision" title="Centre de supervision"
      description="Incidents, files d’attente et historique des jeux. Les observations techniques restent distinctes du suivi des gains." />
    {(filters.section === "all" || filters.section === "webhooks") && <StripeMonitoringPanel filters={stripeFilters} data={stripeData} />}
    <SupportDashboard data={data} filters={filters} />
    <BrevoSyncButton />
  </div>;
}
