import { Suspense } from "react";
import { measureServerStage } from "@/lib/server-performance";
import Link from "next/link";

import {
  DataResultsPageView,
  ResultsCampaignView,
} from "@/components/merchant/data-results-view";
import { ResultsDetailsSkeleton } from "@/components/merchant/results-skeleton";
import { EmptyState, StatusNotice } from "@/components/ui/workspace";
import { requireAuthenticatedSession } from "@/lib/auth";
import { readLegacyContactData } from "@/lib/crm-legacy-history-server";
import {
  findMerchantLeadCampaign,
  getCampaignResults,
  getCampaignResultsKpis,
  getResultsCampaignLibrary,
} from "@/lib/store";
import type { Merchant } from "@/lib/types";

type DataPageProps = {
  searchParams: Promise<{
    campaign?: string;
    q?: string;
    code?: string;
    page?: string;
    emailStatus?: string;
  }>;
};

export default async function DataPage(props: DataPageProps) {
  return measureServerStage("page.results", () => DataPageContent(props));
}

async function DataPageContent({ searchParams }: DataPageProps) {
  const session = await requireAuthenticatedSession();
  const params = await searchParams;
  const query = params.q?.trim() ?? params.code?.trim() ?? "";
  const emailStatus = params.emailStatus === "attention" ? "attention" : undefined;
  const initialSelectedCampaignId = params.campaign ?? undefined;
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const currentPage = Number.isFinite(requestedPage) ? Math.max(requestedPage, 1) : 1;
  const leadLimit = 50;

  const [campaignOptions, matchedCampaignId] = await Promise.all([
    getResultsCampaignLibrary(session.merchant),
    query && !initialSelectedCampaignId
      ? readLegacyContactData(session.merchant.id, () => findMerchantLeadCampaign(session.merchant.id, query))
      : Promise.resolve(null),
  ]);
  const selectedCampaignId = matchedCampaignId ?? initialSelectedCampaignId ?? campaignOptions[0]?.id;
  const selectedCampaign = campaignOptions.find((campaign) => campaign.id === selectedCampaignId);

  if (!selectedCampaign) {
    return (
      <section className="okado-card okado-section-card">
        <EmptyState
          title="Aucun résultat à afficher"
          description="Créez un jeu ou sélectionnez un jeu pour consulter ses résultats."
          action={<Link href="/campaigns" className="okado-filled-action inline-flex">Voir mes jeux</Link>}
        />
      </section>
    );
  }

  const kpis = await getCampaignResultsKpis(selectedCampaign.id, session.merchant);

  return (
    <DataResultsPageView
      campaigns={campaignOptions}
      selectedCampaign={selectedCampaign}
      query={query}
      emailStatus={emailStatus}
      kpis={kpis}
    >
      <Suspense
        key={JSON.stringify([selectedCampaign.id, query, emailStatus, currentPage])}
        fallback={<ResultsDetailsSkeleton />}
      >
        <CampaignResultsContent
          campaignId={selectedCampaign.id}
          merchant={session.merchant}
          query={query}
          emailStatus={emailStatus}
          leadLimit={leadLimit}
          leadOffset={(currentPage - 1) * leadLimit}
        />
      </Suspense>
    </DataResultsPageView>
  );
}

async function CampaignResultsContent({
  campaignId,
  merchant,
  query,
  emailStatus,
  leadLimit,
  leadOffset,
}: {
  campaignId: string;
  merchant: Merchant;
  query: string;
  emailStatus?: "attention";
  leadLimit: number;
  leadOffset: number;
}) {
  const dataView = await readLegacyContactData(merchant.id, () => getCampaignResults(campaignId, merchant, {
    query,
    emailStatus,
    leadLimit,
    leadOffset,
  }));
  if (!dataView) return <StatusNotice tone="warning">Ce jeu est indisponible.</StatusNotice>;

  return (
    <ResultsCampaignView
      campaignId={campaignId}
      dataView={dataView}
      query={query}
      emailStatus={emailStatus}
    />
  );
}
