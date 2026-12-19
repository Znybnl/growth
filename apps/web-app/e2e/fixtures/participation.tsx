"use client";
import { CampaignExperience } from "@/components/public/campaign-experience";
import { halloweenFixture } from "./halloween-wheel";
import type { PublicCampaign } from "@/lib/types";

export function ParticipationFixture({ preview = false, mechanic = "scratch", marketing = false, capture = false, google = false, template }: {
  preview?: boolean; mechanic?: "scratch" | "wheel"; marketing?: boolean; capture?: boolean; google?: boolean; template?: "classic" | "beauty-scratch-nude";
}) {
  const campaign: PublicCampaign = {
    ...halloweenFixture, id: "fixture-participation", gameType: mechanic,
    subtitle: "Jouez pour tenter votre chance", logoText: "Commerce fictif",
    merchantName: "Commerce fictif", merchantLogoText: "Commerce fictif",
    googleClickRequired: google,
    actions: google ? [{id:"fixture-google",kind:"google",label:"Avis",url:"https://example.test"}] : marketing ? [{id:"fixture-instagram",kind:"instagram",label:"Suivez-nous",url:"https://example.test"}] : [],
    emailCaptureEnabled: capture,
    prizes: [{...halloweenFixture.prizes[0], id:"fixture-prize",remainingQuantity:null,purchaseRequired:false}],
    presentation: {...halloweenFixture.presentation,
      heading:{...halloweenFixture.presentation.heading,fontFamily:"poppins",textColor:"#111827"},
      layout:{...halloweenFixture.presentation.layout,templateId:template ?? (mechanic==="scratch"?"beauty-scratch-nude":"classic")},
    },
  };
  return <CampaignExperience campaignId={campaign.id} initialCampaign={campaign}
    isPreview={preview} previewToken={preview ? "fixture-preview-token" : undefined} />;
}
