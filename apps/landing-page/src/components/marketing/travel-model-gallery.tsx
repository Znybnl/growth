import Image from "next/image";
import { Check } from "lucide-react";
import { travelModels } from "@/lib/travel-models";

export function TravelModelGallery() {
  return (
    <div className="mt-8 grid gap-5 md:grid-cols-3">
      {travelModels.map((model) => (
        <article key={model.id} data-template-id={model.id} data-scratch-template-id={model.scratchId} className="overflow-hidden rounded-3xl border border-[#e7e4da] bg-white shadow-sm">
          <Image
            src={model.image}
            alt={`Aperçu du modèle de jeu ${model.name}`}
            width={900}
            height={1200}
            sizes="(min-width: 768px) 33vw, 100vw"
            className="aspect-[3/4] w-full object-cover"
          />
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
  );
}
