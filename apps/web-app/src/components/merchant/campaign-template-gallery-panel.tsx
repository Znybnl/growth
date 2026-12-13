"use client";

import type { ReactNode } from "react";
import { Pencil } from "lucide-react";
import { CampaignAppearanceSection } from "@/components/merchant/campaign-appearance-section";
import type { GameType } from "@/lib/types";

export function CampaignTemplateGalleryPanel({
  gameType,
  selectedTemplateName,
  initialOpen,
  children,
}: {
  gameType: GameType;
  selectedTemplateName: string;
  initialOpen: boolean;
  children: ReactNode;
}) {
  const isWheel = gameType === "wheel";
  const summary = (
    <span className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className={`relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#e2e8f0] ${isWheel ? "bg-[#f7f3ff]" : "bg-[#fff8ed]"}`}
      >
        {isWheel ? (
          <span className="relative size-5 rounded-full border-2 border-aubergine bg-[conic-gradient(#642071_0_25%,#fff_25%_50%,#b77a48_50%_75%,#fff_75%)] shadow-sm">
            <span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-aubergine" />
          </span>
        ) : (
          <span className="relative h-5 w-3.5 rotate-[-6deg] rounded-sm border border-[#b77a48] bg-gradient-to-br from-[#fff5dc] via-[#f2d6a4] to-[#fffaf0] shadow-sm">
            <span className="absolute inset-x-0.5 top-1 h-px bg-[#b77a48]/60" />
            <span className="absolute inset-x-0.5 bottom-1 h-1.5 rounded-full border border-[#b77a48]/60" />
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
