import { BEAUTY_SCRATCH_TEMPLATES, type BeautyScratchTemplateId } from "@/lib/beauty-scratch-templates";
import { GameTemplateCard } from "./game-template-card";

export function BeautyScratchTemplateArtwork({ templateId }: { templateId: BeautyScratchTemplateId }) {
  const template = BEAUTY_SCRATCH_TEMPLATES.find((item) => item.id === templateId)!;
  return (
    <div aria-hidden="true" className="relative flex h-full items-center justify-center overflow-hidden bg-cover bg-center p-2"
      style={{ backgroundImage: `url("${template.background}")` }}>
      <div className="relative flex h-[84%] w-[66%] shrink-0 flex-col items-center overflow-hidden rounded-[11px] border border-white/80 bg-cover bg-center px-2 pb-2 pt-3 text-center shadow-[0_9px_22px_rgba(33,28,41,.2)]"
        style={{ backgroundImage: `url("${template.background}")`, color: template.text }}>
        <span className={`${template.fontClass} max-w-full truncate text-[7px] font-semibold`}>Votre établissement</span>
        <span className={`${template.fontClass} mt-4 max-w-full text-[14px] leading-[1.05]`}>Grattez &amp;<br />gagnez</span>
        <span className="mt-2 max-w-full text-[6px] uppercase leading-tight tracking-[0.06em]">De belles surprises pour votre prochaine visite</span>
        <span className="mt-2 block aspect-square w-[67%] shrink-0 rounded-full border border-white/90 bg-cover bg-center shadow-sm"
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
