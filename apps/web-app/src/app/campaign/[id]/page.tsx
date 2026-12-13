import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CampaignExperience } from "@/components/public/campaign-experience";
import { BillingLockedCampaignNotice } from "@/components/public/billing-locked-campaign-notice";
import { getAuthenticatedSession } from "@/lib/auth";
import { CAMPAIGN_PUBLIC_BILLING_LOCKED_MESSAGE } from "@/lib/billing";
import { APP_DESCRIPTION, APP_NAME_CAPITALIZED } from "@/lib/branding";
import { getCampaignSocialMetadata } from "@/lib/campaign-social-metadata";
import { issuePreviewAccessToken, verifyPreviewAccessToken } from "@/lib/preview-token";
import { getCampaignPreview, getPublicCampaign } from "@/lib/store";

type CampaignPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    preview?: string;
    previewToken?: string;
    previewEmbed?: string;
  }>;
};

export async function generateMetadata({
  params,
  searchParams,
}: CampaignPageProps): Promise<Metadata> {
  const { preview } = await searchParams;

  // Preview data can be private or still in draft. Keep it out of social crawlers.
  if (preview === "1") {
    return {
      title: APP_NAME_CAPITALIZED,
      description: APP_DESCRIPTION,
    };
  }

  const { id } = await params;

  try {
    const campaign = await getPublicCampaign(id);
    if (!campaign) {
      return {
        title: APP_NAME_CAPITALIZED,
        description: APP_DESCRIPTION,
      };
    }

    const { title, description } = getCampaignSocialMetadata(
      campaign,
      APP_NAME_CAPITALIZED,
      APP_DESCRIPTION,
    );

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "website",
      },
      twitter: {
        card: "summary",
        title,
        description,
      },
    };
  } catch {
    return {
      title: APP_NAME_CAPITALIZED,
      description: APP_DESCRIPTION,
    };
  }
}

function SuspendedCampaignNotice({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-6 py-10">
      <div className="w-full max-w-[560px] rounded-[32px] border border-[#dbe4f0] bg-white p-8 text-center shadow-[0_24px_60px_rgba(122,136,166,0.18)]">
        <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Campagne indisponible</p>
        <h1 className="mt-4 font-display text-4xl font-semibold text-[#0f1728]">
          Cette animation est momentanément suspendue
        </h1>
        <p className="mt-4 text-sm leading-7 text-[#5c6577]">{message}</p>
        <p className="mt-4 text-sm leading-7 text-[#5c6577]">
          Merci de revenir un peu plus tard ou de vous rapprocher du commerçant.
        </p>
      </div>
    </main>
  );
}

function InvalidPreviewNotice() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-6 py-10">
      <div className="w-full max-w-[560px] rounded-[32px] border border-[#dbe4f0] bg-white p-8 text-center shadow-[0_24px_60px_rgba(122,136,166,0.18)]">
        <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">
          Prévisualisation indisponible
        </p>
        <h1 className="mt-4 font-display text-3xl font-semibold text-[#0f1728]">
          Ce QR code n&apos;est plus valide
        </h1>
        <p className="mt-4 text-sm leading-7 text-[#5c6577]">
          La durée de validité du QR code de prévisualisation est dépassée ou le lien a été
          modifié. Générez un nouveau QR code depuis votre espace marchand pour relancer le test.
        </p>
        <div className="mt-8 flex justify-center">
          <Link
            href="/campaigns"
            className="inline-flex items-center justify-center rounded-[18px] bg-[#0f1728] px-5 py-3 text-sm font-semibold !text-white"
          >
            Retour aux campagnes
          </Link>
        </div>
      </div>
    </main>
  );
}

export default async function CampaignPage({ params, searchParams }: CampaignPageProps) {
  const { id } = await params;
  const { preview, previewToken, previewEmbed } = await searchParams;
  const isPreview = preview === "1";
  const isPreviewEmbed = previewEmbed === "1";
  const hasValidPreviewToken = Boolean(
    isPreview && previewToken && verifyPreviewAccessToken(previewToken, id),
  );

  if (isPreview && previewToken && !hasValidPreviewToken) {
    return <InvalidPreviewNotice />;
  }

  const authenticatedSession =
    isPreview && !previewToken ? await getAuthenticatedSession() : null;

  // A preview URL can be opened from a QR code on a device that is not
  // authenticated. The preview must still be able to load drafts and inactive
  // campaigns, while the token keeps all subsequent preview API calls isolated
  // from production data.
  if (isPreview) {
    const previewCampaign = await getCampaignPreview(id, authenticatedSession?.merchant);
    if (!previewCampaign) {
      return <InvalidPreviewNotice />;
    }

    return (
      <CampaignExperience
        campaignId={id}
        initialCampaign={previewCampaign}
        isPreview
        showPreviewDownload={!isPreviewEmbed}
        previewToken={previewToken ?? issuePreviewAccessToken(id)}
      />
    );
  }

  let campaign = null;

  try {
    campaign = await getPublicCampaign(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Cette campagne est indisponible.";

    if (error instanceof Error && message === CAMPAIGN_PUBLIC_BILLING_LOCKED_MESSAGE) {
      return <BillingLockedCampaignNotice />;
    }

    if (message.toLowerCase().includes("indisponible")) {
      return <SuspendedCampaignNotice message={message} />;
    }

    throw error;
  }

  if (!campaign) {
    notFound();
  }

  return (
    <CampaignExperience
      campaignId={id}
      initialCampaign={campaign}
      isPreview={isPreview}
      showPreviewDownload={!isPreviewEmbed}
      previewToken={previewToken}
    />
  );
}
