import { CampaignList } from "@/components/merchant/campaign-list";
import { isSaasAdminEmail } from "@/lib/admin";
import { requireAuthenticatedSession } from "@/lib/auth";
import { measureServerStage } from "@/lib/server-performance";
import { getMerchantCampaignList } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function CampaignsPage(props: Parameters<typeof CampaignsPageContent>[0]) {
  return measureServerStage("page.campaigns", () => CampaignsPageContent(props));
}

async function CampaignsPageContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; type?: string; page?: string }>;
}) {
  const session = await requireAuthenticatedSession();
  const params = await searchParams;
  const campaigns = await getMerchantCampaignList(session.merchant.id, session.merchant);

  return <CampaignList campaigns={campaigns} params={params} allowAdminDuplicate={isSaasAdminEmail(session.user.email)} />;
}
