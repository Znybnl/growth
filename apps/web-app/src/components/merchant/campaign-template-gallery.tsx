"use client";

import { useState, type ReactNode } from "react";
import { GameTemplateCard } from "@/components/merchant/game-template-card";
import {
  TEMPLATE_GALLERY_CATEGORIES,
  type TemplateGalleryCategory,
  type TemplateGalleryOption,
} from "@/lib/template-gallery-catalog";
import type { GamePageTemplateId } from "@/lib/types";

type GalleryFilter = "all" | TemplateGalleryCategory;

export function CampaignTemplateGallery({
  options,
  selectedTemplateId,
  onSelect,
  renderArtwork,
}: {
  options: TemplateGalleryOption[];
  selectedTemplateId?: GamePageTemplateId;
  onSelect: (templateId: GamePageTemplateId) => void;
  renderArtwork: (templateId: GamePageTemplateId) => ReactNode;
}) {
  const [activeFilter, setActiveFilter] = useState<GalleryFilter>("all");
  const availableCategories = TEMPLATE_GALLERY_CATEGORIES
    .map((category) => ({ ...category, count: options.filter((option) => option.category === category.id).length }))
    .filter((category) => category.count > 0);
  const filters = [{ id: "all" as const, label: "Tous", count: options.length }, ...availableCategories];
  const visibleOptions = activeFilter === "all"
    ? options
    : options.filter((option) => option.category === activeFilter);
  const selectedTemplate = options.find((option) => option.id === selectedTemplateId);
  const selectedOutsideFilter = Boolean(selectedTemplateId && !visibleOptions.some((option) => option.id === selectedTemplateId));

  return (
    <div className="space-y-4" data-testid="campaign-template-gallery">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer les modèles d’apparence">
        {filters.map((filter) => {
          const pressed = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={pressed}
              aria-label={`${filter.label} (${filter.count})`}
              aria-controls="template-gallery-grid"
              data-testid={`template-filter-${filter.id}`}
              onClick={() => setActiveFilter(filter.id)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aubergine focus-visible:ring-offset-2 ${pressed ? "border-aubergine bg-aubergine text-white shadow-sm" : "border-[#e2d9e8] bg-white text-[#526078] hover:border-aubergine/50 hover:bg-[#faf6fc]"}`}
            >
              {filter.label}
              <span aria-hidden="true" className={`min-w-5 rounded-full px-1 text-center text-xs ${pressed ? "bg-white/15 text-white" : "bg-[#f3eef5] text-[#526078]"}`}>{filter.count}</span>
            </button>
          );
        })}
      </div>

      {activeFilter === "signature" ? (
        <p id="template-gallery-signature-note" className="rounded-xl bg-[#faf6fc] px-3 py-2.5 text-sm leading-5 text-[#526078]">
          Des modèles pensés pour intégrer l’identité de votre établissement, selon les options de personnalisation disponibles.
        </p>
      ) : null}

      {selectedOutsideFilter ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e2d9e8] bg-[#faf6fc] px-3 py-3 text-sm text-[#526078]">
          <span>{selectedTemplate ? `Le modèle « ${selectedTemplate.label} » est sélectionné.` : "Le modèle actuellement sélectionné n’est pas dans cette galerie."} Il n’apparaît pas dans ce filtre.</span>
          <button type="button" onClick={() => setActiveFilter("all")} className="min-h-10 rounded-lg px-3 font-semibold text-aubergine underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aubergine">
            Afficher tous les modèles
          </button>
        </div>
      ) : null}

      <div id="template-gallery-grid" className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-5" data-testid="template-gallery-grid">
        {visibleOptions.map((option) => (
          <GameTemplateCard
            key={option.id}
            label={option.label}
            description={option.description}
            selected={selectedTemplateId === option.id}
            variant="portrait"
            onSelect={() => onSelect(option.id)}
          >
            {renderArtwork(option.id)}
          </GameTemplateCard>
        ))}
      </div>
    </div>
  );
}
