"use client";

import Image from "next/image";
import { useState } from "react";
import { Check } from "lucide-react";
import { travelModels, type TravelFormat } from "@/lib/travel-models";

export function TravelModelGallery() {
  const [format, setFormat] = useState<TravelFormat>("wheel");
  const formatLabel = format === "wheel" ? "roue" : "ticket à gratter";

  return (
    <div className="mt-8">
      <fieldset className="mb-5 flex flex-wrap items-center gap-3">
        <legend className="mr-2 text-sm font-semibold text-[#183d2d]">
          Voir les modèles en
        </legend>
        {([
          ["wheel", "Roue"],
          ["scratch", "Ticket à gratter"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={format === value}
            onClick={() => setFormat(value)}
            className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315443] ${format === value ? "border-[#315443] bg-[#315443] text-white" : "border-[#d7dfd7] bg-white text-[#315443]"}`}
          >
            {label}
          </button>
        ))}
      </fieldset>

      <div className="grid gap-5 md:grid-cols-3">
        {travelModels.map((model) => (
          <article
            key={model.id}
            data-template-id={model.id}
            data-scratch-template-id={model.scratchId}
            data-preview-format={format}
            className="overflow-hidden rounded-3xl border border-[#e7e4da] bg-white shadow-sm"
          >
            <div data-testid="travel-model-artwork" className="relative overflow-hidden bg-[#f7f3e8]">
              <Image
                src={format === "wheel" ? model.wheelPreview : model.scratchPreview}
                alt={`Aperçu du modèle ${model.name} en format ${formatLabel}`}
                width={1125}
                height={2379}
                sizes="(min-width: 768px) 33vw, 100vw"
                className="block h-auto w-full"
              />
              <span className="absolute right-4 top-4 rounded-full border border-white/80 bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#315443] shadow-sm">
                {format === "wheel" ? "Aperçu roue" : "Aperçu ticket"}
              </span>
            </div>
            <div className="p-5">
              <h3 className="text-xl font-semibold tracking-[-0.02em]">{model.name}</h3>
              <p className="mt-2 text-sm leading-6 text-[#566258]">{model.description}</p>
              <p className="mt-4 flex items-center gap-2 text-sm font-medium text-[#315443]">
                <Check size={16} aria-hidden="true" /> Disponible en roue et en ticket à gratter
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
