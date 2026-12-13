"use client";

import type { ReactNode } from "react";
import { Pencil } from "lucide-react";
import { CampaignAppearanceSection } from "@/components/merchant/campaign-appearance-section";

export function CampaignTemplateGalleryPanel({
  selectedTemplateName,
  summaryArtwork,
  open,
  onOpenChange,
  children,
}: {
  selectedTemplateName: string;
  summaryArtwork: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const summary = (
    <span className="flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        data-testid="template-summary-artwork"
        className="relative h-[84px] w-12 shrink-0 overflow-hidden rounded-md border border-[#e2e8f0] bg-[#f7f5f2] shadow-sm"
      >
        <span
          className="absolute left-0 top-0 block h-[341px] w-[192px] origin-top-left"
          style={{ transform: "scale(0.25)" }}
        >
          {summaryArtwork}
        </span>
      </span>
      <span className="min-w-0">
        <span className="block truncate">{selectedTemplateName}</span>
        <span className="block text-xs font-medium text-aubergine">Modifier le modèle</span>
      </span>
    </span>
  );

  return (
    <CampaignAppearanceSection
      id="wizard-appearance-templates"
      title="Modèle d’apparence"
      summary={summary}
      open={open}
      onOpenChange={onOpenChange}
    >
      <div className="space-y-5">
        {children}
        <div className="flex justify-end border-t border-[#e2e8f0] pt-4">
          <button
            type="button"
            onClick={(event) => {
              const panel = event.currentTarget.closest("details");
              if (panel) panel.open = false;
              onOpenChange(false);
              const backgroundPanel = document.getElementById("wizard-appearance-background-panel");
              backgroundPanel?.scrollIntoView({ behavior: "smooth", block: "start" });
              backgroundPanel?.querySelector("summary")?.focus({ preventScroll: true });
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
