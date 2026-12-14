import { GameTemplateCard } from "./game-template-card";
import { ChristmasTemplateThumbnail } from "./christmas-template-thumbnail";
import { BEAUTY_WHEEL_THEMES, beautyWheelBackground, beautyWheelDefaultBackground, beautyWheelButtonTextColor, beautyWheelLogoColor } from "@/lib/beauty-wheel-themes";
import Image from "next/image";
import { buildBeautyWheelSegmentColors } from "@/lib/beauty-wheel-segments";
import { BeautyLogoRule, BeautyWheelPointer } from "@/components/public/beauty-wheel-finishes";
import { beautyCenterFinish, beautyCenterRelief, beautyPopCenterFinish, beautyPopCenterRelief } from "@/lib/beauty-wheel-finishes";
import { BeautyPopRim } from "@/components/public/beauty-pop-rim";
import { wheelButtonBackgroundForWhiteText } from "@/lib/wheel-button-contrast";
import { textFontFamily } from "@/lib/format";
import type { GamePageTemplateId } from "@/lib/types";
import { DEFAULT_ROSE_INSTITUT_BACKGROUND_COLOR, DEFAULT_ROSE_INSTITUT_PRIMARY_COLOR, DEFAULT_ROSE_INSTITUT_SECONDARY_COLOR, DEFAULT_ROSE_INSTITUT_TEXT_COLOR } from "@/lib/campaign-defaults";
import galleryMetrics from "./template-gallery-thumbnail-metrics.module.css";

type BeautyTheme = (typeof BEAUTY_WHEEL_THEMES)[number];

function BeautyWheelThumbnail({ theme, card }: { theme: BeautyTheme; card: boolean }) {
  const colors = buildBeautyWheelSegmentColors(theme.id, 8, theme.primary, theme.secondary);
  const wedgeStops = colors
    .map((color, index) => `${color} ${index * 45}deg ${(index + 1) * 45}deg`)
    .join(", ");
  const ringColor = theme.id === "beauty-pop" ? "#d99c50" : theme.id === "beauty-editorial" ? "#b99a68" : theme.id === "beauty-rose" ? "#b95f75" : theme.primary;
  const centerTextColor = theme.id === "beauty-rose" ? "#b95f75" : beautyWheelButtonTextColor(theme.id, theme.primary);
  const centerBackground = theme.id === "beauty-rose" ? "#fffdfc" : wheelButtonBackgroundForWhiteText(theme.primary, centerTextColor);

  return (
    <div
      aria-hidden="true"
      data-gallery-art={card ? "wheel" : undefined}
      className={`${card ? `relative mt-auto ${galleryMetrics.wheelBottomGap} self-center` : "absolute bottom-[5%] left-1/2 -translate-x-1/2"} z-10 grid place-items-center rounded-full border-[3px] p-[3px]`}
      style={{ width: "76%", aspectRatio: "1", borderColor: ringColor, backgroundColor: theme.secondary, outline: theme.id === "beauty-pop" ? "none" : "2px solid white", boxShadow: `0 8px 22px color-mix(in srgb, ${theme.primary} 22%, transparent)` }}
    >
      <div
        className="relative size-full rounded-full"
        style={{ backgroundImage: `repeating-conic-gradient(from -22.5deg, transparent 0deg 44deg, rgba(255,255,255,.88) 44deg 45deg), conic-gradient(from -22.5deg, ${wedgeStops})` }}
      >
        <div
          data-testid="beauty-thumbnail-center"
          className="absolute left-1/2 top-1/2 flex size-[2.7rem] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[8px] font-semibold tracking-[0.025em]"
          style={{ background: theme.id === "beauty-pop" ? beautyPopCenterFinish(centerBackground) : beautyCenterFinish(centerBackground), color: centerTextColor, fontFamily: textFontFamily("dm-sans"), ...(theme.id === "beauty-pop" ? beautyPopCenterRelief(ringColor) : beautyCenterRelief(theme.id === "beauty-editorial" ? ringColor : theme.primary)) }}
        >
          <span>JOUER</span>
        </div>
      </div>
      {theme.id === "beauty-pop" ? <BeautyPopRim color={ringColor} /> : null}
      <BeautyWheelPointer color={theme.id === "beauty-pop" ? theme.primary : ringColor} edgeColor={theme.id === "beauty-pop" ? ringColor : undefined} className="absolute left-1/2 -top-2 z-30 h-7 w-5 -translate-x-1/2 overflow-visible" />
    </div>
  );
}

function BeautyThumbnailDecor({ theme }: { theme: BeautyTheme }) {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 size-full" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" focusable="false">
      {theme.id === "beauty-rose" ? <g fill={theme.primary} opacity=".1"><ellipse cx="275" cy="24" rx="62" ry="38" /><ellipse cx="20" cy="145" rx="50" ry="27" /></g> : null}
      {theme.id === "beauty-nude" ? <g fill="none" stroke={theme.primary} strokeLinecap="round"><path d="M226 -18 C300 14 316 51 321 83" opacity=".3" /><path d="M245 -23 C309 7 329 43 334 72" opacity=".18" /><path d="M12 147 C33 151 48 156 61 165" opacity=".16" /></g> : null}
      {theme.id === "beauty-botanical" ? <g fill={theme.primary} opacity=".11"><path d="M-18 115 C19 74 50 78 65 98 C44 129 17 137 -18 115Z" /><path d="M-10 145 C23 115 48 120 61 140 C37 162 15 163 -10 145Z" /><path d="M43 110 C28 121 14 130 -4 137" fill="none" stroke={theme.primary} strokeWidth="1.2" opacity=".48" /></g> : null}
      {theme.id === "beauty-pop" ? <g fill={theme.primary} opacity=".16"><circle cx="24" cy="36" r="18" /><circle cx="68" cy="18" r="6" /><path d="M238 28l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" /></g> : null}
      {theme.id === "beauty-editorial" ? <g><path d="M283 0h37v160h-28" fill={theme.primary} opacity=".06" /><path d="M260 18h40M260 24h26M14 137h44" fill="none" stroke="#b99a68" strokeWidth="1" opacity=".5" /></g> : null}
      {theme.id === "beauty-tech" ? <g fill="none" stroke="#d9ccff"><circle cx="296" cy="34" r="30" opacity=".16" /><circle cx="296" cy="34" r="42" opacity=".1" /><circle cx="45" cy="143" r="1.5" fill="#e8ddff" stroke="none" opacity=".7" /><circle cx="75" cy="26" r="1.5" fill="#e8ddff" stroke="none" opacity=".6" /></g> : null}
    </svg>
  );
}

function EclatWheelThumbnail({ card }: { card: boolean }) {
  return (
    <div
      aria-hidden="true"
      data-testid="eclat-thumbnail-wheel"
      data-gallery-art={card ? "wheel" : undefined}
      className={`${card ? `relative mt-auto ${galleryMetrics.wheelBottomGap} self-center` : "absolute bottom-[5%] left-1/2 -translate-x-1/2"} z-10 grid place-items-center rounded-full border-[5px] border-white p-1 shadow-[0_9px_24px_rgba(222,103,151,0.18)]`}
      style={{ width: "76%", aspectRatio: "1", backgroundImage: `repeating-conic-gradient(from -22.5deg, ${DEFAULT_ROSE_INSTITUT_PRIMARY_COLOR} 0deg 45deg, ${DEFAULT_ROSE_INSTITUT_SECONDARY_COLOR} 45deg 90deg)` }}
    >
      <div className="relative size-full rounded-full border-2 border-[#e78ab0]/50">
        <div data-testid="eclat-thumbnail-pointer" className="absolute left-1/2 top-1 -translate-x-1/2 border-x-[7px] border-t-[13px] border-x-transparent border-t-[#e78ab0]" />
        <div data-testid="eclat-thumbnail-center" className="absolute left-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-white bg-[#003cb4] text-[6px] font-bold tracking-wide text-white shadow-md">
          JOUER
        </div>
      </div>
    </div>
  );
}

export function BeautyWheelTemplateArtwork({ templateId, card = false }: { templateId: BeautyTheme["id"]; card?: boolean }) {
  const theme = BEAUTY_WHEEL_THEMES.find((item) => item.id === templateId)!;
  const nativeBackground = beautyWheelDefaultBackground(theme.id, { mode: "color", color: theme.background });
  return (
    <div className={`relative flex h-full flex-col items-center overflow-hidden px-3 pt-3 text-center ${theme.id === "beauty-rose" ? "okado-rose-powder-surface" : ""}`}
      style={{ position: "relative", backgroundColor: theme.background, backgroundImage: nativeBackground ? "none" : beautyWheelBackground(theme.id, theme.background, theme.primary), color: theme.text }}>
      {nativeBackground ? <Image src={nativeBackground} alt="" fill sizes="320px" data-template-art={theme.id} className="pointer-events-none object-cover" /> : <BeautyThumbnailDecor theme={theme} />}
      <div data-testid="template-sample-brand" className={`relative z-10 min-h-[18px] w-full font-semibold uppercase tracking-[0.06em] ${card ? galleryMetrics.brand : "text-[8px] leading-[1.15]"}`} style={{ color: beautyWheelLogoColor(theme.id) }}>Votre établissement<BeautyLogoRule color={beautyWheelLogoColor(theme.id)} /></div>
      <div data-testid="template-sample-copy" className={card ? "relative z-10 flex min-h-0 w-full flex-1 flex-col items-center justify-center" : "contents"}>
        <div data-testid="template-sample-heading" className={`relative z-10 font-bold ${card ? galleryMetrics.wheelTitle : "mt-2 text-[18px] leading-[1.08]"}`} style={{ fontFamily: textFontFamily(theme.font) }}>{card ? "JOUEZ & GAGNEZ" : "Jouez & gagnez"}</div>
        <div data-testid="template-sample-subtitle" className={`relative z-10 mx-auto max-w-[92%] opacity-90 ${card ? galleryMetrics.wheelSubtitle : "mt-1 text-[8px] leading-[1.25]"}`} style={theme.id === "beauty-pop" ? { color: beautyWheelLogoColor(theme.id) } : undefined}>{card ? "De belles surprises pour votre prochaine visite" : "De belles surprises vous attendent lors de votre prochaine visite"}</div>
      </div>
      <BeautyWheelThumbnail theme={theme} card={card} />
    </div>
  );
}

export function SignatureEclatWheelArtwork({ card = false }: { card?: boolean }) {
  return (
    <div data-testid="eclat-thumbnail" className="relative flex h-full flex-col items-center overflow-hidden px-3 pt-3 text-center" style={{ background: DEFAULT_ROSE_INSTITUT_BACKGROUND_COLOR, color: DEFAULT_ROSE_INSTITUT_TEXT_COLOR }}>
      <div data-testid="template-sample-brand" className={`relative z-10 min-h-[18px] w-full font-semibold uppercase tracking-[0.06em] ${card ? galleryMetrics.brand : "text-[8px] leading-[1.15]"}`}>Votre établissement<BeautyLogoRule color="#003cb4" /></div>
      <div data-testid="template-sample-copy" className={card ? "relative z-10 flex min-h-0 w-full flex-1 flex-col items-center justify-center" : "contents"}>
        <div data-testid="template-sample-heading" className={`relative z-10 font-playfair font-bold ${card ? galleryMetrics.wheelTitle : "mt-2 text-[18px] leading-[1.08]"}`}>{card ? "JOUEZ & GAGNEZ" : "Jouez & gagnez"}</div>
        <div data-testid="template-sample-subtitle" className={`relative z-10 mx-auto max-w-[92%] opacity-90 ${card ? galleryMetrics.wheelSubtitle : "mt-1 text-[8px] leading-[1.25]"}`}>{card ? "De belles surprises pour votre prochaine visite" : "De belles surprises vous attendent lors de votre prochaine visite"}</div>
      </div>
      <EclatWheelThumbnail card={card} />
    </div>
  );
}

export function BeautyWheelTemplateGallery({
  selectedTemplateId,
  onSelect,
}: {
  selectedTemplateId?: GamePageTemplateId;
  onSelect: (templateId: GamePageTemplateId) => void;
}) {
  return (
    <section aria-labelledby="beauty-wheel-templates-title" className="space-y-3">
      <div>
        <h3 id="beauty-wheel-templates-title" className="text-base font-semibold text-carbon">Modèles Beauté</h3>
      </div>
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">
        {BEAUTY_WHEEL_THEMES.map((theme) => {
          return <GameTemplateCard key={theme.id} label={theme.name} description={theme.tagline}
            selected={selectedTemplateId === theme.id} onSelect={() => onSelect(theme.id)}>
            <BeautyWheelTemplateArtwork templateId={theme.id} />
          </GameTemplateCard>;
        })}
        <GameTemplateCard label="Noël rose poudré" description="Boules roses et douceur nacrée"
          selected={selectedTemplateId === "christmas-rose"} onSelect={() => onSelect("christmas-rose")}>
          <ChristmasTemplateThumbnail templateId="christmas-rose" card />
        </GameTemplateCard>
        <GameTemplateCard label="Signature Éclat" description="Lumineux & personnalisable" selected={selectedTemplateId === "rose-institut"}
          onSelect={() => onSelect("rose-institut")}>
          <SignatureEclatWheelArtwork />
        </GameTemplateCard>
      </div>
    </section>
  );
}
