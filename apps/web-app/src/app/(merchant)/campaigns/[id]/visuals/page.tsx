import { notFound } from "next/navigation";

import { VisualSupportsEditor } from "@/components/merchant/visual-supports-editor";
import { requireAuthenticatedSession } from "@/lib/auth";
import { getCampaignPerformance } from "@/lib/store";

type CampaignVisualsPageProps = { params: Promise<{ id: string }> };

export default async function CampaignVisualsPage({ params }: CampaignVisualsPageProps) {
  const { id } = await params;
  const session = await requireAuthenticatedSession();
  const performance = await getCampaignPerformance(id, session.merchant);

  if (!performance || performance.campaign.merchantId !== session.merchant.id) notFound();

  return (
    <VisualSupportsEditor
      campaign={performance.campaign}
      prizes={performance.prizes}
      returnHref={`/campaigns/${encodeURIComponent(id)}/edit/guided`}
    />
  );
}
