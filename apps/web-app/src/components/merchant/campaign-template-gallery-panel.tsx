"use client";

import type { ReactNode } from "react";
import { Pencil } from "lucide-react";
import { CampaignAppearanceSection } from "@/components/merchant/campaign-appearance-section";
import type { GamePageTemplateId, GameType } from "@/lib/types";

export function CampaignTemplateGalleryPanel({
  gameType,
  selectedTemplateId,
  selectedTemplateName,
  initialOpen,
  children,
}: {
  gameType: GameType;
  selectedTemplateId?: GamePageTemplateId;
  selectedTemplateName: string;
  initialOpen: boolean;
  children: ReactNode;
}) {
  const isWheel = gameType === "wheel";
  const isTravel = selectedTemplateId?.startsWith("travel-") ?? false;
  const isSeasonal = selectedTemplateId?.includes("christmas") || selectedTemplateId?.includes("halloween");
  const isBeauty = selectedTemplateId?.startsWith("beauty-") || selectedTemplateId === "rose-institut";
  const surface = isSeasonal ? "#f3e7d4" : isTravel ? "#f5e8d2" : isBeauty ? "#faedf0" : "#f7f3ff";
  const accent = selectedTemplateId?.includes("traditional") ? "#a90f23"
    : selectedTemplateId?.includes("tropical") ? "#00a99e"
    : selectedTemplateId?.includes("roadtrip") || selectedTemplateId?.includes("sunset") ? "#c84922"
    : selectedTemplateId?.includes("botanical") || selectedTemplateId?.includes("natural") ? "#304d38"
    : isSeasonal ? "#a75165"
    : isBeauty ? "#b95f75"
    : "#642071";
  const summary = (
    <span className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className="relative grid h-11 w-8 shrink-0 place-items-center overflow-hidden rounded-md border border-[#e2e8f0] shadow-sm"
        style={{ backgroundColor: surface }}
      >
        <span className="absolute inset-x-1 top-1 text-center text-[3px] font-semibold leading-none" style={{ color: accent }}>VOTRE LOGO</span>
        <span className="absolute inset-x-0 top-[24%] text-center text-[5px] font-bold leading-[1.05]" style={{ color: accent }}>Jouez &amp;<br />gagnez</span>
        {isWheel ? (
          <span className="absolute bottom-[4px] size-[20px] rounded-full border-2 border-white shadow-sm" style={{ background: `conic-gradient(${accent} 0 25%, ${surface} 25% 50%, ${accent} 50% 75%, ${surface} 75%)` }}>
            <span className="absolute left-1/2 top-1/2 size-[6px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white" style={{ backgroundColor: accent }} />
          </span>
        ) : (
          <span className="absolute bottom-[4px] h-[20px] w-[13px] rotate-[-6deg] rounded-sm border bg-gradient-to-br from-[#fff5dc] via-[#f2d6a4] to-[#fffaf0] shadow-sm" style={{ borderColor: accent }}>
            <span className="absolute inset-x-0.5 top-1 h-px opacity-60" style={{ backgroundColor: accent }} />
            <span className="absolute inset-x-0.5 bottom-1 h-1.5 rounded-full border opacity-60" style={{ borderColor: accent }} />
          </span>
        )}
      </span>
      <span className="truncate">{selectedTemplateName}</span>
    </span>
  );

  return (
    <CampaignAppearanceSection
      id="wizard-appearance-templates"
      title="Modèle d’apparence"
      summary={summary}
      initialOpen={initialOpen}
    >
      <div className="space-y-5">
        {children}
        <div className="flex justify-end border-t border-[#e2e8f0] pt-4">
          <button
            type="button"
            onClick={(event) => {
              const panel = event.currentTarget.closest("details");
              if (panel) panel.open = false;
              document.getElementById("wizard-appearance-background-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#d8c6df] bg-white px-4 py-2 text-sm font-semibold text-aubergine transition hover:bg-[#faf6fc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aubergine focus-visible:ring-offset-2"
            data-testid="personalize-selected-template"
          >
            <Pencil className="size-4" aria-hidden="true" />
            Personnaliser ce modèle
          </button>
        </div>
      </div>
    </CampaignAppearanceSection>
  );
}
