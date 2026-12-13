import { notFound, redirect } from "next/navigation";

import { VisualSupportsEditor } from "@/components/merchant/visual-supports-editor";
import { isSaasAdminEmail } from "@/lib/admin";
import { getAdminCampaignContext } from "@/lib/admin-campaign-repository";
import { requireAuthenticatedSession } from "@/lib/auth";
import { getCampaignPerformance } from "@/lib/store";

type AdminCampaignVisualsPageProps = { params: Promise<{ id: string }> };

export default async function AdminCampaignVisualsPage({ params }: AdminCampaignVisualsPageProps) {
  const session = await requireAuthenticatedSession();
  if (!isSaasAdminEmail(session.user.email)) redirect("/");

  const { id } = await params;
  const context = await getAdminCampaignContext(id, session.user.email);
  if (!context) notFound();
  const performance = await getCampaignPerformance(id, context.location);
  if (!performance || performance.campaign.merchantId !== context.targetLocationId) notFound();

  return (
    <VisualSupportsEditor
      campaign={performance.campaign}
      prizes={performance.prizes}
      settingsEndpoint={`/api/admin/campaigns/${encodeURIComponent(id)}/visual-supports`}
      returnHref={`/admin/campaigns/${encodeURIComponent(id)}/edit`}
      adminImageTarget={{ accountMerchantId: context.accountMerchantId, locationId: context.targetLocationId }}
      adminMode
    />
  );
}
