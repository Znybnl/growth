import Image from "next/image";
import { ChristmasWheelVisual } from "@/components/public/christmas-wheel-art";
import { christmasWheelArtwork, christmasWheelTheme, type ChristmasWheelTemplateId } from "@/lib/christmas-wheel-themes";
import styles from "@/components/public/christmas-wheel.module.css";
import galleryMetrics from "@/components/merchant/template-gallery-thumbnail-metrics.module.css";
import { textFontFamily } from "@/lib/format";
import { wheelHeadingFontForTemplateSelection } from "@/lib/campaign-defaults";

export function ChristmasTemplateThumbnail({ templateId, card }: { templateId: ChristmasWheelTemplateId; card: boolean }) {
  const theme = christmasWheelTheme(templateId)!;
  const christmas = templateId.startsWith("christmas-");
  const sunset = templateId === "travel-sunset-drive";
  const labels = ["-10%", "SOIN OFFERT", "SURPRISE", "PERDU", "-15%", "BONUS"];
  return <div aria-hidden="true" data-testid={`wheel-template-thumbnail-${templateId}`} className={card ? styles.thumbnailCard : "relative mb-3 h-28 overflow-hidden rounded-xl"} style={{ position: "relative", backgroundColor: theme.background }}>
    <Image src={christmasWheelArtwork(templateId)} alt="" fill sizes="240px" className="object-cover" />
    <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${theme.background}d9, ${theme.background}40 48%, transparent 70%)` }} />
    {card ? <div className={styles.thumbnailCopy} style={{ color: theme.text }}>
      <div data-testid="template-sample-brand" className={galleryMetrics.brand} style={{ color: theme.logo }}>Votre établissement</div>
      <div data-testid="template-sample-copy" className={styles.thumbnailTextGroup}>
        <div className={`${styles.thumbnailTitle} ${galleryMetrics.wheelTitle} ${sunset ? "uppercase italic tracking-[-.035em]" : ""}`} data-testid="template-sample-heading" style={{ fontFamily: textFontFamily(wheelHeadingFontForTemplateSelection(templateId, "roboto")), ...(sunset ? { fontWeight: 900 } : {}) }}>JOUEZ &amp; GAGNEZ</div>
        <div data-testid="template-sample-subtitle" className={`${styles.thumbnailSubtitle} ${galleryMetrics.wheelSubtitle}`} style={{ color: theme.logo }}>{christmas ? "De belles surprises vous attendent pour Noël" : "De belles surprises pour votre prochaine visite"}</div>
      </div>
    </div> : null}
    <div data-gallery-art={card ? "wheel" : undefined} data-testid={card ? "template-sample-wheel" : undefined} className={card ? `${styles.thumbnailWheel} ${galleryMetrics.wheelBottomGap}` : "relative mx-auto w-24 pt-2"}>
      <ChristmasWheelVisual templateId={templateId} segments={labels.map((label, index) => ({ id: `sample-${index}`, label, tone: index === 3 ? "lose" as const : "win" as const }))} interactive={false} />
    </div>
  </div>;
}
