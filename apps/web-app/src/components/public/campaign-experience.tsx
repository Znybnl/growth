"use client";

import Image from "next/image";
import { recordScratchParticipation } from "@/lib/public-participation";
import {
  ArrowRight,
  AtSign,
  Camera,
  Download,
  Gift,
  LoaderCircle,
  Mail,
  Music2,
  Star,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { captureClientProductEvent } from "@/lib/client-product-analytics";
import { downloadGamePreviewImage } from "@/lib/game-preview-image";
import { useProductStepTracking } from "@/components/analytics/product-step-tracking";
import { requiresGoogleClick } from "@/lib/google-click-policy";
import { runOnceForSession } from "@/lib/session-action-guard";
import { BrandMark } from "@/components/brand-mark";
import { CocoricoPromoText } from "@/components/public/cocorico-promo-text";
import { CanadianContestPrivacyNotice, CanadianContestRules } from "@/components/public/canadian-contest-rules";
import { CocoricoWheel } from "@/components/public/cocorico-wheel";
import { ImmersiveWheel } from "@/components/public/immersive-wheel";
import { ImmersiveScratchTicket } from "@/components/public/immersive-scratch-ticket";
import { ScratchGame } from "@/components/public/scratch-game";
import { WheelOfFortune } from "@/components/public/wheel-of-fortune";
import { HalloweenWheelScene } from "@/components/public/halloween-wheel-art";
import { ChristmasWheelScene } from "@/components/public/christmas-wheel-art";
import { christmasWheelDefaultBackground, isChristmasWheelTemplate } from "@/lib/christmas-wheel-themes";
import { christmasScratchTemplate } from "@/lib/christmas-scratch-templates";
import { halloweenScratchTemplate } from "@/lib/halloween-scratch-template";
import { BeautyWheelDecorations } from "@/components/public/beauty-wheel-decorations";
import { BeautyLogoRule } from "@/components/public/beauty-wheel-finishes";
import { beautyWheelBackground, beautyWheelDefaultBackground, isBeautyWheelTemplate } from "@/lib/beauty-wheel-themes";
import { scratchVisualTheme, isImmersiveScratchTemplate as isImmersiveScratchPageTemplate, type ImmersiveScratchTemplateId } from "@/lib/beauty-scratch-templates";
import { RosePowderDecor } from "@/components/public/rose-powder-decor";
import { fluidType } from "@/lib/responsive";
import { textFontClass, textFontFamily, wheelSubtitleFontFamily } from "@/lib/format";
import { userBackgroundGradientStyle, userBackgroundImageFilter, userBackgroundImageStyle } from "@/lib/campaign-background";
import { isMerchantOptimizedImageUrl } from "@/lib/merchant-image-upload";
import {
  campaignLogoTextSizePx,
  campaignWheelBlockSpacingPx,
  clampCampaignLogoSizePercent,
  clampCampaignSpacingPx,
  DEFAULT_WHEEL_SUBTITLE_SPACING_PX,
  defaultWheelSubtitleSpacingForTemplate,
  DEFAULT_SCRATCH_SUBTITLE,
  MAX_BEAUTY_WHEEL_TITLE_LINES,
  limitCampaignSubtitleLines,
  resolveScratchAccent,
  resolveCocoricoPrimaryColor,
  isCocoricoWheelTemplate,
  isRoseInstitutWheelTemplate,
  resolveCocoricoBackgroundColor,
  wheelBackgroundForTemplate,
  restaurantPopBackground,
  classicWheelBackground,
  roseInstitutWheelBackground,
  deriveLighterHex,
  scratchTemplatePrimaryColor,
  scratchTemplateDefaultBackground,
  resolveScratchTemplateTextColor,
  resolvePromoStrokeColor,
} from "@/lib/campaign-defaults";
import { buildWheelVisualSegments } from "@/lib/wheel-segments";
import {
  CreateDrawSessionResult,
  DrawSession,
  FinalizeDrawSessionRequest,
  PublicCampaign,
  PublicDrawResult,
} from "@/lib/types";

type CampaignExperienceProps = {
  campaignId: string;
  initialCampaign: PublicCampaign;
  isPreview?: boolean;
  showPreviewDownload?: boolean;
  previewToken?: string;
};

type ExperienceStage =
  | "idle"
  | "intro"
  | "ready"
  | "collect"
  | "won"
  | "success"
  | "lost"
  | "blocked";

function withHexAlpha(color: string | undefined, alpha: string) {
  const normalized = color?.trim();

  if (!normalized) {
    return `#5b27d9${alpha}`;
  }

  if (/^#[0-9a-f]{3}$/i.test(normalized)) {
    const [, r, g, b] = normalized;
    return `#${r}${r}${g}${g}${b}${b}${alpha}`;
  }

  if (/^#[0-9a-f]{6}$/i.test(normalized)) {
    return `${normalized}${alpha}`;
  }

  return normalized;
}

function buildWheelSegments(campaign: PublicCampaign) {
  return buildWheelVisualSegments(campaign.prizes);
}

function getRestaurantPopTextLines(text: string) {
  const rawLines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Keep French punctuation with the preceding word so it cannot become a lone line.
  const lines = rawLines.reduce<string[]>((normalizedLines, line) => {
    if (/^[!?.,;:]+$/.test(line) && normalizedLines.length > 0) {
      const previousLineIndex = normalizedLines.length - 1;
      normalizedLines[previousLineIndex] = `${normalizedLines[previousLineIndex]}\u00a0${line}`;
      return normalizedLines;
    }

    normalizedLines.push(line);
    return normalizedLines;
  }, []);

  if (lines.length !== 1) {
    return lines;
  }

  const words = lines[0].split(/\s+/).filter(Boolean);

  if (words.length < 3) {
    return lines;
  }

  const joinIndex = words.findIndex((word) => /^(pour|et|puis|avec)$/i.test(word));

  if (joinIndex > 0 && joinIndex < words.length - 1) {
    const secondLine = words.slice(joinIndex).join(" ").replace(/\s+([!?.,;:])/g, "\u00a0$1");
    return [words.slice(0, joinIndex).join(" "), secondLine];
  }

  const lastWord = words.at(-1)?.replace(/\s+([!?.,;:])/g, "\u00a0$1") ?? "";
  return [words.slice(0, -1).join(" "), lastWord];
}

function buildRestaurantPopHeadingLines(text: string) {
  return getRestaurantPopTextLines(text)
    .map((line, lineIndex) => {
      const parts = line.split(/(\s+)/).map((part) => ({
        text: part,
        secondary: lineIndex === 1,
      }));

      return parts;
    });
}

function actionLabel(kind?: PublicCampaign["actions"][number]["kind"]) {
  switch (kind) {
    case "google":
      return "Écrire un avis";
    case "instagram":
      return "Suivez-nous sur Instagram";
    case "facebook":
      return "Voir Facebook";
    case "tiktok":
      return "Voir TikTok";
    case "tripadvisor":
      return "Voir Tripadvisor";
    case "crm":
      return "Découvrir l’offre";
    default:
      return "Ouvrir le lien";
  }
}

function actionIcon(kind?: PublicCampaign["actions"][number]["kind"]) {
  switch (kind) {
    case "google":
      return (
        <span
          className="font-sans text-4xl font-bold leading-none text-[#4285f4]"
          aria-label="Google"
        >
          G
        </span>
      );
    case "instagram":
      return <Camera className="h-9 w-9" aria-hidden="true" />;
    case "facebook":
      return <Users className="h-9 w-9" aria-hidden="true" />;
    case "tiktok":
      return <Music2 className="h-9 w-9" aria-hidden="true" />;
    case "tripadvisor":
      return <Star className="h-9 w-9" aria-hidden="true" />;
    case "crm":
      return <AtSign className="h-9 w-9" aria-hidden="true" />;
    default:
      return <ArrowRight className="h-9 w-9" aria-hidden="true" />;
  }
}

function formatDate(value?: string) {
  if (!value) {
    return null;
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

function PublicModal({
  open,
  compact = false,
  children,
}: {
  open: boolean;
  compact?: boolean;
  children: React.ReactNode;
}) {
  if (!open) {
    return null;
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Fenêtre de participation" className="fixed inset-0 z-40 flex items-end justify-center bg-[#0f1220]/52 px-4 pb-4 pt-10 backdrop-blur-[6px] sm:items-center sm:p-6">
      <div
        className={`max-h-full w-full max-w-[390px] overflow-y-auto rounded-[34px] bg-white text-[#111827] shadow-[0_34px_90px_rgba(18,24,39,0.24)] ${
          compact ? "p-5" : "p-6"
        }`}
      >
        {children}

      </div>
    </div>
  );
}

function RulesModal({
  campaign,
  open,
  onClose,
}: {
  campaign: PublicCampaign;
  open: boolean;
  onClose: () => void;
}) {
  if (!open) {
    return null;
  }

  const prizeRows = campaign.prizes.map((prize) => ({
    ...prize,
    stockLabel:
      prize.remainingQuantity === null
        ? "Illimité"
        : `${Math.max(0, prize.remainingQuantity)} disponible${
            prize.remainingQuantity > 1 ? "s" : ""
          }`,
  }));

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="rules-modal-title" className="fixed inset-0 z-50 flex items-end justify-center bg-[#0f1220]/58 px-4 pb-4 pt-10 backdrop-blur-[6px] sm:items-center sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-[760px] flex-col overflow-hidden rounded-[30px] bg-white text-[#111827] shadow-[0_34px_90px_rgba(18,24,39,0.28)]">
        <div className="flex items-start justify-between gap-4 border-b border-[#edf0f6] px-6 py-5">
          <div>
            <p className="text-xs uppercase tracking-[0.26em] text-[#8b93a5]">
              Conditions d&apos;utilisation
            </p>
            <h2 id="rules-modal-title" className="mt-2 text-2xl font-semibold leading-tight">
              CGU et règlement du jeu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#dfe4ef] px-4 py-2 text-sm font-semibold text-[#111827]"
          >
            Fermer
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-5 text-sm leading-7 text-[#4b5567]">
          {campaign.canadianContest ? <CanadianContestRules campaign={{ ...campaign, canadianContest: campaign.canadianContest }} /> : <>
          <section>
            <h3 className="text-base font-semibold text-[#111827]">
              Préambule et définitions
            </h3>
            <p className="mt-2">
              Le présent document régit les conditions de participation aux jeux-concours
              phygitaux ci-après « le Jeu », déployés en point de vente via la solution
              logicielle Okado.
            </p>
            <p className="mt-2">
              La Société Organisatrice, ci-après « le Marchand », est l&apos;établissement
              professionnel au sein duquel le Jeu est déployé. Elle définit les règles
              spécifiques, les dotations et assume l&apos;entière responsabilité légale de
              l&apos;organisation du Jeu.
            </p>
            <p className="mt-2">
              Le Prestataire Technique, ci-après « l&apos;Éditeur », est la société BRUNELLE
              PEROLS INVESTISSEMENT, éditrice de la solution SaaS Okado, agissant
              exclusivement en tant que fournisseur d&apos;infrastructure technique.
            </p>
            <p className="mt-2">
              Le Participant est toute personne physique, obligatoirement majeure,
              participant au Jeu via le scan d&apos;un QR Code en point de vente.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#111827]">
              Article 1 - Objet et acceptation
            </h3>
            <p className="mt-2">
              La participation au Jeu implique l&apos;acceptation expresse, pleine et entière,
              sans réserve, du présent règlement par le Participant. Ce règlement régit les
              relations entre le Participant et la Société Organisatrice. L&apos;Éditeur de la
              solution Okado est un tiers à cette relation.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#111827]">
              Article 2 - Mécanique du jeu et participation
            </h3>
            <p className="mt-2">
              La participation au Jeu s&apos;effectue exclusivement en scannant le QR Code mis
              à disposition au sein de l&apos;établissement de la Société Organisatrice. Selon
              le paramétrage défini sous la seule responsabilité de la Société
              Organisatrice, le Participant pourra être invité à consulter des liens
              externes, tels que la fiche Google Business Profile de l&apos;établissement.
            </p>
            <p className="mt-2">
              Il est expressément précisé que le dépôt d&apos;un avis en ligne est strictement
              facultatif. Il ne constitue en aucun cas une condition de participation, ni
              une obligation pour valider l&apos;obtention d&apos;un gain. L&apos;Éditeur décline toute
              responsabilité quant à l&apos;utilisation de cette fonctionnalité par la Société
              Organisatrice au regard des conditions d&apos;utilisation des plateformes tierces,
              notamment Google.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#111827]">
              Article 3 - Désignation des gagnants et responsabilité des lots
            </h3>
            <p className="mt-2">
              L&apos;attribution des gains est gérée automatiquement dès la soumission du
              formulaire, via un algorithme de tirage au sort aléatoire tenant compte des
              probabilités et des stocks paramétrés par la Société Organisatrice.
            </p>
            <p className="mt-2">
              La Société Organisatrice est seule responsable de la fourniture, de la
              conformité et de la remise des lots. La responsabilité du Prestataire
              Technique ne saurait être engagée pour toute réclamation relative à une
              rupture de stock, un défaut du lot, un refus de remise par le personnel en
              magasin, ou tout litige lié à l&apos;exécution du Jeu.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#111827]">
              Article 4 - Modalités de récupération des lots
            </h3>
            <p className="mt-2">
              En cas de gain, le Participant reçoit un e-mail de confirmation à l&apos;adresse
              renseignée lors de sa participation, contenant un QR Code unique et personnel.
              Le Participant doit présenter ce QR Code au personnel de la Société
              Organisatrice. La remise du lot n&apos;est définitive qu&apos;après validation de ce QR
              Code par le personnel habilité, par scan direct ou via la plateforme de gestion
              Okado.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#111827]">
              Article 5 - Prévention de la fraude et litiges techniques
            </h3>
            <p className="mt-2">
              La participation est strictement nominative et limitée à une participation par
              jour et par établissement. La Société Organisatrice se réserve le droit
              d&apos;annuler la participation ou de refuser la remise d&apos;un lot à toute personne
              ayant tenté de frauder. En cas de dysfonctionnement technique temporaire de la
              plateforme Okado ou de l&apos;appareil du Participant empêchant la validation,
              aucune compensation ne pourra être exigée.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#111827]">
              Article 6 - Protection des données personnelles
            </h3>
            <p className="mt-2">
              Dans le cadre du Jeu, des données à caractère personnel sont collectées. La
              Société Organisatrice agit en tant que Responsable de traitement. Le
              Prestataire Technique héberge ces données de manière sécurisée pour le compte
              exclusif de la Société Organisatrice.
            </p>
            <p className="mt-2">
              Conformément à la réglementation applicable, le Participant dispose d&apos;un droit
              d&apos;accès, de rectification, de portabilité et d&apos;effacement de ses données. Pour
              exercer ces droits, le Participant doit s&apos;adresser directement à la Société
              Organisatrice par le biais de ses coordonnées habituelles.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#111827]">
              Article 7 - Limites de responsabilité technique
            </h3>
            <p className="mt-2">
              Le Prestataire Technique met en œuvre les moyens nécessaires au bon
              fonctionnement de l&apos;infrastructure du Jeu. Sa responsabilité ne saurait être

              engagée en cas de non-réception de l&apos;e-mail de confirmation de gain due à une
              erreur de saisie, à un filtrage anti-spam, à une défaillance du fournisseur de
              messagerie, à une interruption réseau, au dysfonctionnement du smartphone du
              Participant ou à un bogue technique temporaire.
            </p>
          </section>

          <section>
            <h3 className="text-base font-semibold text-[#111827]">
              Article 8 - Lots, stocks disponibles et probabilités de gain
            </h3>
            <p className="mt-2">
              Les gains sont attribués dans la limite des quantités de stock disponibles au
              moment de la participation. Lorsqu&apos;un lot n&apos;est plus disponible, il ne peut
              plus être attribué, même si sa probabilité de gain est indiquée ci-dessous.
            </p>
            <div className="mt-4 overflow-hidden rounded-[18px] border border-[#e5e9f2]">
              {prizeRows.length ? (
                prizeRows.map((prize) => (
                  <div
                    key={prize.id}
                    className="grid grid-cols-[1fr_auto] gap-3 border-b border-[#eef1f7] px-4 py-3 last:border-b-0"
                  >
                    <div>
                      <p className="font-semibold text-[#111827]">{prize.label}</p>
                      <p className="text-xs text-[#7b8496]">Stock : {prize.stockLabel}</p>
                    </div>
                    <p className="text-right font-semibold text-[#111827]">
                      {prize.probability} %
                    </p>
                  </div>
                ))
              ) : (
                <p className="px-4 py-3 text-[#7b8496]">Aucun lot configuré.</p>
              )}
            </div>
          </section>
          </>}
        </div>
      </div>
    </div>
  );
}

export function CampaignExperience({
  campaignId,
  initialCampaign,
  isPreview = false,
  showPreviewDownload = true,
  previewToken: initialPreviewToken,
}: CampaignExperienceProps) {
  const [campaign, setCampaign] = useState(initialCampaign);
  const [stage, setStage] = useState<ExperienceStage>("idle");
  const [previewImageDownloading, setPreviewImageDownloading] = useState(false);
  const [previewImageError, setPreviewImageError] = useState<string | null>(null);
  const previewRootRef = useRef<HTMLDivElement>(null);
  useProductStepTracking("game_stage_viewed", isPreview ? undefined : stage, { campaignId, gameType: campaign.gameType });
  const [blockedMessage, setBlockedMessage] = useState(
    "Une seule participation est possible par jour. Revenez demain pour tenter votre chance à nouveau.",
  );
  const [drawSession, setDrawSession] = useState<DrawSession | null>(null);
  const resumeState = useRef({ blocked: false, captured: false, failed: false });
  const openingRequest = useRef<{ url: string; promise: Promise<void> } | null>(null);
  const submittingContact = useRef(false);
  const marketingVisitId = useRef<string | null>(null);
  const marketingClickToken = useRef<string | null>(null);
  const marketingClickRequest = useRef<Promise<void> | null>(null);
  const [marketingClickRecorded, setMarketingClickRecorded] = useState(false);
  const [marketingClickDelayElapsed, setMarketingClickDelayElapsed] = useState(false);
  const marketingClickDelayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const launchingGame = useRef(false);
  const scratchParticipationSession = useRef<string | null>(null);
  const scratchRevealSession = useRef<string | null>(null);
  const [previewToken, setPreviewToken] = useState<string | null>(initialPreviewToken ?? null);
  const [previewResult, setPreviewResult] = useState<Pick<CreateDrawSessionResult, "prize"> | null>(null);
  const [drawResult, setDrawResult] = useState<PublicDrawResult | null>(null);
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [contactCaptured, setContactCaptured] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionVisited, setActionVisited] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [autoSpinKey, setAutoSpinKey] = useState<string | null>(null);
  const previewTokenRequestRef = useRef<Promise<string> | null>(null);

  async function downloadPreviewImage() {
    const target = previewRootRef.current;
    if (!target || previewImageDownloading) return;
    setPreviewImageDownloading(true);
    setPreviewImageError(null);
    try {
      await downloadGamePreviewImage(target, document);
    } catch {
      setPreviewImageError("Impossible de préparer le PNG. Vérifiez le chargement du jeu puis réessayez.");
    } finally {
      setPreviewImageDownloading(false);
    }
  }

  const segments = useMemo(() => buildWheelSegments(campaign), [campaign]);
  const winningSegmentId =
    previewResult?.prize?.id ??
    drawResult?.prize?.id ??
    segments.find((segment) => segment.tone === "lose")?.id ??
    "lose-0";
  // The public API exposes only the marketing action for the current visit.
  // E-mail capture is a separate, optional pre-game step.
  const currentAction = campaign.actions[0];
  const googleClickPending =
    requiresGoogleClick(campaign.googleClickRequired, currentAction?.kind) &&
    !(isPreview ? actionVisited : marketingClickRecorded && marketingClickDelayElapsed);
  const requiresContactCapture = campaign.emailCaptureEnabled;
  const isContactOnlySuccess = stage === "success" && Boolean(drawResult) && !drawResult?.prize;
  const scratchLabel = previewResult?.prize?.label ?? "Perdu :(";
  const redemptionCode = drawResult?.lead.redemptionCode;
  const previewUsageConditions = previewResult?.prize?.usageConditions?.trim();
  const resolvedUsageConditions =
    drawResult?.prize?.usageConditions?.trim() || previewUsageConditions || "";
  const qrPath = redemptionCode
    ? `/api/public/redeem/${encodeURIComponent(redemptionCode)}/qr`
    : "";
  const availableDate = formatDate(drawResult?.lead.rewardAvailableAt);
  const expiryDate = formatDate(drawResult?.lead.rewardExpiresAt);
  const pageTemplate = campaign.presentation.layout.templateId ?? "classic";
  const isClassicTemplate = campaign.presentation.layout.templateId === "classic" || !campaign.presentation.layout.templateId;
  const isSignatureTemplate = pageTemplate === "restaurant-pop" || pageTemplate === "signature-glossy";
  const isRoseInstitutTemplate = isRoseInstitutWheelTemplate(pageTemplate);
  const isBeautyTemplate = isBeautyWheelTemplate(pageTemplate);
  const centerBeautyEditorialTitle = campaign.gameType === "wheel" && pageTemplate === "beauty-editorial";
  const isCocoricoTemplate = isCocoricoWheelTemplate(pageTemplate);
  const isCocoricoDuoTemplate = pageTemplate === "cocorico-duo-wheel";
  const isCosmicTemplate = pageTemplate === "cosmic-orbit";
  const isSunburstTemplate = pageTemplate === "sunburst-festival";
  const isImmersiveTemplate = isCosmicTemplate || isSunburstTemplate;
  const isScratchVaultTemplate = pageTemplate === "scratch-vault";
  const isScratchConfettiTemplate = pageTemplate === "scratch-confetti";
  const isScratchCoralTemplate = pageTemplate === "scratch-coral";
  const isScratchLilacTemplate = pageTemplate === "scratch-lilac";
  const isScratchSunburstTemplate = pageTemplate === "scratch-sunburst";
  const templateScratchTheme = scratchVisualTheme(pageTemplate);
  const isImmersiveScratchTemplate = isImmersiveScratchPageTemplate(pageTemplate);
  const isTravelScratch = campaign.gameType === "scratch" && pageTemplate.startsWith("travel-scratch-");
  const scratchAccent =
    campaign.gameType === "scratch"
      ? resolveScratchAccent(campaign.accent, pageTemplate)
      : campaign.accent;
  const primaryColor = campaign.gameType === "scratch"
    ? scratchTemplatePrimaryColor(scratchAccent.signal, pageTemplate)
    : campaign.presentation.wheel.loseColor ?? campaign.accent.signal;
  const secondaryColor = campaign.presentation.wheel.winColor ?? "#073b72";
  const pageBackgroundColor = isCocoricoDuoTemplate
    ? wheelBackgroundForTemplate(pageTemplate, campaign.presentation.background.color, primaryColor)
    : campaign.presentation.background.color;
  const headingTextColor =
    isCosmicTemplate || isCocoricoTemplate
      ? "#f8fbff"
      : campaign.gameType === "scratch" && !pageTemplate.startsWith("travel-scratch-") &&
          campaign.presentation.heading.textColor.toLowerCase() === "#1f2937"
        ? resolveScratchTemplateTextColor(scratchAccent.ink, pageTemplate)
      : campaign.gameType === "scratch"
        ? resolveScratchTemplateTextColor(campaign.presentation.heading.textColor, pageTemplate)
      : campaign.presentation.heading.textColor;
  const logoTextColor = campaign.gameType === "scratch"
    ? resolveScratchTemplateTextColor(campaign.presentation.logo.textColor ?? headingTextColor, pageTemplate)
    : campaign.presentation.logo.textColor ?? headingTextColor;
  const logoSizePercent = clampCampaignLogoSizePercent(campaign.presentation.logo.sizePercent);
  const logoWidthPx = Math.round(
    Math.max(56, Math.min(720, logoSizePercent * 3)),
  );
  const logoTextSizePx = Math.round(campaignLogoTextSizePx(logoSizePercent, campaign.gameType) * (isBeautyTemplate || isRoseInstitutTemplate ? 0.9 : 1));
  const isRosePowderTemplate = pageTemplate === "beauty-rose";
  const isHalloweenTemplate = campaign.gameType === "wheel" && pageTemplate === "halloween-gold";
  const safeSubtitle = limitCampaignSubtitleLines(
    campaign.subtitle,
    campaign.gameType === "wheel" && isBeautyTemplate ? MAX_BEAUTY_WHEEL_TITLE_LINES : undefined,
  );
  const wheelSubtitle = campaign.gameType === "wheel"
    ? limitCampaignSubtitleLines(campaign.presentation.layout.wheelSubtitle ?? "")
    : "";
  const logoAlignmentClass =
    campaign.presentation.logo.align === "left"
      ? "justify-start"
      : campaign.presentation.logo.align === "right"
        ? "justify-end"
        : "justify-center";
  const headingAlignmentClass =
    campaign.presentation.heading.align === "left"
      ? "text-left"
      : campaign.presentation.heading.align === "right"
        ? "text-right"
        : "text-center";
  const headingFontClass = textFontClass(campaign.presentation.heading.fontFamily);
  const showBottomState =
    !isImmersiveScratchTemplate &&
    ((stage === "idle" && campaign.gameType !== "wheel") ||
      (stage === "ready" && campaign.gameType !== "wheel"));
  const isPreGameLeadCapture = requiresContactCapture && !drawSession;

  useEffect(() => {
    const previewQuery = isPreview
      ? "?preview=1" + (previewToken ? "&previewToken=" + encodeURIComponent(previewToken) : "")
      : "";
    const url = "/api/public/campaign/" + campaignId + previewQuery;
    if (openingRequest.current?.url === url) return;

    async function loadCampaign() {
      const response = await fetch(url);

      if (!response.ok) {
        resumeState.current.failed = true;
        return;
      }

      const payload = (await response.json()) as {
        campaign: Pick<PublicCampaign, "actions">;
        blockedMessage?: string;
        contact?: { firstName: string; email: string; marketingConsent: boolean } | null;
        clickToken?: string;
      };
      setCampaign((currentCampaign) => ({
        ...currentCampaign,
        actions: payload.campaign.actions,
      }));
      if (payload.blockedMessage) { resumeState.current.blocked = true; setBlockedMessage(payload.blockedMessage); setStage("blocked"); return; }
      if (payload.contact) { resumeState.current.captured = true; setFirstName(payload.contact.firstName); setEmail(payload.contact.email); setMarketingConsent(payload.contact.marketingConsent); setContactCaptured(true); }
      if (payload.clickToken) { marketingClickToken.current = payload.clickToken; setMarketingClickRecorded(true); setMarketingClickDelayElapsed(true); setActionVisited(true); }
    }

    openingRequest.current = { url, promise: loadCampaign().catch(() => { resumeState.current.failed = true; }) };
  }, [campaignId, isPreview, previewToken]);

  useEffect(() => () => {
    if (marketingClickDelayTimer.current !== null) {
      clearTimeout(marketingClickDelayTimer.current);
    }
  }, []);

  async function ensurePreviewToken() {
    if (!isPreview) return null;
    if (previewToken) return previewToken;

    if (previewTokenRequestRef.current) {
      return previewTokenRequestRef.current;
    }

    const request = fetch("/api/public/preview-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId }),
    })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as {
          token?: string;
          error?: string;
        } | null;
        if (!response.ok || !payload?.token) {
          throw new Error(payload?.error ?? "La prévisualisation est indisponible.");
        }
        setPreviewToken(payload.token);
        return payload.token;
      })
      .finally(() => {
        previewTokenRequestRef.current = null;
      });

    previewTokenRequestRef.current = request;
    return request;
  }

  async function trackEvent(
    eventType: string,
    leadId?: string,
    metadata?: Record<string, string | number | boolean | null>,
  ) {
    if (isPreview) return;
    await openingRequest.current?.promise;
    await fetch("/api/public/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId,
        leadId,
        eventType,
        metadata,
      }),
    });
  }

  function trackMarketingClick() {
    if (!currentAction) return;
    setActionVisited(true);
    if (isPreview || marketingClickRequest.current) return;
    captureClientProductEvent("marketing_action_clicked", {
      campaignId,
      gameType: campaign.gameType,
      actionKind: currentAction.kind,
    });
    marketingVisitId.current ??= crypto.randomUUID();
    marketingClickRequest.current = (async () => {
      try {
        await openingRequest.current?.promise;
        const response = await fetch("/api/public/event", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ campaignId, eventType: currentAction.kind === "google" ? "review_clicked" : "social_clicked",
            metadata: { actionId: currentAction.id, eventId: crypto.randomUUID(), sessionId: marketingVisitId.current } }),
        });
        const payload = await response.json();
        if (!response.ok || typeof payload.marketingClickToken !== "string") throw new Error("Clic non enregistré");
        marketingClickToken.current = payload.marketingClickToken;
        setMarketingClickRecorded(true);
        if (marketingClickDelayTimer.current === null) {
          marketingClickDelayTimer.current = setTimeout(() => {
            setMarketingClickDelayElapsed(true);
            marketingClickDelayTimer.current = null;
          }, 5_000);
        }
        setError(null);
      } catch {
        if (requiresGoogleClick(campaign.googleClickRequired, currentAction.kind)) {
          setError("Le clic n’a pas pu être enregistré. Cliquez à nouveau sur « Écrire un avis » pour réessayer.");
        }
      } finally { marketingClickRequest.current = null; }
    })();
  }

  async function prepareSession(nextStage: ExperienceStage = "ready") {
    setError(null);
    setIsLoading(true);


    try {
      await openingRequest.current?.promise;
      const activePreviewToken = await ensurePreviewToken();
      const response = await fetch("/api/public/draw/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId, previewToken: activePreviewToken, marketingClickToken: marketingClickToken.current ?? undefined }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
          code?: string;
        } | null;
        if (payload?.code === "already_played_today") {
          setBlockedMessage(
            payload.error ?? "Vous avez déjà participé à cette animation. Réessayez plus tard.",
          );
          setStage("blocked");
          return;
        }
        throw new Error(payload?.error ?? "Impossible de préparer la partie.");
      }

      const payload = (await response.json()) as Omit<CreateDrawSessionResult, "campaign">;
      setPreviewResult({ prize: payload.prize });
      setDrawSession(payload.session);
      setStage(nextStage);
    } catch (sessionError) {
      if (!isPreview) captureClientProductEvent("game_request_failed", { campaignId, gameType: campaign.gameType, operation: "prepare", errorType: "request_failed" });
      setError(
        sessionError instanceof Error ? sessionError.message : "Une erreur est survenue.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function openActionAndTrack() {
    await openingRequest.current?.promise;
    setError(null);

    if (resumeState.current.blocked) return;
    if (resumeState.current.failed) { setError("Impossible de reprendre votre visite. Rechargez la page pour réessayer."); setStage("intro"); return; }
    if (requiresContactCapture && !contactCaptured && !resumeState.current.captured) {
      setStage("collect");
      await trackEvent("form_started");
      return;
    }

    if (drawSession) {
      setStage("intro");
      return;
    }

    // An optional marketing action must never reserve a prize or gate access
    // to the game. The draw session is prepared only when the player chooses
    // to play.
    setStage("intro");
  }

  async function launchPreparedGame() {
    if (launchingGame.current) return;
    launchingGame.current = true;
    try {
      await marketingClickRequest.current;
      if (!drawSession) {
        await prepareSession("ready");
        setAutoSpinKey(`spin-${Date.now()}`);
        return;
      }
      setStage("ready");
      setAutoSpinKey(`spin-${drawSession.id}`);
    } finally { launchingGame.current = false; }
  }

  async function finalizeParticipant() {
    if (!drawSession) {
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const payload: FinalizeDrawSessionRequest = {
        sessionId: drawSession.id,
        firstName,
        email,
        marketingConsent,
        previewSessionToken: drawSession.previewSessionToken,
      };
      const response = await fetch("/api/public/draw/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const failure = (await response.json().catch(() => null)) as {
          error?: string;
          code?: string;
        } | null;
        if (failure?.code === "participation_cooldown") {
          setBlockedMessage(
            failure.error ?? "Vous avez déjà participé à cette animation. Revenez plus tard.",
          );
          setStage("blocked");
          return;
        }
        throw new Error(failure?.error ?? "Impossible d’enregistrer vos coordonnées.");
      }

      const result = (await response.json()) as PublicDrawResult;
      setDrawResult(result);
      setCampaign((currentCampaign) => ({
        ...currentCampaign,
        actions: result.campaign.actions,
      }));
      // Only players who supplied their details before playing need the
      // announcement step. The winner form already announces the prize.
      setStage(result.prize && contactCaptured ? "won" : "success");
    } catch (submitError) {
      if (!isPreview) captureClientProductEvent("game_request_failed", { campaignId, gameType: campaign.gameType, operation: "finalize", errorType: "request_failed" });
      setError(
        submitError instanceof Error ? submitError.message : "Une erreur est survenue.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function submitWinnerForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (requiresContactCapture && !marketingConsent) {
      setError("Votre consentement est obligatoire pour participer à cette campagne.");
      return;
    }

    if (!drawSession && requiresContactCapture) {
      setError(null);
      if (!isPreview) {
        if (submittingContact.current) return;
        submittingContact.current = true;
        setIsLoading(true);
        try {
          await openingRequest.current?.promise;
          const response = await fetch("/api/public/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ campaignId, firstName, email, marketingConsent }),
          });
          if (!response.ok) {
            const failure = await response.json().catch(() => null);
            if (failure?.code === "participation_cooldown") { setBlockedMessage(failure.error); setStage("blocked"); return; }
            throw new Error(failure?.error ?? "Impossible d’enregistrer vos coordonnées.");
          }
        } catch (failure) {
          setError(failure instanceof Error ? failure.message : "Impossible d’enregistrer vos coordonnées.");
          return;
        } finally {
          submittingContact.current = false;
          setIsLoading(false);
        }
      }
      setContactCaptured(true);

      if (currentAction) {
        setStage("intro");
      } else {
        await prepareSession("ready");
      }

      return;
    }

    await finalizeParticipant();
  }

  async function handleGameReveal() {
    if (requiresContactCapture) {
      await finalizeParticipant();
      return;
    }

    if (previewResult?.prize) {
      setStage("collect");
      await trackEvent("form_started");
      return;
    }

    void trackEvent("game_lost");
    setStage("lost");
  }

  function handleScratchStart() {
    if (isPreview || !drawSession) return;
    runOnceForSession(scratchParticipationSession, drawSession.id, () => {
      void recordScratchParticipation(drawSession);
    });
  }

  function handleScratchReveal() {
    if (!drawSession) return;
    runOnceForSession(scratchRevealSession, drawSession.id, () => {
      void handleGameReveal();
    });
  }

  function revealScratchWithoutGesture() {
    if (!drawSession || stage !== "ready") return;
    handleScratchStart();
    handleScratchReveal();
  }

  const managedBackgroundUrl = campaign.presentation.background.mode === "image" &&
    isMerchantOptimizedImageUrl(campaign.presentation.background.imageUrl)
    ? campaign.presentation.background.imageUrl
    : null;
  const hasCustomSelectedBackground = campaign.presentation.background.mode === "gradient" || (campaign.presentation.background.mode === "image" && Boolean(campaign.presentation.background.imageUrl));
  const hasCustomGradient = campaign.presentation.background.mode === "gradient";
  const nativeWheelBackgroundUrl = !hasCustomGradient && campaign.gameType === "wheel"
    ? isChristmasWheelTemplate(pageTemplate)
      ? christmasWheelDefaultBackground(pageTemplate, {
          color: campaign.presentation.background.color,
          imageUrl: campaign.presentation.background.mode === "image" ? campaign.presentation.background.imageUrl : undefined,
        }) ?? undefined
      : beautyWheelDefaultBackground(pageTemplate, campaign.presentation.background)
    : null;
  const templateDefaultBackground = hasCustomGradient ? undefined : scratchTemplateDefaultBackground(pageTemplate, campaign.presentation.background);
  const nativeChristmasScratchBackground = !hasCustomGradient && campaign.gameType === "scratch" && (christmasScratchTemplate(pageTemplate) || halloweenScratchTemplate(pageTemplate)) ? templateDefaultBackground : undefined;
  const nativeTemplateScratchBackground = templateScratchTheme && !christmasScratchTemplate(pageTemplate) && !halloweenScratchTemplate(pageTemplate) && !hasCustomSelectedBackground
    ? templateScratchTheme.background
    : undefined;
  const backgroundStyle =
    hasCustomGradient
      ? userBackgroundGradientStyle(campaign.presentation.background.gradient)
      : nativeTemplateScratchBackground || nativeWheelBackgroundUrl || nativeChristmasScratchBackground
      ? "none"
      : managedBackgroundUrl
        ? "none"
      : campaign.presentation.background.mode === "image" &&
    campaign.presentation.background.imageUrl
      ? userBackgroundImageStyle(
          campaign.presentation.background.imageUrl,
          campaign.presentation.background.darkenPercent,
        )
      : templateDefaultBackground
        ? `url("${templateDefaultBackground}")`
      : christmasScratchTemplate(pageTemplate) || isChristmasWheelTemplate(pageTemplate) ? "none"
      : isScratchVaultTemplate
        ? `radial-gradient(circle at 50% 108%, ${withHexAlpha(primaryColor, "58")} 0 27%, transparent 48%), radial-gradient(circle at 15% 10%, ${withHexAlpha(secondaryColor, "4d")} 0 12%, transparent 22%), linear-gradient(155deg, #071126b8 0%, #111b3b99 56%, #071126b8 100%)`
        : isScratchConfettiTemplate
          ? `radial-gradient(circle at 12% 9%, ${withHexAlpha(primaryColor, "52")} 0 10%, transparent 11%), radial-gradient(circle at 94% 12%, ${withHexAlpha(secondaryColor, "30")} 0 12%, transparent 13%), linear-gradient(180deg, #f59e0b99 0%, #f9731680 58%, #ea580c99 100%)`
        : isScratchCoralTemplate
          ? `radial-gradient(ellipse at 50% 112%, ${withHexAlpha(primaryColor, "36")} 0 8%, transparent 56%), radial-gradient(circle at 50% 0%, ${withHexAlpha(primaryColor, "24")} 0 18%, transparent 42%), linear-gradient(180deg, #fffaf580 0%, #ffffff66 72%, #fff3e880 100%)`
        : isScratchLilacTemplate
          ? `radial-gradient(circle at 50% 0%, ${withHexAlpha(primaryColor, "2c")} 0 20%, transparent 44%), linear-gradient(180deg, #fffaff80 0%, #f7edff80 100%)`
        : isScratchSunburstTemplate
          ? `repeating-conic-gradient(from -18deg at 50% -2%, ${withHexAlpha(primaryColor, "52")} 0deg 12deg, transparent 12deg 24deg), linear-gradient(180deg, #fff4bf99 0%, #ffdc5880 68%, #fff0c599 100%)`
        : isCosmicTemplate
        ? `radial-gradient(circle at 50% 112%, ${withHexAlpha(primaryColor, "52")} 0 24%, transparent 43%), radial-gradient(circle at 9% 12%, ${withHexAlpha(secondaryColor, "2b")} 0 14%, transparent 25%), linear-gradient(155deg, #07142e 0%, #0b1d42 55%, #071126 100%)`
        : isSunburstTemplate
          ? `radial-gradient(circle at 12% 10%, ${withHexAlpha(primaryColor, "33")} 0 12%, transparent 13%), radial-gradient(circle at 94% 18%, ${withHexAlpha(secondaryColor, "38")} 0 14%, transparent 15%), linear-gradient(180deg, #fffdf5 0%, #fff8e8 56%, #fff2ce 100%)`
        : isSignatureTemplate
        ? restaurantPopBackground(campaign.presentation.background.color, primaryColor)
        : isClassicTemplate
        ? classicWheelBackground(primaryColor)
        : isRoseInstitutTemplate
        ? roseInstitutWheelBackground(campaign.presentation.background.color)
        : isBeautyTemplate
        ? beautyWheelBackground(pageTemplate, campaign.presentation.background.color, primaryColor)
        : isCocoricoDuoTemplate
        ? `linear-gradient(${pageBackgroundColor}, ${pageBackgroundColor})`
        : isCocoricoTemplate
        ? `radial-gradient(circle at 12% 12%, ${withHexAlpha(deriveLighterHex(resolveCocoricoBackgroundColor(campaign.presentation.background.color), 0.32), "e6")} 0 10%, transparent 11%), radial-gradient(circle at 90% 18%, ${withHexAlpha(deriveLighterHex(resolveCocoricoBackgroundColor(campaign.presentation.background.color), 0.12), "b3")} 0 16%, transparent 17%), linear-gradient(160deg, ${resolveCocoricoBackgroundColor(campaign.presentation.background.color)} 0%, ${resolveCocoricoBackgroundColor(campaign.presentation.background.color)} 48%, #063d78 100%)`
        : `radial-gradient(circle at 50% 50%, ${withHexAlpha(primaryColor, "33")}, transparent 50%), linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.08))`;
  const restaurantPopHeadingLines = buildRestaurantPopHeadingLines(safeSubtitle);

  const headingFontSize = isBeautyTemplate
    ? `${campaign.presentation.heading.fontSizePx}px`
    : fluidType(campaign.presentation.heading.fontSizePx, {
        minRatio: 0.82,
        maxRatio: 1.08,
        viewportStep: 0.3,
      });
  const buttonFontSize = fluidType(campaign.presentation.button.textSizePx, {
    minRatio: 0.86,
    maxRatio: 1.08,
    viewportStep: 0.24,
  });
  const publicCtaLabel = campaign.ctaLabel?.trim() || "Jouer";
  // Keep the brand mark anchored at the same distance from the top for every
  // game mechanic. Scratch templates render the logo inside their ticket
  // component, but that component now uses the same top spacing as the wheel.
  const pageTopPaddingClass = isImmersiveScratchTemplate ? "pt-0" : isBeautyTemplate ? "pt-8 sm:pt-10" : "pt-12 sm:pt-14";
  const hasFlexibleWheelLayout = campaign.gameType === "wheel" && (isBeautyTemplate || isClassicTemplate || isSignatureTemplate);

  return (
    <div
      ref={previewRootRef}
      className={`okado-public-experience relative min-h-screen ${isTravelScratch ? "flex flex-col overflow-x-hidden" : "overflow-hidden"} ${pageTemplate === "beauty-rose" ? "okado-rose-powder-surface" : ""}`}
      data-template-id={pageTemplate}
      data-replay-visible={isPreview ? "" : undefined}
      style={{
        backgroundColor: isHalloweenTemplate ? "#050403" : pageBackgroundColor,
        backgroundImage: isHalloweenTemplate ? "none" : backgroundStyle,
        backgroundPosition: "center",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        fontFamily: textFontFamily(campaign.presentation.heading.fontFamily),
      }}
    >
      {managedBackgroundUrl && !isHalloweenTemplate && !halloweenScratchTemplate(pageTemplate) ? (
        <Image
          src={managedBackgroundUrl}
          alt=""
          fill
          sizes="100vw"
          priority
          className="pointer-events-none absolute inset-0 z-0 object-cover"
          style={{
            filter: userBackgroundImageFilter(campaign.presentation.background.darkenPercent),
          }}
        />
      ) : null}
      {nativeTemplateScratchBackground || nativeWheelBackgroundUrl || nativeChristmasScratchBackground ? (
        <Image
          src={nativeWheelBackgroundUrl ?? nativeChristmasScratchBackground ?? nativeTemplateScratchBackground!}
          alt=""
          fill
          priority
          sizes="100vw"
          data-template-art={pageTemplate}
          className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
        />
      ) : null}
      {(isBeautyTemplate || isRoseInstitutTemplate) && !isRosePowderTemplate && !nativeWheelBackgroundUrl && !hasCustomSelectedBackground ? (
        <BeautyWheelDecorations templateId={pageTemplate} primaryColor={primaryColor} />
      ) : null}
      {isPreview ? (
        <div
          data-preview-banner
          role="status"
          className="sticky top-0 z-50 flex min-h-11 flex-wrap items-center justify-center gap-2 border-b border-[#d7a91f] bg-[#f4c14a] px-3 py-1 text-center text-xs font-semibold tracking-[0.01em] text-[#111827] shadow-[0_8px_24px_rgba(122,91,0,0.22)] sm:justify-between sm:px-4 sm:text-sm"
        >
          <span>Mode prévisualisation — cette participation est simulée et n&apos;affecte ni vos statistiques ni vos stocks.</span>
          {showPreviewDownload ? <button type="button" onClick={() => void downloadPreviewImage()} disabled={previewImageDownloading} aria-busy={previewImageDownloading} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#111827]/20 bg-white/80 px-2.5 py-1.5 font-semibold disabled:opacity-60" style={{ lineHeight: 1 }}>
            {previewImageDownloading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
            Télécharger l’aperçu
          </button> : null}
          {previewImageError ? <span role="alert" className="basis-full text-red-900">{previewImageError}</span> : null}
        </div>
      ) : null}
      {pageTemplate === "beauty-rose" && !nativeWheelBackgroundUrl && campaign.presentation.background.mode !== "image" ? <RosePowderDecor primaryColor={primaryColor} /> : null}
      {isSunburstTemplate || isCosmicTemplate || isScratchVaultTemplate || isScratchConfettiTemplate || isScratchCoralTemplate || isScratchLilacTemplate || isScratchSunburstTemplate ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute right-0 top-[18%] h-28 w-16 opacity-35"
            style={{
              backgroundImage: `radial-gradient(circle, ${withHexAlpha(primaryColor, isCosmicTemplate || isScratchVaultTemplate ? "70" : "40")} 1.8px, transparent 2px)`,
              backgroundSize: "12px 12px",
            }}
          />
          <div
            className="absolute -bottom-10 -left-12 h-48 w-48 rounded-full opacity-80"
            style={{ background: withHexAlpha(primaryColor, isCosmicTemplate || isScratchVaultTemplate ? "2e" : "22") }}
          />
        </div>
      ) : null}
      {campaign.gameType === "wheel" && isChristmasWheelTemplate(pageTemplate) ? <ChristmasWheelScene templateId={pageTemplate}
        background={{ color: campaign.presentation.background.color, imageUrl: campaign.presentation.background.mode === "image" ? campaign.presentation.background.imageUrl : undefined, gradient: campaign.presentation.background.mode === "gradient" ? campaign.presentation.background.gradient : undefined }}
        logoMode={campaign.logoMode} logoText={campaign.logoText ?? campaign.merchantLogoText} logoUrl={campaign.logoUrl}
        logoWidthPx={logoWidthPx} logoTextSizePx={logoTextSizePx} logoTextColor={logoTextColor} logoAlign={campaign.presentation.logo.align} logoBottomSpacingPx={clampCampaignSpacingPx(campaign.presentation.logo.marginBottomPx)}
        title={safeSubtitle} titleColor={headingTextColor} titleFontSizePx={campaign.presentation.heading.fontSizePx} titleFontFamily={textFontFamily(campaign.presentation.heading.fontFamily)} titleFontWeight={campaign.presentation.heading.fontWeight ?? 500} titleAlign={campaign.presentation.heading.align}
        renderBackgroundArt={false}
        secondaryText={wheelSubtitle} subtitleSpacingPx={clampCampaignSpacingPx(campaign.presentation.layout.subtitleSpacingPx)} blockSpacingPx={clampCampaignSpacingPx(campaign.presentation.layout.blockSpacingPx)} publicPage>
        <WheelOfFortune key={`${campaign.id}-${drawSession?.id ?? "idle"}`} accent={campaign.accent} pageTemplate={pageTemplate} wheelStyle={campaign.presentation.wheel} buttonStyle={campaign.presentation.button}
          segments={segments} winningSegmentId={winningSegmentId} canSpin={stage === "ready"} buttonEnabled={stage === "idle" || stage === "ready"} buttonLabel="JOUER"
          onButtonClick={() => void openActionAndTrack()} autoSpinKey={autoSpinKey} onSpinEnd={() => void handleGameReveal()} />
      </ChristmasWheelScene> : isHalloweenTemplate ? <HalloweenWheelScene logoMode={campaign.logoMode} logoText={campaign.logoText ?? campaign.merchantLogoText} logoUrl={campaign.logoUrl}
        logoWidthPx={logoWidthPx} logoTextSizePx={logoTextSizePx} logoTextColor={logoTextColor} logoAlign={campaign.presentation.logo.align} titleAlign={campaign.presentation.heading.align} logoBottomSpacingPx={clampCampaignSpacingPx(campaign.presentation.logo.marginBottomPx)}
        title={safeSubtitle} titleFontSizePx={campaign.presentation.heading.fontSizePx} titleFontFamily={textFontFamily(campaign.presentation.heading.fontFamily)} titleFontWeight={campaign.presentation.heading.fontWeight ?? 500}
        secondaryText={wheelSubtitle} subtitleSpacingPx={clampCampaignSpacingPx(campaign.presentation.layout.subtitleSpacingPx)} blockSpacingPx={clampCampaignSpacingPx(campaign.presentation.layout.blockSpacingPx)}>
        <WheelOfFortune key={`${campaign.id}-${drawSession?.id ?? "idle"}`} accent={campaign.accent} pageTemplate="halloween-gold" segments={segments} winningSegmentId={winningSegmentId}
          canSpin={stage === "ready"} buttonEnabled={stage === "idle" || stage === "ready"} buttonLabel="JOUER" onButtonClick={() => void openActionAndTrack()}
          autoSpinKey={autoSpinKey} onSpinEnd={() => void handleGameReveal()} />
      </HalloweenWheelScene> : <div className={`relative z-10 mx-auto flex ${isTravelScratch ? "flex-1" : hasFlexibleWheelLayout ? isPreview ? "min-h-[calc(100dvh-44px)]" : "min-h-dvh" : isImmersiveScratchTemplate ? isPreview ? "min-h-[calc(100dvh-44px)]" : "min-h-dvh" : isPreview ? "h-[calc(100dvh-44px)] min-h-[560px]" : "h-screen"} w-full flex-col ${isTravelScratch ? "overflow-visible pb-0 px-0" : isImmersiveScratchTemplate ? "overflow-hidden pb-0 px-4 sm:px-6" : isBeautyTemplate ? "overflow-visible pb-8 px-4 sm:px-6" : hasFlexibleWheelLayout ? "overflow-visible pb-16 px-4 sm:px-6" : "overflow-hidden pb-0 px-4 sm:px-6"} ${pageTopPaddingClass}`}>
        {!isImmersiveScratchTemplate && ((campaign.logoMode === "image" && campaign.logoUrl) ||
        campaign.logoMode === "text" ||
        campaign.gameType === "scratch") ? (
          <div className={`flex ${logoAlignmentClass}`}>
            <div style={{ marginBottom: `${clampCampaignSpacingPx(campaign.presentation.logo.marginBottomPx)}px` }}>
              <BrandMark
                logoText={campaign.logoText ?? campaign.merchantLogoText}
                logoUrl={campaign.logoMode === "image" ? campaign.logoUrl : undefined}
                size="lg"
                variant="transparent"
                imageWidthPx={logoWidthPx}
                textSizePx={isRosePowderTemplate || isRoseInstitutTemplate ? Math.round(logoTextSizePx * 0.9) : logoTextSizePx}
                textClassName="text-2xl"
                textColor={logoTextColor}
                textFontWeight={isRosePowderTemplate ? 600 : undefined}
              />
              {campaign.gameType === "wheel" && campaign.logoMode === "text" && (isBeautyTemplate || isRoseInstitutTemplate) ? <BeautyLogoRule color={logoTextColor} /> : null}
            </div>
          </div>
        ) : null}

        {campaign.logoMode === "none" ||
        (campaign.logoMode === "image" && !campaign.logoUrl) && !isImmersiveScratchTemplate ? (
          <div aria-hidden="true" className="h-5" />
        ) : null}

        {!isImmersiveScratchTemplate ? (
        <div className={headingAlignmentClass}>
          {isCocoricoTemplate || isSignatureTemplate || isClassicTemplate ? <CocoricoPromoText
            text={safeSubtitle.trim() || DEFAULT_SCRATCH_SUBTITLE}
            fontSize={headingFontSize}
            fontFamily={textFontFamily(campaign.presentation.heading.fontFamily)}
            fontWeight={isCocoricoTemplate ? undefined : isClassicTemplate ? 850 : 700}
            textColor={isCocoricoTemplate ? undefined : headingTextColor}
            secondaryTextColor={isCocoricoTemplate ? undefined : headingTextColor}
            strokeColor={isCocoricoTemplate ? undefined : resolvePromoStrokeColor(headingTextColor)}
            strokeWidth={isCocoricoTemplate ? undefined : isClassicTemplate ? 1.5 : 0}
            variant={isCocoricoTemplate ? "cocorico" : "inspired"}
            rotate={isCocoricoTemplate}
          /> : <h1
            className={`${headingFontClass} ${isBeautyTemplate ? "okado-beauty-heading" : isRoseInstitutTemplate ? "line-clamp-5 leading-[1]" : "line-clamp-3 leading-[1]"} whitespace-pre-line text-[#151826]`}
            style={{
              color: headingTextColor,
              fontSize: headingFontSize,
              fontWeight: isRoseInstitutTemplate ? 600 : campaign.presentation.heading.fontWeight ?? 600,
              textAlign: centerBeautyEditorialTitle ? "center" : undefined,
              marginInline: centerBeautyEditorialTitle ? "auto" : undefined,
            }}
          >
            {isSignatureTemplate
              ? restaurantPopHeadingLines.map((line, lineIndex) => (
                  <span key={`heading-line-${lineIndex}`} className="block">
                    {line.map((part, partIndex) => (
                      <span
                        key={`heading-line-${lineIndex}-${partIndex}`}
                        style={{
                          color: part.secondary
                            ? secondaryColor
                            : headingTextColor || primaryColor,
                        }}
                      >
                        {part.text}
                      </span>
                    ))}
                  </span>
                ))
              : safeSubtitle.trim() || DEFAULT_SCRATCH_SUBTITLE}
          </h1>}
        </div>
        ) : null}

        {wheelSubtitle ? (
          <p
            className={`okado-wheel-subtitle okado-wheel-subtitle--public ${headingAlignmentClass}`}
            style={{
              color: logoTextColor,
              fontFamily: wheelSubtitleFontFamily(campaign.presentation.heading.fontFamily),
              marginTop: `${clampCampaignSpacingPx(campaign.presentation.layout.subtitleSpacingPx, defaultWheelSubtitleSpacingForTemplate(campaign.presentation.layout.templateId))}px`,
            }}
          >
            {wheelSubtitle}
          </p>
        ) : null}

        {campaign.gameType === "wheel" ? (
          <div
            className="relative left-1/2 min-h-0 w-screen -translate-x-1/2 flex-1 overflow-visible"
            style={{ minHeight: "min(52vh, 520px)", marginTop: `${campaignWheelBlockSpacingPx(campaign.presentation.layout.blockSpacingPx)}px` }}
          >
            <div className="absolute inset-0 overflow-visible">
              {isCocoricoTemplate ? (
                <CocoricoWheel
                  primaryColor={isCocoricoDuoTemplate ? campaign.presentation.wheel.loseColor : resolveCocoricoPrimaryColor(campaign.presentation.wheel.loseColor)}
                  secondaryColor={isCocoricoDuoTemplate ? campaign.presentation.wheel.alternateLoseColor : undefined}
                  palette={isCocoricoDuoTemplate ? "duo" : "classic"}
                  key={`${campaign.id}-${drawSession?.id ?? "idle"}`}
                  segments={segments}
                  winningSegmentId={winningSegmentId}
                  canSpin={stage === "ready"}
                  buttonEnabled={stage === "idle" || stage === "ready"}
                  buttonLabel="JOUER"
                  framing="public"
                  onButtonClick={() => void openActionAndTrack()}
                  autoSpinKey={autoSpinKey}
                  onSpinEnd={() => void handleGameReveal()}
                  buttonStyle={{
                    backgroundColor: campaign.presentation.button.backgroundColor,
                    textColor: campaign.presentation.button.textColor,
                  }}
                />
              ) : isImmersiveTemplate ? (
                <ImmersiveWheel
                  key={`${campaign.id}-${drawSession?.id ?? "idle"}`}
                  accent={campaign.accent}
                  wheelStyle={campaign.presentation.wheel}
                  template={pageTemplate}
                  buttonStyle={{
                    backgroundColor: campaign.presentation.button.backgroundColor,
                    textColor: campaign.presentation.button.textColor,
                    borderColor: campaign.presentation.wheel.rimColor,
                  }}
                  segments={segments}
                  winningSegmentId={winningSegmentId}
                  canSpin={stage === "ready"}
                  buttonEnabled={stage === "idle" || stage === "ready"}
                  buttonLabel="JOUER"
                  framing="public"
                  onButtonClick={() => void openActionAndTrack()}
                  autoSpinKey={autoSpinKey}
                  onSpinEnd={() => void handleGameReveal()}
                />
              ) : (
                <WheelOfFortune
                  key={`${campaign.id}-${drawSession?.id ?? "idle"}`}
                  accent={campaign.accent}
                  wheelStyle={campaign.presentation.wheel}
                  pageTemplate={pageTemplate === "restaurant-pop" ? "restaurant-pop" : pageTemplate === "signature-glossy" ? "signature-glossy" : isRoseInstitutTemplate ? "rose-institut" : isBeautyTemplate ? pageTemplate : "classic"}
                  buttonStyle={{
                    backgroundColor: campaign.presentation.button.backgroundColor,
                    textColor: campaign.presentation.button.textColor,
                    borderColor:
                      pageTemplate === "restaurant-pop" || pageTemplate === "signature-glossy"
                        ? secondaryColor
                        : campaign.presentation.wheel.rimColor,
                  }}
                  segments={segments}
                  winningSegmentId={winningSegmentId}
                  canSpin={stage === "ready"}
                  buttonEnabled={stage === "idle" || stage === "ready"}
                  buttonLabel="JOUER"
                  framing="public"
                  onButtonClick={() => void openActionAndTrack()}
                  autoSpinKey={autoSpinKey}
                  onSpinEnd={() => void handleGameReveal()}
                />
              )}
            </div>
          </div>
        ) : (
          <div
            className={isTravelScratch ? "mt-0 flex flex-1 flex-col" : isImmersiveScratchTemplate ? "mt-0 flex min-h-0 flex-1 flex-col" : ""}
            style={isImmersiveScratchTemplate ? undefined : { marginTop: `${clampCampaignSpacingPx(campaign.presentation.layout.blockSpacingPx)}px` }}
          >
            {isImmersiveScratchTemplate ? (
              <ImmersiveScratchTicket
                headingFontSizePx={campaign.presentation.heading.fontSizePx}
                key={`${campaign.id}-${drawSession?.id ?? "idle"}`}
                accent={scratchAccent}
                resultLabel={scratchLabel}
                enabled={stage === "ready"}
                onReveal={handleScratchReveal}
                onStart={() => void openActionAndTrack()}
                onScratchStart={handleScratchStart}
                logoMode={campaign.logoMode}
                logoText={campaign.logoText ?? campaign.merchantLogoText}
                logoUrl={campaign.logoUrl}
                headline={safeSubtitle}
                secondaryText={campaign.presentation.layout.scratchSubtitle}
                headingTextColor={headingTextColor}
                logoTextColor={logoTextColor}
                headingFontClass={headingFontClass}
                headingFontFamily={campaign.presentation.heading.fontFamily}
                headingFontSize={headingFontSize}
                headingFontWeight={campaign.presentation.heading.fontWeight ?? 600}
                headingAlignmentClass={headingAlignmentClass}
                logoAlignmentClass={logoAlignmentClass}
                logoBottomSpacingPx={clampCampaignSpacingPx(campaign.presentation.logo.marginBottomPx)}
                textToScratchSpacingPx={clampCampaignSpacingPx(campaign.presentation.layout.blockSpacingPx)}
                subtitleSpacingPx={clampCampaignSpacingPx(campaign.presentation.layout.subtitleSpacingPx, DEFAULT_WHEEL_SUBTITLE_SPACING_PX)}
                logoWidthPx={logoWidthPx}
                logoTextSizePx={logoTextSizePx}
                template={pageTemplate as ImmersiveScratchTemplateId}
              />
            ) : (
              <ScratchGame
                key={`${campaign.id}-${drawSession?.id ?? "idle"}`}
                accent={scratchAccent}
                resultLabel={scratchLabel}
                enabled={stage === "ready"}
                onReveal={handleScratchReveal}
                onScratchStart={handleScratchStart}
              />

            )}
          </div>
        )}

        {showBottomState ? <div className="mt-8 space-y-4">
          {stage === "idle" && campaign.gameType !== "wheel" ? (
            <button
              type="button"
              onClick={openActionAndTrack}
              className="mx-auto block w-full max-w-[360px] rounded-[24px] border px-6 py-4 text-lg font-semibold shadow-[0_22px_34px_rgba(17,24,39,0.08)]"
              style={{
                backgroundColor: campaign.presentation.button.backgroundColor,
                color: campaign.presentation.button.textColor,
                borderColor: campaign.presentation.button.borderColor,
                fontSize: buttonFontSize,
              }}
            >
              {publicCtaLabel}
            </button>
          ) : null}

          {stage === "ready" && campaign.gameType !== "wheel" ? (
            <div className="rounded-[28px] border border-white/70 bg-white/72 px-5 py-4 text-center text-sm text-[#62697a] shadow-[0_18px_40px_rgba(17,24,39,0.06)] backdrop-blur">
              <p>Grattez le ticket ou utilisez le bouton pour révéler votre résultat.</p>
              <button
                type="button"
                onClick={revealScratchWithoutGesture}
                disabled={isLoading}
                className="mt-3 rounded-xl bg-[#111827] px-4 py-3 font-semibold text-white shadow-sm outline-none focus-visible:ring-4 focus-visible:ring-[#64748b] focus-visible:ring-offset-2 disabled:opacity-60"
              >
                Révéler le résultat
              </button>
            </div>
          ) : null}

          {false ? (
            <div className="rounded-[32px] border border-white/80 bg-white/84 p-6 text-center shadow-[0_24px_48px_rgba(17,24,39,0.08)] backdrop-blur">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f3f4f8] text-3xl">
                :(
              </div>
              <h2 className="mt-5 text-3xl font-semibold text-[#141826]">Perdu :(</h2>
              <p className="mt-3 text-base leading-7 text-[#61687a]">
                Merci pour votre participation. Revenez bientôt pour une nouvelle chance.
              </p>
            </div>
          ) : null}
        </div> : null}
      </div>}

      <button
        type="button"
        onClick={() => setRulesOpen(true)}
        className={`okado-rules-button z-20 rounded-full border border-white/70 bg-white/82 font-semibold text-[#111827] backdrop-blur ${isSignatureTemplate ? "absolute bottom-4 right-4 px-3 py-1.5 text-xs shadow-[0_10px_24px_rgba(17,24,39,0.10)]" : isClassicTemplate ? "absolute bottom-1 right-3 px-3 py-1.5 text-xs shadow-[0_10px_24px_rgba(17,24,39,0.10)]" : "fixed bottom-4 right-4 px-4 py-2 text-sm shadow-[0_14px_34px_rgba(17,24,39,0.12)]"}`}
      >
        Règlement
      </button>

      <RulesModal campaign={campaign} open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <PublicModal open={stage === "lost"}>
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f3f4f8] text-3xl font-semibold text-[#141826] shadow-[0_20px_45px_rgba(17,24,39,0.10)]">
          !
        </div>
        <h2 className="mt-6 text-center text-[2rem] font-semibold leading-[1.05] text-[#121826]">
          Perdu
        </h2>
        <p className="mt-4 text-center text-lg leading-8 text-[#5f6678]">
          Merci pour votre participation. Revenez bientôt pour une nouvelle chance.
        </p>
      </PublicModal>

      <PublicModal open={stage === "blocked"}>
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f3f4f8] text-3xl font-semibold text-[#141826] shadow-[0_20px_45px_rgba(17,24,39,0.10)]">
          !
        </div>
        <h2 className="mt-6 text-center text-[2rem] font-semibold leading-[1.05] text-[#121826]">
          Participation déjà enregistrée
        </h2>
        <p className="mt-4 text-center text-lg leading-8 text-[#5f6678]">
          {blockedMessage}
        </p>
        <button
          type="button"
          onClick={() => setStage("idle")}
          className="mt-6 w-full rounded-[20px] bg-[#111827] px-5 py-4 text-lg font-semibold text-white shadow-[0_12px_24px_rgba(17,24,39,0.16)]"
        >
          Compris
        </button>
      </PublicModal>

      <PublicModal open={stage === "intro"}>
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#f7f7fb] text-4xl font-semibold text-[#1a2f76] shadow-[0_20px_45px_rgba(17,24,39,0.10)]">
          {actionIcon(currentAction?.kind)}
        </div>
        <h2 className="mt-6 text-center text-[2rem] font-semibold leading-[1.05] text-[#121826]">
          {currentAction ? "Avant de jouer" : "Prêt à jouer ?"}
        </h2>
        <p className="mt-4 text-center text-lg leading-7 text-[#5f6678]">
          {currentAction?.kind === "google"
            ? "Découvrez notre établissement sur Google, puis revenez ici pour jouer."
            : currentAction?.kind === "instagram"
              ? "Suivez-nous sur Instagram pour découvrir les nouveautés du commerce, puis revenez ici pour jouer."
              : currentAction
                ? "Découvrez le lien du commerce dans un nouvel onglet, puis revenez ici pour jouer."
                : "Touchez Jouer pour préparer votre partie et découvrir votre résultat."}
        </p>
        <div className="mt-6 space-y-3">
          {currentAction ? (
            <a
              href={currentAction.url}
              target="_blank"
              rel="noreferrer"
              onClick={trackMarketingClick}
              className="block w-full rounded-[20px] border border-[#f3b229] bg-[#f3b229] px-5 py-4 text-center text-lg font-semibold leading-7 text-[#111827] shadow-[0_12px_22px_rgba(243,178,41,0.28)]"
            >
              {actionLabel(currentAction.kind)}
            </a>
          ) : null}
          {!googleClickPending ? (
            <button
            type="button"
            onClick={() => {
              if (!isPreview) {
                captureClientProductEvent("game_start_clicked", {
                  campaignId,
                  gameType: campaign.gameType,
                });
              }
              void launchPreparedGame();
            }}
            disabled={isLoading || resumeState.current.failed}
            style={actionVisited ? { fontSize: "24px", fontWeight: 700, lineHeight: "28px" } : undefined}
            className={
              actionVisited
                ? "w-full rounded-[20px] border-0 bg-[#111827] px-6 py-[18px] text-2xl font-bold leading-7 text-white shadow-[0_12px_24px_rgba(17,24,39,0.16)] disabled:opacity-60"
                : !currentAction
                  ? "w-full rounded-[20px] border-0 bg-[#111827] px-5 py-4 text-xl font-semibold text-white shadow-[0_12px_24px_rgba(17,24,39,0.16)] disabled:opacity-60"
                  : "w-full rounded-[12px] border-0 bg-transparent px-3 py-2 text-sm font-medium text-[#61687a] underline decoration-[#c4c9d4] underline-offset-4 transition hover:text-[#111827] disabled:opacity-60"
            }
          >
            {isLoading
              ? "Préparation..."
              : actionVisited || !currentAction
                ? "Jouer"
                : "Jouer maintenant"}
            </button>
          ) : null}
        </div>
        {error ? (
          <div className="mt-4 rounded-[18px] bg-[#fff1f0] px-4 py-3 text-sm text-[#b42318]">
            {error}
          </div>
        ) : null}
      </PublicModal>

      <PublicModal open={stage === "collect"}>
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#f7f7fb] text-4xl shadow-[0_20px_45px_rgba(17,24,39,0.10)]">
          <Gift className="h-11 w-11" aria-hidden="true" />
        </div>
        <h2 className="mt-6 text-center text-[2rem] font-semibold leading-[1.05] text-[#121826]">
          {isPreGameLeadCapture
            ? "Avant de jouer"
            : previewResult?.prize
            ? <>
                Félicitations ! Vous avez remporté
                <span className="block">« {previewResult.prize.label} »</span>
              </>
            : "Merci pour votre participation"}
        </h2>
        <div className="mt-5 rounded-[22px] bg-[#f6f7fb] px-5 py-4 text-base leading-6 text-[#475067]">
          {isPreGameLeadCapture
            ? "Saisissez vos coordonnées et acceptez le consentement pour participer au jeu."
            : previewResult?.prize
            ? "Vos informations sont nécessaires pour valider et envoyer votre gain."
            : "Laissez vos coordonnées pour recevoir les prochaines opportunités du commerce."}
        </div>
        <form className="mt-5 space-y-4" onSubmit={submitWinnerForm}>
          <input
            data-replay-private
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            required
            placeholder="Prénom"
            className="w-full rounded-[18px] border border-[#d8dce5] px-4 py-4 text-lg text-[#111827] outline-none placeholder:text-[#99a1b2]"
          />
          <label className="sr-only" htmlFor="winner-first-name">Prénom</label>

          <input
            id="winner-first-name"
            data-replay-private
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            placeholder="E-mail"
            className="w-full rounded-[18px] border border-[#d8dce5] px-4 py-4 text-lg text-[#111827] outline-none placeholder:text-[#99a1b2]"
          />
          {campaign.canadianContest ? (
            <CanadianContestPrivacyNotice
              campaign={{ ...campaign, canadianContest: campaign.canadianContest }}
              beforeGame={isPreGameLeadCapture}
            />
          ) : null}
          <label
            htmlFor="marketing-consent"
            className="flex cursor-pointer items-start gap-3 rounded-[18px] bg-[#f6f7fb] px-4 py-3 text-left text-sm leading-5 text-[#475067]"
          >
            <input
              id="marketing-consent"
              type="checkbox"
              required={requiresContactCapture}
              aria-required={requiresContactCapture}
              checked={marketingConsent}
              onChange={(event) => setMarketingConsent(event.target.checked)}
              className="mt-1 h-4 w-4 accent-[#111827]"
            />
            <span>
              J&apos;accepte de recevoir des actualités et offres de la part de cet établissement.
            </span>
          </label>

          {error ? (
            <div className="rounded-[18px] bg-[#fff1f0] px-4 py-3 text-sm text-[#b42318]">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-[18px] bg-[#111827] px-5 py-4 text-lg font-semibold text-white disabled:opacity-60"
            style={!isPreGameLeadCapture && previewResult?.prize
              ? { fontSize: "20px", fontWeight: 700, lineHeight: "28px" }
              : undefined}
          >
            {isLoading
              ? isPreGameLeadCapture
                ? "Préparation..."
                : "Enregistrement..."
              : isPreGameLeadCapture
                ? "Continuer vers le jeu"
                : previewResult?.prize
                  ? "Recevoir mon gain"
                  : "Enregistrer"}
          </button>
        </form>
      </PublicModal>

      <PublicModal open={stage === "won" && Boolean(drawResult?.prize)}>
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#fff4cb] text-[#102c6a] shadow-[0_20px_45px_rgba(17,24,39,0.10)]">
          <Gift className="h-10 w-10" aria-hidden="true" />
        </div>
        <h2 className="mt-6 text-center text-[2rem] font-semibold leading-[1.05] text-[#121826]">
          Félicitations !
          <span className="mt-2 block">Vous avez remporté</span>
          <span className="mt-2 block">« {drawResult?.prize?.label} »</span>
        </h2>
        <p className="mt-5 rounded-[22px] bg-[#f6f7fb] px-5 py-4 text-center text-base leading-6 text-[#475067]">
          Votre gain est confirmé. Cliquez sur suivant pour afficher les informations de retrait.
        </p>
        <button
          type="button"
          onClick={() => setStage("success")}
          className="mt-5 w-full rounded-[18px] bg-[#111827] px-5 py-4 text-lg font-semibold text-white shadow-[0_12px_24px_rgba(17,24,39,0.16)]"
        >
          Suivant
        </button>
      </PublicModal>

      <PublicModal open={stage === "success" && Boolean(drawResult)} compact>
        <div className="text-center">
          <h2 className="text-[1.75rem] font-semibold leading-[1.05] text-[#121826]">
            {drawResult?.prize ? "Votre gain est confirmé !" : "Merci pour votre participation !"}
          </h2>
          <div className="mx-auto mt-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#f7f7fb] text-4xl shadow-[0_16px_34px_rgba(17,24,39,0.10)]">
            <Mail className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="mt-4 text-lg leading-7 text-[#1a2f76]">
            {isContactOnlySuccess
              ? "Votre contact est bien enregistré."
              : "Vous allez recevoir votre gain par e-mail (vérifiez vos spams)."}
          </p>
          {isContactOnlySuccess ? (
            <p className="mt-3 text-sm leading-6 text-[#61687a]">
              Merci pour votre confiance.
            </p>
          ) : null}

          {isPreview ? (
            <p className="mt-3 rounded-[14px] bg-[#eef2ff] px-3 py-2 text-xs font-semibold leading-5 text-[#334477]">
              Résultat simulé : le lot et l&apos;e-mail de test n&apos;impactent pas la campagne réelle.
            </p>
          ) : null}

          {drawResult?.prize ? (
            <div className="mt-4 space-y-2 rounded-[18px] bg-[#fff4cb] px-4 py-3 text-left text-sm leading-6 text-[#4d3810]">
              <p>
                Vous avez entre le {availableDate ?? "maintenant"} et le {expiryDate ?? "bientôt"}{" "}
                pour venir le récupérer.
              </p>
              {drawResult.prize.purchaseRequired ? (
                <p>Le retrait du lot est soumis à une condition d’achat.</p>
              ) : null}
              {resolvedUsageConditions ? (
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#8a6a18]">
                    Conditions d&apos;utilisation
                  </p>
                  <p className="mt-1 whitespace-pre-line break-words">{resolvedUsageConditions}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          {redemptionCode ? (
            <div className="mt-4 rounded-[20px] border border-[#e5e7ef] bg-[#fafbff] p-3">
              {qrPath ? (
                <div className="flex flex-col items-center rounded-[16px] bg-white p-2.5">
                  <Image
                    src={qrPath}
                    alt={`QR code ${redemptionCode}`}
                    width={80}
                    height={80}
                    unoptimized
                    className="h-20 w-20 rounded-[12px]"
                  />
                  <p className="mt-2 text-xs leading-5 text-[#61687a]">
                    Présentez ce QR code lors de votre rendez-vous.
                  </p>
                  <a
                    href={qrPath}
                    download="qr-retrait.svg"
                    className="mt-2 inline-flex rounded-[12px] bg-[#111827] px-3 py-2 text-xs font-semibold !text-white"
                  >
                    Enregistrer mon QR code
                  </a>
                </div>
              ) : null}
              <p className="mt-3 break-words text-xs leading-5 text-[#61687a]">
                Code de retrait : <span className="font-semibold">{redemptionCode}</span>
              </p>
            </div>
          ) : null}
        </div>
      </PublicModal>
    </div>
  );
}

