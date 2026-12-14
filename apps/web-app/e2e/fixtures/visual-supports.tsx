"use client";

import { VisualSupportsEditor } from "@/components/merchant/visual-supports-editor";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import { halloweenFixture } from "./halloween-wheel";
import type { Campaign, Merchant, Prize } from "@/lib/types";

export function VisualSupportsProof({ gameType }: { gameType: "wheel" | "scratch" }) {
  const merchant: Merchant = {
    id: "visual-support-fixture-merchant",
    companyName: "Maison des découvertes",
    industry: "Beauté",
    logoText: "Maison des découvertes",
    onboardingCompleted: true,
    createdAt: "2026-11-01T00:00:00.000Z",
  };
  const campaign = {
    ...halloweenFixture,
    id: "visual-support-fixture-campaign",
    merchantId: merchant.id,
    createdAt: "2026-11-01T00:00:00.000Z",
    title: "Une surprise vous attend",
    subtitle: "Jouez et gagnez un cadeau",
    gameType,
    logoMode: "text" as const,
    logoText: merchant.logoText,
    logoUrl: undefined,
    presentation: {
      ...halloweenFixture.presentation,
      visualSupports: undefined,
      wheel: {
        ...halloweenFixture.presentation.wheel,
        rimColor: "#d2a449",
        winColor: "#174b3a",
        alternateWinColor: "#174b3a",
        loseColor: "#fff8ed",
        alternateLoseColor: "#fff8ed",
      },
    },
  } as Campaign;
  const prizes = halloweenFixture.prizes.map((prize, index) => ({
    ...prize,
    id: prize.id ?? `visual-prize-${index}`,
    campaignId: campaign.id,
    label: index === 0 ? "Un cadeau surprise" : prize.label,
    estimatedUnitCost: prize.estimatedUnitCost ?? 0,
    purchaseRequired: prize.purchaseRequired ?? false,
  })) as Prize[];

  return (
    <MerchantShell
      merchant={merchant}
      user={{
        id: "visual-support-fixture-user",
        merchantId: merchant.id,
        role: "owner",
        firstName: "Camille",
        lastName: "Démo",
        email: "camille@example.test",
        password: "",
        createdAt: merchant.createdAt,
      }}
      locations={[{ merchant, role: "owner" }]}
      activeLocationId={merchant.id}
      isSaasAdmin={false}
    >
      <VisualSupportsEditor
        campaign={campaign}
        prizes={prizes}
        returnHref="/campaigns"
        settingsEndpoint="/api/campaigns/visual-support-fixture-campaign/visual-supports"
      />
    </MerchantShell>
  );
}
