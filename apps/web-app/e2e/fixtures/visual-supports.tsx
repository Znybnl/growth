"use client";

import { VisualSupportsEditor } from "@/components/merchant/visual-supports-editor";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import { halloweenFixture } from "./halloween-wheel";
import type { Campaign, Merchant, Prize } from "@/lib/types";

const fixtureLogo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABkCAIAAACO1KzYAAACMklEQVR4nO3du01DQRBA0QXRw/ZBRA1ENERETC/UQC0k2wUSSAgh/GzBfmbu3hv7M+vj8ZMT++rt+a6E7Pb1fvUIhK5XD2BjExiewPAEhicwPIHhCQxPYHgCwxMYnsDwBIYnMDyB4d2sHiBu7eXxkpvVh6cSOIH/gnrqLgGxBf6j6/HjxJHeHbh1ov31YSMw7wvcxtBGY94RuI2njcO83dekNld3+fNutMFt0Uu8dpV32eC2WnfVJFsAtzC68+fhA7dgupOnggO3kLozZyMDt8C60ybEAsfXnTMnEziL7oRpgcC5dEfPDAQ2MnDG9R06OQo4r+64+VHARgbOvr6DTsEBNjIwY31HnAUCbGRg0vp2PxEB2A4SGF56YN7nc99zpQe24wSGJzC83MDUC3DH0+UGtrMJDE9geALDExiewPAEhicwPIHhCQxPYHgCw8sNHOGXxoKfLjewnU1geALDSw9MvQzXTudKD2zHCQyPAMz7lK79TkQANj4waYlr17NAgI0PzFji2vsUHGDjA2df4jpgfhRwauM6ZnIasPGBMy5xHTYzEDidcR05LRM4kXEdPCcWOIVxHT8hGbjENp4zGxy4RDWeNhUfuMQznjnPFsAlkvHkSTb6c8r68cou/N2WJW+yXTZ4+Sqvet6NNnjVKvsP4FjmGuDCv+MGT2COQPvZ7sA/PP4pHcf1K4FPCl2IHRD1ewJnlbuw7b4m7ZbA8ASGJzA8geEJDE9geALDE7iwewfjap21yufaWQAAAABJRU5ErkJggg==";

export function VisualSupportsProof({ gameType, logo = "text" }: { gameType: "wheel" | "scratch"; logo?: "text" | "image" | "none" }) {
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
    logoMode: logo,
    logoText: logo === "text" ? merchant.logoText : undefined,
    logoUrl: logo === "image" ? fixtureLogo : undefined,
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
