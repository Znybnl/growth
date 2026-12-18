import Image from "next/image";

import { TRAVEL_SCRATCH_THEMES } from "@/lib/travel-scratch-themes";
import type { GamePageTemplateId } from "@/lib/types";
import { GameTemplateCard } from "./game-template-card";
import galleryMetrics from "./template-gallery-thumbnail-metrics.module.css";

export function TravelScratchTemplateGallery({
  selectedTemplateId,
  onSelect,
}: {
  selectedTemplateId?: string;
  onSelect: (templateId: GamePageTemplateId) => void;
}) {
  return (
    <section aria-labelledby="travel-scratch-templates-title" className="space-y-3">
      <h3 id="travel-scratch-templates-title" className="text-base font-semibold text-carbon">
        Modèles Voyage
      </h3>
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3" data-testid="travel-scratch-template-options">
        {TRAVEL_SCRATCH_THEMES.map((theme) => <TravelScratchTemplateCard key={theme.id} theme={theme} selectedTemplateId={selectedTemplateId} onSelect={onSelect} />)}
      </div>
    </section>
  );
}

export function TravelScratchTemplateCard({ theme, selectedTemplateId, onSelect }: { theme: (typeof TRAVEL_SCRATCH_THEMES)[number]; selectedTemplateId?: string; onSelect: (id: GamePageTemplateId) => void }) {
  return <GameTemplateCard
            key={theme.id}
            label={theme.name}
            description={theme.description}
            selected={selectedTemplateId === theme.id}
            onSelect={() => onSelect(theme.id)}
          >
            <TravelScratchTemplateArtwork templateId={theme.id} />
          </GameTemplateCard>;
}

export function TravelScratchTemplateArtwork({ templateId, card = false }: { templateId: GamePageTemplateId; card?: boolean }) {
  const theme = TRAVEL_SCRATCH_THEMES.find((item) => item.id === templateId);
  if (!theme) return null;
  return (
    <div aria-hidden="true" className="relative flex h-full items-center justify-center overflow-hidden bg-cover bg-center p-2" style={{ backgroundImage: `url("${theme.artwork}")` }}>
      <div className="absolute inset-0 bg-black/5" />
      <div className={`relative flex shrink-0 flex-col items-center overflow-hidden bg-cover bg-center px-2 pb-2 pt-3 text-center ${card ? "h-full w-full" : "h-[84%] w-[66%] rounded-[11px] border border-white/80 shadow-[0_9px_22px_rgba(33,28,41,.28)]"}`} style={{ backgroundImage: `url("${theme.artwork}")`, color: theme.text }}>
        <span data-testid="template-sample-brand" className={`${theme.fontClass} max-w-full truncate font-semibold ${card ? galleryMetrics.brand : "text-[5px]"}`}>Votre établissement</span>
        <span data-testid="template-sample-copy" className={card ? "flex min-h-0 w-full flex-1 flex-col items-center justify-center" : "contents"}>
          <span data-testid="template-sample-heading" className={`${theme.fontClass} line-clamp-2 max-w-full font-semibold ${card ? galleryMetrics.wheelTitle : "mt-2 text-[11px] leading-[1.05]"}`}>{card ? "JOUEZ & GAGNEZ" : theme.sampleHeadline}</span>
          <span data-testid="template-sample-subtitle" className={`line-clamp-2 max-w-full leading-tight ${card ? galleryMetrics.wheelSubtitle : "mt-1 text-[4px]"}`}>{card ? "De belles surprises pour votre prochaine visite" : theme.sampleSubline}</span>
        </span>
        <span data-testid={card ? "template-sample-ticket" : undefined} className={`relative mt-auto flex h-[43px] w-[62px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border shadow-sm ${card ? "mb-3" : ""}`} style={{ background: `linear-gradient(135deg, ${theme.scratch.base}, ${theme.scratch.highlight} 48%, ${theme.scratch.base})`, borderColor: theme.scratch.edge }}>
          <Image src="/images/scratch-templates/beauty-foil-nude.webp" alt="" fill sizes="64px" className="object-cover opacity-25 mix-blend-soft-light" />
          <span className={`relative z-10 px-1 font-semibold leading-tight text-white ${card ? "text-[7px]" : "text-[5px]"}`}>À découvrir</span>
        </span>
      </div>
    </div>
  );
}
