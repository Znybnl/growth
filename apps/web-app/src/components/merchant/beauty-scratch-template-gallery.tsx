import { BEAUTY_SCRATCH_TEMPLATES, type BeautyScratchTemplateId } from "@/lib/beauty-scratch-templates";
import { GameTemplateCard } from "./game-template-card";
import galleryMetrics from "./template-gallery-thumbnail-metrics.module.css";

export function BeautyScratchTemplateArtwork({ templateId, card = false }: { templateId: BeautyScratchTemplateId; card?: boolean }) {
  const template = BEAUTY_SCRATCH_TEMPLATES.find((item) => item.id === templateId)!;
  return (
    <div aria-hidden="true" className="relative flex h-full items-center justify-center overflow-hidden bg-cover bg-center p-2"
      style={{ backgroundImage: `url("${template.background}")` }}>
      <div className={`relative flex shrink-0 flex-col items-center overflow-hidden bg-cover bg-center px-2 pb-2 pt-3 text-center ${card ? "h-full w-full" : "h-[84%] w-[66%] rounded-[11px] border border-white/80 shadow-[0_9px_22px_rgba(33,28,41,.2)]"}`}
        style={{ backgroundImage: `url("${template.background}")`, color: template.text }}>
        <span data-testid="template-sample-brand" className={`${template.fontClass} max-w-full truncate font-semibold ${card ? galleryMetrics.brand : "text-[5px]"}`}>Votre établissement</span>
        <span data-testid="template-sample-copy" className={card ? "flex min-h-0 w-full flex-1 flex-col items-center justify-center" : "contents"}>
          <span data-testid="template-sample-heading" className={`${template.fontClass} max-w-full ${card ? galleryMetrics.wheelTitle : "mt-2 text-[12px] leading-[1.05]"}`}>{card ? "JOUEZ & GAGNEZ" : <>Grattez &amp;<br />gagnez</>}</span>
          <span data-testid="template-sample-subtitle" className={`max-w-full uppercase tracking-[0.06em] leading-tight ${card ? galleryMetrics.wheelSubtitle : "mt-1 text-[4px]"}`}>{card ? "De belles surprises pour votre prochaine visite" : template.sampleSubline}</span>
        </span>
        <span data-testid={card ? "template-sample-ticket" : undefined} className={`${card ? "mt-auto mb-2" : "mt-2"} block aspect-square w-[67%] shrink-0 rounded-full border border-white/90 bg-cover bg-center shadow-sm`}
          style={{ backgroundImage: `url("${template.scratch.texture}")` }} />
      </div>
    </div>
  );
}

export function BeautyScratchTemplateGallery({
  selectedTemplateId,
  onSelect,
}: {
  selectedTemplateId?: string;
  onSelect: (templateId: BeautyScratchTemplateId) => void;
}) {
  return <section aria-labelledby="beauty-scratch-templates-title" className="space-y-3">
    <h3 id="beauty-scratch-templates-title" className="text-base font-semibold text-carbon">Modèles Beauté</h3>
    <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">
      {BEAUTY_SCRATCH_TEMPLATES.map(template => <GameTemplateCard key={template.id}
        label={template.name} description={template.description}
        selected={selectedTemplateId === template.id} onSelect={() => onSelect(template.id)}>
        <BeautyScratchTemplateArtwork templateId={template.id} />
      </GameTemplateCard>)}
    </div>
  </section>;
}
