"use client";

import type { CampaignBackgroundSettings } from "@/lib/types";
import { DEFAULT_BACKGROUND_GRADIENT, userBackgroundGradientStyle } from "@/lib/campaign-background";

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
        <label className="min-w-0 text-sm">
          <span className="mb-2 flex items-center justify-between gap-2 font-semibold text-[#182033]">
            <span>Couleur principale</span>
            <output className="text-xs font-medium text-[#616b7c]">{gradient.primaryColor.toUpperCase()}</output>
          </span>
          <input
            type="color"
            aria-label="Couleur principale du dégradé"
            value={gradient.primaryColor}
            onChange={(event) => onChange({
              ...background,
              gradient: { ...gradient, primaryColor: event.target.value },
            })}
            className={`h-12 w-full cursor-pointer rounded-[12px] border border-[#dbe3ed] bg-white p-1 ${accentClass}`}
          />
        </label>
        <label className="min-w-0 text-sm">
          <span className="mb-2 flex items-center justify-between gap-2 font-semibold text-[#182033]">
            <span>Couleur secondaire</span>
            <output className="text-xs font-medium text-[#616b7c]">{gradient.secondaryColor.toUpperCase()}</output>
          </span>
          <input
            type="color"
            aria-label="Couleur secondaire du dégradé"
            value={gradient.secondaryColor}
            onChange={(event) => onChange({
              ...background,
              gradient: { ...gradient, secondaryColor: event.target.value },
            })}
            className={`h-12 w-full cursor-pointer rounded-[12px] border border-[#dbe3ed] bg-white p-1 ${accentClass}`}
          />
        </label>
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
