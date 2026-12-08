"use client";

import { useState } from "react";
import { LandingDemo } from "@/components/marketing/landing-demo";
import { travelModels, type TravelFormat, type TravelModelId } from "@/lib/travel-models";

export function TravelDemo() {
  const [format, setFormat] = useState<TravelFormat>("wheel");
  const [model, setModel] = useState<TravelModelId>(travelModels[0].id);
  const selected = travelModels.find((item) => item.id === model) ?? travelModels[0];

  return (
    <div>
      <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-[#183d2d]">Format du jeu</legend>
          <div className="grid grid-cols-2 gap-2">
            {([
              ["wheel", "Roue"],
              ["scratch", "Ticket à gratter"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={format === value}
                onClick={() => setFormat(value)}
                className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315443] ${format === value ? "border-[#315443] bg-[#315443] text-white" : "border-[#d7dfd7] bg-white text-[#315443]"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-[#183d2d]">Modèle de voyage</legend>
          <div className="grid grid-cols-3 gap-2">
            {travelModels.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={model === item.id}
                onClick={() => setModel(item.id)}
                className={`min-h-11 rounded-xl border px-2 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315443] ${model === item.id ? "border-[#315443] bg-[#e8eee7] text-[#183d2d]" : "border-[#d7dfd7] bg-white text-[#46554b]"}`}
              >
                {item.name}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <LandingDemo key={`${format}-${model}`} variant="travel" travelFormat={format} travelTheme={selected.palette} hideHeading />
    </div>
  );
}
