"use client";

import type { CampaignBackgroundSettings } from "@/lib/types";
import { DEFAULT_BACKGROUND_GRADIENT, userBackgroundGradientStyle } from "@/lib/campaign-background";
import { CampaignColorControl } from "@/components/merchant/campaign-color-control";

const directions = [
  { value: "horizontal", label: "Horizontal" },
  { value: "vertical", label: "Vertical" },
  { value: "diagonal-up", label: "Diagonale ascendante" },
  { value: "diagonal-down", label: "Diagonale descendante" },
] as const;

export function BackgroundGradientControls({
  background,
  onChange,
  accent = "aubergine",
}: {
  background: CampaignBackgroundSettings;
  onChange: (background: CampaignBackgroundSettings) => void;
  accent?: "aubergine" | "blue";
}) {
  const gradient = background.gradient ?? DEFAULT_BACKGROUND_GRADIENT;
  const accentClass = accent === "blue" ? "accent-[#2f6df6]" : "accent-aubergine";

  return (
    <div className="mt-4 space-y-4" data-testid="background-gradient-controls">
      <div className="grid grid-cols-2 gap-3">
        <CampaignColorControl id="background-gradient-primary" label="Couleur principale" pickerLabel="Couleur principale du dégradé" value={gradient.primaryColor} accent={accent} onChange={(primaryColor) => onChange({ ...background, gradient: { ...gradient, primaryColor } })} />
        <CampaignColorControl id="background-gradient-secondary" label="Couleur secondaire" pickerLabel="Couleur secondaire du dégradé" value={gradient.secondaryColor} accent={accent} onChange={(secondaryColor) => onChange({ ...background, gradient: { ...gradient, secondaryColor } })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="text-sm">
          <span className="mb-2 block font-semibold text-[#182033]">Orientation du dégradé</span>
          <select
            aria-label="Orientation du dégradé"
            value={gradient.direction}
            onChange={(event) => onChange({
              ...background,
              gradient: { ...gradient, direction: event.target.value as typeof gradient.direction },
            })}
            className="min-h-12 w-full rounded-[12px] border border-[#dbe3ed] bg-white px-3 text-sm text-[#182033]"
          >
            {directions.map((direction) => (
              <option key={direction.value} value={direction.value}>{direction.label}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => onChange({
            ...background,
            gradient: {
              ...gradient,
              primaryColor: gradient.secondaryColor,
              secondaryColor: gradient.primaryColor,
            },
          })}
          className="min-h-12 rounded-[12px] border border-[#dbe3ed] bg-white px-4 text-sm font-semibold text-[#182033] hover:bg-[#f7f9fc]"
          aria-label="Inverser les couleurs du dégradé"
        >
          Inverser les couleurs
        </button>
      </div>
      <div
        aria-label="Aperçu du dégradé"
        className="h-12 rounded-[12px] border border-[#dbe3ed]"
        style={{ backgroundImage: userBackgroundGradientStyle(gradient) }}
      />
    </div>
  );
}
