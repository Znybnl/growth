"use client";

import { prizeFieldsFromSuggestion } from "@/lib/prize-suggestion-fields";
import { usePrizeSuggestions } from "@/lib/use-prize-suggestions";
import { canFilterBeautySuggestions, filterPrizeSuggestionsBySubsector } from "@/lib/prize-suggestion-filters";
import { PrizeSuggestionSubsectorFilter } from "@/components/merchant/prize-suggestion-subsector-filter";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  BadgePercent,
  Coffee,
  Download,
  Gift,
  Plus,
  CirclePlus,
  Soup,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Eye,
  QrCode,
  SquareArrowOutUpRight,
  Trash2,
  UtensilsCrossed,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { CampaignQrDownloadDialog } from "@/components/merchant/campaign-qr-download";
import {
  ChangeEvent,
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { BrandMark } from "@/components/brand-mark";
import { HalloweenCampaignPreview } from "./halloween-campaign-preview";
import { ChristmasCampaignPreview } from "./christmas-campaign-preview";
import { SeasonalScratchPreview } from "./seasonal-scratch-preview";
import { CHRISTMAS_WHEEL_THEMES, christmasWheelTheme, isChristmasWheelTemplate } from "@/lib/christmas-wheel-themes";
import { TRAVEL_WHEEL_THEMES } from "@/lib/travel-wheel-themes";
import { CHRISTMAS_SCRATCH_TEMPLATES, christmasScratchTemplate, christmasScratchBackgroundImage } from "@/lib/christmas-scratch-templates";
import { HALLOWEEN_SCRATCH_TEMPLATE, halloweenScratchTemplate, isHalloweenFixedPalette } from "@/lib/halloween-scratch-template";
import { BeautyWheelDecorations } from "@/components/public/beauty-wheel-decorations";
import { CocoricoPromoText } from "@/components/public/cocorico-promo-text";
import { CampaignEmailPreview } from "@/components/merchant/campaign-email-preview";
import { CampaignPreviewQrDialog } from "@/components/merchant/campaign-preview-qr";
import { CampaignPreviewDialog, openCampaignPreview } from "@/components/merchant/campaign-preview-dialog";
import { reserveCampaignPreviewWindow } from "@/lib/game-preview-viewport";
import { CampaignLivePreview as SharedCampaignLivePreview } from "@/components/merchant/campaign-live-preview";
import { CampaignSpacingControls } from "@/components/merchant/campaign-spacing-controls";
import { GameTypeChoice } from "@/components/merchant/game-type-choice";
import { BeautyWheelTemplateGallery } from "@/components/merchant/beauty-wheel-template-gallery";
import { BeautyScratchTemplateGallery } from "@/components/merchant/beauty-scratch-template-gallery";
import { TravelScratchTemplateCard, TravelScratchTemplateGallery } from "@/components/merchant/travel-scratch-template-gallery";
import { ScratchTemplateThumbnail } from "@/components/merchant/scratch-template-thumbnail";
import { WheelTemplateThumbnail } from "@/components/merchant/wheel-template-thumbnail";
import { SocialChannelIcon } from "@/components/merchant/social-channel-icon";
import { Switch } from "@/components/ui/switch";
import { DialogShell } from "@/components/ui/dialog";
import { ValidationDialog } from "@/components/ui/validation-dialog";
import { useNoMarketingActionConfirmation } from "@/components/merchant/no-marketing-action-dialog";
import { GoogleClickSetting } from "@/components/merchant/google-click-setting";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  actionKindCta,
  actionKindLabel,
  buttonSizeLabel,
  textFontClass,
  textFontFamily,
  wheelSubtitleFontFamily,
  textFontLabel,
} from "@/lib/format";
import { captureClientProductEvent } from "@/lib/client-product-analytics";
import { postCampaignSetup } from "@/lib/campaign-setup-request";
import { MERCHANT_IMAGE_ACCEPT } from "@/lib/merchant-image-upload";
import { uploadMerchantImageFile } from "@/lib/client-merchant-image-upload";
import { beautyWheelBackground, beautyWheelFontOptions, beautyWheelLogoColor, beautyWheelTheme, isBeautyIndustry, isBeautyWheelTemplate } from "@/lib/beauty-wheel-themes";
import { beautyScratchTemplate, scratchVisualTheme, isHiddenScratchTemplate, isImmersiveScratchTemplate as isImmersiveScratchPageTemplate, CLASSIC_NUDE_SCRATCH_TEMPLATE_ID, type ImmersiveScratchTemplateId } from "@/lib/beauty-scratch-templates";
import { RosePowderDecor } from "@/components/public/rose-powder-decor";
import { travelScratchTheme } from "@/lib/travel-scratch-themes";
import {
  createCampaignEmailDefaults,
  normalizeCampaignEmailSettings,
} from "@/lib/email-settings";
import {
  createPosterSettingsDefaults,
  MAX_POSTER_HEADLINE_LENGTH,
  normalizePosterSettings,
} from "@/lib/poster-utils";
import {
  createDefaultPosterSettings,
  createDefaultWheelSettings,
  defaultBeautyWheelThemeForIndustry,
  DEFAULT_SCRATCH_CORAL_COLOR,
  DEFAULT_SCRATCH_SUBTITLE,
  DEFAULT_SCRATCH_HEADING_FONT_SIZE_PX,
  defaultScratchTemplateFont,
  defaultScratchTemplateForIndustry,
  defaultScratchTextColor,
  defaultScratchLogoColor,
  scratchTemplateDefaultPrimaryColor,
  campaignSubtitleForGameTypeChange,
  DEFAULT_GAME_PAGE_TEMPLATE_ID,
  DEFAULT_COCORICO_PRIMARY_COLOR,
  DEFAULT_ROSE_INSTITUT_SECONDARY_COLOR,
  DEFAULT_ROSE_INSTITUT_TEXT_COLOR,
  DEFAULT_ROSE_INSTITUT_HEADING_FONT_FAMILY,
  DEFAULT_WHEEL_HEADING_FONT_SIZE_PX,
  roseInstitutWheelBackground,
  DEFAULT_WHEEL_SPACING_PX,
  defaultWheelBlockSpacingForTemplate,
  DEFAULT_WHEEL_SUBTITLE_SPACING_PX,
  defaultWheelSubtitleSpacingForTemplate,
  resolveCocoricoPrimaryColor,
  resolveCocoricoBackgroundColor,
  DEFAULT_WHEEL_SUBTITLE,
  MAX_BEAUTY_WHEEL_TITLE_LINES,
  MAX_CAMPAIGN_SUBTITLE_LENGTH,
  campaignLogoTextSizePx,
  campaignWheelBlockSpacingPx,
  clampCampaignLogoSizePercent,
  clampCampaignSpacingPx,
  deriveLighterHex,
  limitCampaignSubtitleLines,
  normalizeScratchAccent,
  normalizeWheelSubtitle,
  resolveWheelPrimaryColorAfterGameTypeSwitch,
  resolveScratchAccent,
  resolvePromoStrokeColor,
  isClassicPopWheelTemplate,
  isCocoricoWheelTemplate,
  isRoseInstitutWheelTemplate,
  wheelBackgroundForTemplate,
  wheelBackgroundAfterPrimaryColorChange,
  resolveScratchTemplateTextColor,
  wheelBackgroundForTemplateSelection,
  snapshotCampaignTemplateStyle,
  wheelHeadingColorForTemplateSelection,
  wheelHeadingFontForTemplateSelection,
  wheelLogoGapForTemplateSelection,
  wheelLogoColorForTemplateSelection,
  restaurantPopBackground,
  classicWheelBackground,
  wheelPaletteForTemplate,
} from "@/lib/campaign-defaults";
import { fluidType } from "@/lib/responsive";
import { userBackgroundImageStyle } from "@/lib/campaign-background";
import { getPrizeValidationMessages } from "@/lib/prize-validation";
import { buildWheelVisualSegments, WheelVisualSegment } from "@/lib/wheel-segments";
import { isRestaurantIndustry } from "@/lib/merchant-options";
import { isSunsetDriveTemplate } from "@/lib/sunset-drive-theme";
import {
  ActionKind,
  BackgroundLibraryAsset,
  CampaignAction,
  CampaignPerformance,
  CampaignSetupInput,
  GamePageTemplateId,
  GameType,
  Merchant,
  PrizeSuggestion,
  TextFont,
} from "@/lib/types";

const WheelOfFortune = dynamic(
  () => import("@/components/public/wheel-of-fortune").then((mod) => mod.WheelOfFortune),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[420px] w-full items-center justify-center rounded-[32px] bg-white/70 text-sm text-[#7b8496]">
        Chargement de la prévisualisation...
      </div>
    ),
  },
);

const ImmersiveWheel = dynamic(
  () => import("@/components/public/immersive-wheel").then((mod) => mod.ImmersiveWheel),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[420px] w-full items-center justify-center rounded-[32px] bg-white/70 text-sm text-[#7b8496]">
        Chargement de la prévisualisation...
      </div>
    ),
  },
);

const CocoricoWheel = dynamic(
  () => import("@/components/public/cocorico-wheel").then((mod) => mod.CocoricoWheel),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[420px] w-full items-center justify-center rounded-[32px] bg-white/70 text-sm text-[#7b8496]">
        Chargement de la prévisualisation...
      </div>
    ),
  },
);

const ScratchGame = dynamic(
  () => import("@/components/public/scratch-game").then((mod) => mod.ScratchGame),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[420px] w-full items-center justify-center rounded-[32px] bg-white/70 text-sm text-[#7b8496]">
        Chargement de la prévisualisation...
      </div>
    ),
  },
);

const ImmersiveScratchTicket = dynamic(
  () =>
    import("@/components/public/immersive-scratch-ticket").then(
      (mod) => mod.ImmersiveScratchTicket,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[320px] w-full items-center justify-center rounded-[28px] bg-white/70 text-sm text-[#7b8496]">
        Chargement du ticket...
      </div>
    ),
  },
);

type CampaignEditorProps = {
  merchant: Merchant;
  initialCampaign?: CampaignPerformance | null;
  deferInlineAssets?: boolean;
};

type EditorPrize = CampaignSetupInput["prizes"][number] & {
  /** Current stock, maintained separately from the campaign's initial quantity. */
  remainingQuantity?: number | null;
};

type EditorState = Omit<
  CampaignSetupInput,
  "goalType" | "successMetric" | "targetUrl" | "prizes"
> & {
  prizes: EditorPrize[];
};

type GameTypeState = {
  subtitle: EditorState["subtitle"];
  accent: EditorState["accent"];
  presentation: Pick<
    EditorState["presentation"],
    "background" | "heading" | "logo" | "button" | "layout" | "wheel"
  >;
};

function snapshotGameTypeState(form: EditorState): GameTypeState {
  return {
    subtitle: form.subtitle,
    accent: { ...form.accent },
    presentation: {
      background: { ...form.presentation.background },
      heading: { ...form.presentation.heading },
      logo: { ...form.presentation.logo },
      button: { ...form.presentation.button },
      layout: { ...form.presentation.layout },
      wheel: { ...form.presentation.wheel },
    },
  };
}

type PreviewSegment = WheelVisualSegment;

export type CampaignEditorPreviewModel = {
  formId: string;
  backgroundStyle: {
    backgroundColor: string;
    backgroundImage: string;
    backgroundPosition: string;
    backgroundSize: string;
    fontFamily: string;
  };
  hasCustomBackgroundImage: boolean;
  selectedBackgroundImageUrl?: string;
  logoMode: EditorState["logoMode"];
  logoAlignmentClass: string;
  logoBottomSpacingPx: number;
  logoWidthPx: number;
  logoTextSizePx: number;
  logoUrl: string;
  logoText: string;
  logoTextColor: string;
  headingAlignmentClass: string;
  headingFontClass: string;
  headingFontFamily: TextFont;
  headingTextColor: string;
  headingFontSizePx: number;
  headingFontWeight: number;
  subtitle: string;
  scratchSubtitle: string;
  wheelSubtitle: string;
  blockSpacingPx: number;
  subtitleSpacingPx: number;
  gamePageTemplateId: GamePageTemplateId;
  gameType: GameType;
  accent: EditorState["accent"];
  wheelStyle: EditorState["presentation"]["wheel"];
  wheelPrimaryColor: string;
  cocoricoPrimaryColor: string;
  cocoricoSecondaryColor: string;
  buttonStyle: {
    backgroundColor: string;
    textColor: string;
    borderColor: string;
    textSizePx: number;
    isBold: boolean;
  };
  previewSegments: PreviewSegment[];
  winningSegmentId: string;
  previewPrize: string;
  ctaLabel: string;
  previewCtaClass: string;
};

const actionKindOptions: ActionKind[] = [
  "google",
  "instagram",
  "facebook",
  "tiktok",
  "tripadvisor",
  "crm",
  "custom",
];

const textFontOptions: TextFont[] = [
  "roboto",
  "geogrotesque",
  "comfortaa",
  "days-one",
  "delius-unicase",
  "lato",
  "lobster",
  "pacifico",
  "syncopate",
  "cormorant",
  "playfair",
  "dm-sans",
  "poppins",
  "bodoni",
  "space-grotesk",
  "fredoka",
];
const sunsetTextFontOptions: TextFont[] = [...textFontOptions, "inter"];
const cocoricoTextFontOptions: TextFont[] = ["roboto", "days-one", "fredoka"];

function headingFontOptionsForTemplate(templateId?: GamePageTemplateId) {
  if (!templateId) return textFontOptions;
  const beautyOptions = beautyWheelFontOptions(templateId);
  if (beautyOptions) return beautyOptions;
  if (isCocoricoWheelTemplate(templateId)) return cocoricoTextFontOptions;
  if (isSunsetDriveTemplate(templateId)) return sunsetTextFontOptions;
  return textFontOptions;
}
const wheelPageTemplateOptions: Array<{
  value: GamePageTemplateId;
  title: string;
  description: string;
}> = [
  ...CHRISTMAS_WHEEL_THEMES.map(theme => ({ value: theme.id, title: theme.name, description: theme.description })),
  { value: "halloween-gold", title: "Halloween doré", description: "Roses noires, bougies et roue dorée. Décor et palette fixes." },
  {
    value: "cocorico-wheel",
    title: "Moderne",
    description: "Une roue promotionnelle bleue et blanche avec pictogrammes cadeaux et message très visible.",
  },
  {
    value: "cocorico-duo-wheel",
    title: "Bicolore",
    description: "Une roue inspirée de Moderne, avec deux couleurs alternées et des pictogrammes cadeaux.",
  },
  {
    value: "rose-institut",
    title: "Éclat",
    description: "Une roue lumineuse et élégante, entièrement personnalisable avec vos couleurs.",
  },
  {
    value: "classic",
    title: "Dynamique",
    description: "Un fond rayonnant et une grande roue qui déborde pour un jeu spectaculaire.",
  },
  {
    value: "restaurant-pop",
    title: "Signature",
    description: "Une roue flat épurée avec une bordure et des séparateurs épais.",
  },
  {
    value: "signature-glossy",
    title: "Signature Glossy",
    description: "La finition lumineuse et en relief du modèle Glossy V2.",
  },
  {
    value: "cosmic-orbit",
    title: "Orbit néon",
    description: "Un univers nocturne et lumineux, inspiré des bornes de jeu contemporaines.",
  },
  {
    value: "sunburst-festival",
    title: "Soleil pop",
    description: "Un graphisme solaire, joyeux et très lisible sur mobile comme sur tablette.",
  },
];

const gameModes: Array<{
  value: GameType;
  eyebrow: string;
  title: string;
  description: string;
}> = [
  {
    value: "wheel",
    eyebrow: "Animation visible",
    title: "Roue de la fortune",
    description:
      "Un moment fort en caisse, sur borne ou sur affichage mobile plein écran pour générer du trafic en point de vente.",
  },
  {
    value: "scratch",
    eyebrow: "Révélation immédiate",
    title: "Ticket à gratter",
    description: "Un format ludique et tactile pour révéler un gain instantané sur mobile, borne ou tablette.",
  },
];

const buttonSizeMap = {
  sm: "px-4 py-3 text-sm",
  md: "px-5 py-4 text-base",
  lg: "px-6 py-5 text-lg",
};
const scratchPageTemplateOptions: Array<{
  value: GamePageTemplateId;
  title: string;
  description: string;
}> = [
  { value: HALLOWEEN_SCRATCH_TEMPLATE.id, title: HALLOWEEN_SCRATCH_TEMPLATE.name, description: HALLOWEEN_SCRATCH_TEMPLATE.description },
  ...CHRISTMAS_SCRATCH_TEMPLATES.map(item => {
    const theme = christmasScratchTemplate(item.id)!;
    return { value: item.id, title: theme.name, description: theme.description };
  }),
  {
    value: "scratch-nude-classic",
    title: "Nude",
    description: "Un fond doux et neutre, personnalisable avec votre propre image.",
  },
  {
    value: "scratch-vault",
    title: "Coffre néon",
    description: "Un univers nocturne et lumineux, avec une illustration de coffre-fort avant le grattage.",
  },
  {
    value: "scratch-coral",
    title: "Corail joyeux",
    description: "Une carte claire avec un espace de révélation orange, inspirée des tickets cadeaux.",
  },
  {
    value: "scratch-lilac",
    title: "Cadeau lilas",
    description: "Un univers lilas doux, avec une illustration cadeau claire et contrastée.",
  },
  {
    value: "scratch-sunburst",
    title: "Rayons soleil",
    description: "Un ticket jaune éclatant avec des rayons graphiques et une révélation très visible.",
  },
  {
    value: "scratch-confetti",
    title: "Carte confettis",
    description: "Une carte solaire et festive, pensée pour une interaction tactile très immédiate. La couleur principale sélectionnée n’est pas utilisée.",
  },
];

const wheelDefaultSubtitle = DEFAULT_WHEEL_SUBTITLE;

function createPrizeId() {
  return `local-prize-${crypto.randomUUID().slice(0, 8)}`;
}

function createActionId() {
  return `local-action-${crypto.randomUUID().slice(0, 8)}`;
}

function normalizeUrl(url: string) {
  const trimmed = url.trim();

  if (!trimmed) {
    return "";
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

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

function readableCampaignSaveError(message: string | undefined) {
  if (!message) {
    return "Impossible d'enregistrer l'animation. Vérifiez les champs obligatoires puis réessayez.";
  }

  if (message.toLowerCase().includes("origine de requ")) {
    return "Votre session de sécurité n'est plus valide ou la page a été ouverte depuis une adresse non autorisée. Rechargez la page depuis votre espace Okado puis réessayez.";
  }

  if (message.toLowerCase().includes("bloqu")) {
    return "Votre session de sécurité n'est plus valide ou la page a été ouverte depuis une adresse non autorisée. Rechargez la page depuis votre espace Okado puis réessayez.";
  }

  if (message.toLowerCase().includes("dotation") || message.toLowerCase().includes("lot")) {
    return message.startsWith("Impossible")
      ? message
      : `Impossible d'enregistrer : ${message}`;
  }

  return message;
}

function defaultActionUrl(merchant: Merchant, kind: ActionKind) {
  switch (kind) {
    case "google":
      return normalizeUrl(merchant.googleReviewUrl ?? "") || "https://google.com";
    case "instagram":
      return normalizeUrl(merchant.instagramUrl ?? "") || "https://instagram.com";
    case "facebook":
      return normalizeUrl(merchant.facebookUrl ?? "") || "https://facebook.com";
    case "tiktok":
      return normalizeUrl(merchant.tiktokUrl ?? "") || "https://tiktok.com";
    case "tripadvisor":
      return normalizeUrl(merchant.tripadvisorUrl ?? "") || "https://tripadvisor.com";
    case "crm":
      return normalizeUrl(merchant.websiteUrl ?? "") || "https://";
    case "custom":
      return normalizeUrl(merchant.customLinkUrl ?? "") || "https://";
    default:
      return "https://";
  }
}

function createDefaultAction(merchant: Merchant): CampaignAction {
  return {
    id: createActionId(),
    kind: "google",
    label: actionKindCta("google"),
    url: defaultActionUrl(merchant, "google"),
  };
}

function createDefaultState(merchant: Merchant): EditorState {
  const beautyTheme = defaultBeautyWheelThemeForIndustry(merchant.industry);
  const defaultTemplateId = beautyTheme?.id ?? DEFAULT_GAME_PAGE_TEMPLATE_ID;
  const wheel = beautyTheme ? wheelPaletteForTemplate(beautyTheme.id, createDefaultWheelSettings()) : createDefaultWheelSettings(DEFAULT_COCORICO_PRIMARY_COLOR);

  return {
    merchantId: merchant.id,
    title: `Animation ${isRestaurantIndustry(merchant.industry) ? "restaurant" : "commerce"}`,
    subtitle: wheelDefaultSubtitle,
    emailCaptureEnabled: false,
    gameType: "wheel",
    ctaLabel: "Je participe",
    isActive: true,
    logoMode: "text",
    logoText: merchant.companyName || merchant.logoText,
    logoUrl: undefined,
    accent: {
      ink: "#111827",
      paper: "#eef2ff",
      signal: "#f4c14a",
    },
    presentation: {
      logo: {
        sizePercent: 100,
        marginBottomPx: DEFAULT_WHEEL_SPACING_PX,
        align: "center",
        ...(beautyTheme ? { textColor: beautyTheme.text } : {}),
      },
      background: {
        mode: "color",
        color: beautyTheme?.background ?? "#ffffff",
        imageUrl: "",
      },
      heading: {
        textColor: beautyTheme?.text ?? "#1f2937",
        fontSizePx: 40,
        fontFamily: beautyTheme?.font ?? "fredoka",
        fontWeight: 600,
        align: "center",
      },
      button: {
        backgroundColor: beautyTheme?.primary ?? DEFAULT_COCORICO_PRIMARY_COLOR,
        textColor: "#ffffff",
        borderColor: "#f4c14a",
        size: "sm",
        textSizePx: 24,
        isBold: true,
      },
      layout: {
        blockSpacingPx: defaultWheelBlockSpacingForTemplate(DEFAULT_GAME_PAGE_TEMPLATE_ID),
        templateId: defaultTemplateId,
        wheelSubtitle: "",
        subtitleSpacingPx: defaultWheelSubtitleSpacingForTemplate(DEFAULT_GAME_PAGE_TEMPLATE_ID),
      },
      wheel,
      poster: createDefaultPosterSettings(merchant, DEFAULT_COCORICO_PRIMARY_COLOR),
      email: createCampaignEmailDefaults(merchant),
    },
    actions: createDefaultActions(merchant),
    rewardRules: {
      rewardExpiryMinutes: 20,
      purchaseRequired: false,
      availableAfterHours: merchant.industry === "Agences de voyage" ? 0 : 24,
      availabilityDurationDays: 30,
      participationIntervalDays: 7,
      isWinningEveryTime: false,
    },
    prizes: [],
  };
}

function BackgroundLibraryDialog({
  open,
  onClose,
  items,
  isLoading,
  error,
  selectedImageUrl,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  items: BackgroundLibraryAsset[];
  isLoading: boolean;
  error: string | null;
  selectedImageUrl: string;
  onSelect: (imageUrl: string) => void;
}) {
  if (!open) {
    return null;
  }

  return (
    <DialogShell open={open} onClose={onClose} labelledBy="background-library-title" className="max-w-5xl p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
      <p className="okado-label">Biblioth&egrave;que d&apos;images</p>
            <h2 id="background-library-title" className="mt-2 text-2xl font-semibold text-carbon">
              Sélectionnez une image de fond
            </h2>
            <p className="mt-2 text-sm leading-6 text-ash">
              Choisissez un visuel existant de la plateforme pour l&apos;utiliser sur la page de jeu.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="okado-secondary-action okado-compact-action px-4 text-sm"
          >
            Fermer
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-[var(--okado-radius-control)] border border-coral-alert/30 bg-coral-alert/10 px-4 py-3 text-sm text-coral-alert">
            {error}
          </div>
        ) : null}

        <div className="mt-6 grid max-h-[68vh] gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            <div className="rounded-[var(--okado-radius-control)] border border-border bg-soft-white px-4 py-6 text-sm text-ash sm:col-span-2 lg:col-span-3">
              Chargement de la bibliothèque…
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-[var(--okado-radius-control)] border border-border bg-soft-white px-4 py-6 text-sm text-ash sm:col-span-2 lg:col-span-3">
              Aucune image disponible pour le moment.
            </div>
          ) : (
            items.map((asset) => {
              const active = selectedImageUrl === asset.imageUrl;

              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset.imageUrl);
                    onClose();
                  }}
                  className={`overflow-hidden rounded-[var(--okado-radius-control)] border text-left transition ${
                    active
                       ? "border-aubergine bg-purple-haze ring-2 ring-lavender-mist/70"
                      : "border-border bg-soft-white hover:border-aubergine hover:bg-white"
                  }`}
                >
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Image
                      src={asset.thumbnailUrl}
                      alt={asset.label}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#091120]/82 via-[#091120]/20 to-transparent p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-white">{asset.label}</p>
                          <p className="text-xs uppercase tracking-[0.18em] text-white/72">
                            {asset.category}
                          </p>
                        </div>
                        <span className="rounded-full bg-white/14 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur">
                          {asset.source === "built-in" ? "Base" : "Upload"}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
    </DialogShell>
  );
}

function PrizeConditionsDialog({
  open,
  prizeLabel,
  purchaseRequired,
  value,
  onPurchaseRequiredChange,
  onChange,
  onClose,
}: {
  open: boolean;
  prizeLabel: string;
  purchaseRequired: boolean;
  value: string;
  onPurchaseRequiredChange: (value: boolean) => void;
  onChange: (nextValue: string) => void;
  onClose: () => void;
}) {
  if (!open) {
    return null;
  }

  return (
    <DialogShell open={open} onClose={onClose} labelledBy="prize-conditions-title" className="max-w-[640px] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="okado-label">Conditions</p>
            <h2 id="prize-conditions-title" className="mt-2 text-2xl font-semibold text-carbon">
              Conditions d&apos;utilisation
            </h2>
            <p className="mt-2 text-sm leading-6 text-ash">
              Renseignez les précisions d&apos;usage de ce lot. Elles seront visibles lors du gain et reprises dans l&apos;e-mail envoyé au client.
              <span className="font-semibold text-carbon">{prizeLabel || "sans nom"}</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="okado-secondary-action okado-compact-action px-4 text-sm"
          >
            Fermer
          </button>
        </div>

        <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-[16px] border border-[#fed7aa] bg-[#fff7ed] px-4 py-3 text-sm text-[#9a3412]">
          <input
            type="checkbox"
            checked={purchaseRequired}
            onChange={(event) => onPurchaseRequiredChange(event.target.checked)}
            className="mt-1 h-4 w-4 cursor-pointer accent-aubergine"
          />
          <span>
            <span className="block font-semibold">Achat requis pour le retrait</span>
              <span className="mt-1 block text-xs leading-5 text-[#c2410c]">
              Cette condition s&apos;applique uniquement à ce lot.
            </span>
          </span>
        </label>

        <label className="mt-6 block text-sm">
          <span className="mb-2 block text-charcoal">Texte affiché au client</span>
          <textarea
            value={value}
            onChange={(event) => onChange(event.target.value)}
            rows={7}
            placeholder="Ex. valable hors menu midi, une seule utilisation par table, hors jours fériés..."
            className="w-full rounded-[var(--okado-radius-control)] border border-border bg-white px-4 py-4 outline-none focus:border-aubergine focus:ring-4 focus:ring-aubergine/15"
          />
        </label>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="okado-filled-action px-5 text-sm"
          >
            Enregistrer
          </button>
        </div>
    </DialogShell>
  );
}

function createDefaultActions(merchant: Merchant): CampaignAction[] {
  const actions = [createDefaultAction(merchant)];

  if (merchant.instagramUrl?.trim()) {
    actions.push({
      id: createActionId(),
      kind: "instagram",
      label: actionKindCta("instagram"),
      url: merchant.instagramUrl,
    });
  }

  if (merchant.facebookUrl?.trim()) {
    actions.push({
      id: createActionId(),
      kind: "facebook",
      label: actionKindCta("facebook"),
      url: merchant.facebookUrl,
    });
  }

  return actions;
}

function PrizeSuggestionDialog({
  open,
  suggestions,
  industry,
  industrySubsector,
  remainingProbability,
  onAdd,
  onClose,
}: {
  open: boolean;
  suggestions: PrizeSuggestion[];
  industry?: string;
  industrySubsector?: string;
  remainingProbability: number;
  onAdd: (suggestion: PrizeSuggestion) => void;
  onClose: () => void;
}) {
  const [subsectorFilter, setSubsectorFilter] = useState("");
  const filterEnabled = canFilterBeautySuggestions({ industry, industrySubsector });
  const filteredSuggestions = filterEnabled ? filterPrizeSuggestionsBySubsector(suggestions, subsectorFilter) : suggestions;
  if (!open) {
    return null;
  }

  return (
    <DialogShell open={open} onClose={onClose} labelledBy="prize-suggestions-title" className="!max-w-5xl !p-5 flex max-h-[calc(100dvh-3rem)] flex-col overflow-hidden">
        <div className="flex shrink-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="okado-label">Suggestions de lots</p>
            <h2 id="prize-suggestions-title" className="mt-2 text-2xl font-semibold text-carbon">
              Dotations suggérées pour {industry || "votre secteur"}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ash">
              Ajoutez un lot prêt à paramétrer, puis ajustez son stock, ses conditions et sa probabilité.
              Il reste {remainingProbability} % de probabilité disponible.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="okado-secondary-action okado-compact-action px-4 text-sm"
          >
            Fermer
          </button>
        </div>

        {filterEnabled ? <div className="mt-4 shrink-0"><PrizeSuggestionSubsectorFilter suggestions={suggestions} value={subsectorFilter} onChange={setSubsectorFilter} /></div> : null}
        <div className="mt-4 grid min-h-0 gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {!filteredSuggestions.length ? <p role="status" className="col-span-full py-8 text-sm text-ash">Aucune suggestion pour ce sous-secteur. Choisissez un autre filtre pour explorer les lots disponibles.</p> : null}
          {filteredSuggestions.map((suggestion) => {
            const iconStyle = getPrizeSuggestionIcon(suggestion.icon);
            const Icon = iconStyle.Icon;
            const canAdd = suggestion.probability <= remainingProbability;

            return (
              <article
                key={suggestion.id}
                className="flex min-h-[238px] flex-col rounded-[var(--okado-radius-control)] border border-border bg-white p-5"
              >
                <div className={`flex h-16 w-16 items-center justify-center rounded-[4px] ${iconStyle.className}`}>
                  <Icon className="h-8 w-8" aria-hidden="true" />
                </div>
                <div className="mt-5 flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-carbon">{suggestion.label}</h3>
                  <span className="okado-status-badge okado-status-muted">
                    {suggestion.probability} %
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-ash">{suggestion.description}</p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  <span className="text-xs font-medium text-mid-gray">
                    Coût estimé : {suggestion.estimatedUnitCost.toLocaleString("fr-FR")} €
                  </span>
                  <button
                    type="button"
                    onClick={() => onAdd(suggestion)}
                    disabled={!canAdd}
                    title={
                      canAdd
                        ? "Ajouter ce lot"
                        : "Ajustez les probabilités avant d'ajouter ce lot"
                    }
                    className="okado-filled-action okado-compact-action gap-2 px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Ajouter
                  </button>
                </div>
              </article>
            );
          })}
        </div>
    </DialogShell>
  );
}

function getPrizeSuggestionIcon(icon: string) {
  const icons = {
    coffee: { Icon: Coffee, className: "bg-purple-haze text-charcoal" },
    dessert: { Icon: Sparkles, className: "bg-purple-haze text-charcoal" },
    drink: { Icon: Soup, className: "bg-purple-haze text-charcoal" },
    discount: { Icon: BadgePercent, className: "bg-purple-haze text-charcoal" },
    supplement: { Icon: CirclePlus, className: "bg-purple-haze text-charcoal" },
    menu: { Icon: UtensilsCrossed, className: "bg-purple-haze text-charcoal" },
    gift: { Icon: Gift, className: "bg-purple-haze text-charcoal" },
  } as const;

  return icons[icon as keyof typeof icons] ?? icons.gift;
}

export const CampaignLivePreview = memo(function CampaignLivePreview({
  merchant,
  preview,
  compact = false,
  flushTop = false,
}: {
  merchant: Merchant;
  preview: CampaignEditorPreviewModel;
  compact?: boolean;
  flushTop?: boolean;
}) {
  const isSignatureTemplate = preview.gamePageTemplateId === "restaurant-pop" || preview.gamePageTemplateId === "signature-glossy";
  const isRoseInstitutTemplate = isRoseInstitutWheelTemplate(preview.gamePageTemplateId);
  const isBeautyTemplate = isBeautyWheelTemplate(preview.gamePageTemplateId);
  const isRosePowderTemplate = preview.gamePageTemplateId === "beauty-rose";
  const isCocoricoTemplate = isCocoricoWheelTemplate(preview.gamePageTemplateId);
  const isCocoricoDuoTemplate = preview.gamePageTemplateId === "cocorico-duo-wheel";
  const isCosmicTemplate = preview.gamePageTemplateId === "cosmic-orbit";
  const isImmersiveTemplate =
    !isCocoricoTemplate && (isCosmicTemplate || preview.gamePageTemplateId === "sunburst-festival");
  const isImmersiveScratchTemplate = isImmersiveScratchPageTemplate(preview.gamePageTemplateId);
  const showStandardHeader = !isImmersiveScratchTemplate;
  const previewScale = compact && preview.gamePageTemplateId !== "beauty-pop" ? 0.8 : 1;
  const previewHeadingScale = compact && preview.gamePageTemplateId !== "beauty-pop" ? 0.65 : 1;
  const scalePreviewValue = (value: number) => Math.round(value * previewScale);
  const previewHeadingFontSize = isBeautyTemplate
    ? `${Math.round(preview.headingFontSizePx * previewHeadingScale)}px`
    : fluidType(Math.round(preview.headingFontSizePx * previewHeadingScale), {
        minRatio: 0.82,
        maxRatio: 1.08,
        viewportStep: 0.3,
      });
  const previewHeadingTextColor =
    isCosmicTemplate ||
    isCocoricoTemplate ||
    (preview.gamePageTemplateId === "scratch-vault" && preview.headingTextColor.toLowerCase() === "#1f2937")
      ? "#f8fbff"
      : preview.headingTextColor;
  const previewFrameClass = compact
      ? "relative isolate min-h-[480px] max-w-[360px] rounded-[30px] px-3 pb-5 pt-7"
      : "relative isolate min-h-[600px] max-w-[450px] rounded-[38px] px-4 pb-6 pt-8";

  if (preview.gameType === "scratch" && (christmasScratchTemplate(preview.gamePageTemplateId) || preview.gamePageTemplateId === HALLOWEEN_SCRATCH_TEMPLATE.id)) {
    return <SeasonalScratchPreview preview={preview} />;
  }
  if (preview.gameType === "wheel" && isChristmasWheelTemplate(preview.gamePageTemplateId)) {
    return <ChristmasCampaignPreview preview={preview} />;
  }
  if (preview.gameType === "wheel" && preview.gamePageTemplateId === "halloween-gold") {
    return <HalloweenCampaignPreview preview={preview} />;
  }

  return (
    <div className={`okado-preview-surface ${flushTop ? "" : "mt-6"}`} data-template-id={preview.gamePageTemplateId} data-replay-visible>
      <div
        className={`mx-auto w-full overflow-hidden border border-[#ced7e6] shadow-[0_30px_70px_rgba(18,24,39,0.18)] ${previewFrameClass} ${isRosePowderTemplate ? "okado-rose-powder-surface relative" : ""}`}
        style={preview.backgroundStyle}
      >
        {(isBeautyTemplate || isRoseInstitutTemplate) && preview.gameType === "wheel" && !preview.hasCustomBackgroundImage ? (
          isRosePowderTemplate ? (
            <RosePowderDecor primaryColor={preview.wheelStyle.loseColor} />
          ) : (
            <BeautyWheelDecorations templateId={preview.gamePageTemplateId} primaryColor={preview.wheelPrimaryColor} />
          )
        ) : null}
        <div className="relative z-10">
        {showStandardHeader ? (
          <>
        {preview.logoMode === "image" && preview.logoUrl ? (
          <div className={`flex ${preview.logoAlignmentClass}`}>
            <div
              style={{
                marginBottom: `${scalePreviewValue(preview.logoBottomSpacingPx)}px`,
              }}
            >
              <BrandMark
                logoText={merchant.logoText}
                logoUrl={preview.logoUrl}
                size="lg"
                variant="transparent"
                imageWidthPx={scalePreviewValue(preview.logoWidthPx)}
              />
            </div>
          </div>
        ) : null}

        {preview.logoMode === "text" ? (
          <div className={`flex ${preview.logoAlignmentClass}`}>
            <div
              style={{
                marginBottom: `${scalePreviewValue(preview.logoBottomSpacingPx)}px`,
              }}
            >
              <BrandMark
                logoText={preview.logoText}
                size="lg"
                variant="transparent"
                imageWidthPx={scalePreviewValue(preview.logoWidthPx)}
                textSizePx={scalePreviewValue(preview.logoTextSizePx) * (isBeautyTemplate || isRoseInstitutTemplate ? 0.9 : 1)}
                textColor={preview.logoTextColor}
                textClassName="text-2xl"
                textFontWeight={isBeautyTemplate || isRoseInstitutTemplate ? 600 : undefined}
              />
            </div>
          </div>
        ) : null}

        {preview.gameType === "scratch" && preview.logoMode === "none" ? (
          <div className={`flex ${preview.logoAlignmentClass}`}>
            <div
              style={{
                marginBottom: `${scalePreviewValue(preview.logoBottomSpacingPx)}px`,
              }}
            >
              <BrandMark
                logoText={preview.logoText || merchant.companyName}
                size="lg"
                variant="transparent"
                imageWidthPx={scalePreviewValue(preview.logoWidthPx)}
                textSizePx={scalePreviewValue(preview.logoTextSizePx) * (isBeautyTemplate || isRoseInstitutTemplate ? 0.9 : 1)}
                textColor={preview.logoTextColor}
                textClassName="text-2xl"
                textFontWeight={isBeautyTemplate || isRoseInstitutTemplate ? 600 : undefined}
              />
            </div>
          </div>
        ) : null}

        {preview.logoMode === "none" || (preview.logoMode === "image" && !preview.logoUrl) ? (
          <div aria-hidden="true" className="h-5" />
        ) : null}

        <div className={`${preview.headingAlignmentClass} ${preview.headingFontClass}`}>
          {isCocoricoTemplate || isSignatureTemplate || preview.gamePageTemplateId === "classic" ? (
            <CocoricoPromoText
              text={preview.subtitle.trim() || (preview.gameType === "scratch" ? DEFAULT_SCRATCH_SUBTITLE : "Découvrez votre animation")}
              as="h3"
              fontFamily={textFontFamily(preview.headingFontFamily)}
            fontSize={fluidType(Math.round(preview.headingFontSizePx * previewHeadingScale), {
                minRatio: 0.82,
                maxRatio: 1.08,
                viewportStep: 0.3,
              })}
              fontWeight={isCocoricoTemplate ? undefined : preview.gamePageTemplateId === "classic" ? 750 : 850}
              textColor={isCocoricoTemplate ? undefined : previewHeadingTextColor}
              secondaryTextColor={isCocoricoTemplate ? undefined : previewHeadingTextColor}
              strokeColor={isCocoricoTemplate ? undefined : resolvePromoStrokeColor(previewHeadingTextColor)}
              strokeWidth={isCocoricoTemplate ? undefined : 5}
              variant={isCocoricoTemplate ? "cocorico" : "inspired"}
              rotate={isCocoricoTemplate}
            />
          ) : (
            <h3
              className={`${preview.headingFontClass} ${isBeautyTemplate ? "okado-beauty-heading" : "line-clamp-3 leading-[1]"} whitespace-pre-line ${isRoseInstitutTemplate ? "max-h-[3.3em] overflow-hidden" : ""}`}
              style={{
                color: previewHeadingTextColor,
                fontSize: previewHeadingFontSize,
                fontWeight: isRoseInstitutTemplate ? 600 : preview.headingFontWeight,
              }}
            >
              {preview.subtitle.trim() || (preview.gameType === "scratch" ? DEFAULT_SCRATCH_SUBTITLE : "Découvrez votre animation")}
            </h3>
          )}
        </div>
        {preview.gameType === "wheel" && preview.wheelSubtitle.trim() ? (
          <p
            className={`okado-wheel-subtitle ${preview.headingAlignmentClass}`}
            style={{
              color: preview.logoTextColor,
              fontFamily: wheelSubtitleFontFamily(preview.headingFontFamily),
              marginTop: `${preview.subtitleSpacingPx}px`,
            }}
          >
            {preview.wheelSubtitle}
          </p>
        ) : null}
          </>
        ) : null}

        <div
          className={
            preview.gameType === "wheel"
              ? compact
                ? "-mx-3"
                : "-mx-4"
              : undefined
          }
          style={{
            marginTop: `${isImmersiveScratchTemplate ? 0 : scalePreviewValue(preview.gameType === "wheel" ? campaignWheelBlockSpacingPx(preview.blockSpacingPx) : preview.blockSpacingPx)}px`,
            height: preview.gameType === "wheel" ? compact ? "376px" : "470px" : undefined,
            marginBottom:
              preview.gameType === "wheel" ? (compact ? "-20px" : "-24px") : undefined,
          }}
        >
          {preview.gameType === "wheel" ? (
            isCocoricoTemplate ? (
              <CocoricoWheel
                primaryColor={preview.cocoricoPrimaryColor}
                secondaryColor={isCocoricoDuoTemplate ? preview.cocoricoSecondaryColor : undefined}
                palette={isCocoricoDuoTemplate ? "duo" : "classic"}
                segments={preview.previewSegments}
                winningSegmentId={preview.winningSegmentId}
                buttonStyle={{
                  backgroundColor: preview.buttonStyle.backgroundColor,
                  textColor: preview.buttonStyle.textColor,
                }}
                buttonEnabled
                framing="editor"
              />
            ) : isImmersiveTemplate ? (
              <ImmersiveWheel
                accent={preview.accent}
                wheelStyle={preview.wheelStyle}
                template={preview.gamePageTemplateId as "cosmic-orbit" | "sunburst-festival"}
                buttonStyle={{
                  backgroundColor: preview.buttonStyle.backgroundColor,
                  textColor: preview.buttonStyle.textColor,
                  borderColor: preview.buttonStyle.borderColor,
                }}
                segments={preview.previewSegments}
                buttonEnabled
                winningSegmentId={preview.winningSegmentId}
                framing="editor"
              />
            ) : (
              <WheelOfFortune
                accent={preview.accent}
                wheelStyle={preview.wheelStyle}
                pageTemplate={
                  preview.gamePageTemplateId === "restaurant-pop"
                    ? "restaurant-pop"
                    : preview.gamePageTemplateId === "signature-glossy"
                      ? "signature-glossy"
                      : isRoseInstitutTemplate
                      ? "rose-institut"
                      : isBeautyWheelTemplate(preview.gamePageTemplateId)
                        ? preview.gamePageTemplateId
                        : "classic"
                }
                buttonStyle={{
                  backgroundColor: preview.buttonStyle.backgroundColor,
                  textColor: preview.buttonStyle.textColor,
                  borderColor: preview.buttonStyle.borderColor,
                }}
                segments={preview.previewSegments}
                buttonEnabled
                winningSegmentId={preview.winningSegmentId}
                framing="editor"
              />
            )
          ) : (
            isImmersiveScratchTemplate ? (
              <ImmersiveScratchTicket
                accent={preview.accent}
                resultLabel={preview.previewPrize}
                enabled={false}
                onReveal={() => undefined}
                logoMode={preview.logoMode}
                logoText={preview.logoText}
                logoUrl={preview.logoUrl}
                headline={preview.subtitle}
                secondaryText={preview.scratchSubtitle}
                headingTextColor={previewHeadingTextColor}
                logoTextColor={preview.logoTextColor}
                headingFontClass={preview.headingFontClass}
                headingFontFamily={preview.headingFontFamily}
                headingFontSizePx={preview.headingFontSizePx}
                headingFontSize={fluidType(scalePreviewValue(preview.headingFontSizePx), {
                  minRatio: 0.82,
                  maxRatio: 1.08,
                  viewportStep: 0.3,
                })}
                headingFontWeight={preview.headingFontWeight}
                headingAlignmentClass={preview.headingAlignmentClass}
                logoAlignmentClass={preview.logoAlignmentClass}
                logoBottomSpacingPx={scalePreviewValue(preview.logoBottomSpacingPx)}
                textToScratchSpacingPx={scalePreviewValue(preview.blockSpacingPx)}
                subtitleSpacingPx={scalePreviewValue(preview.subtitleSpacingPx)}
                logoWidthPx={scalePreviewValue(preview.logoWidthPx)}
                logoTextSizePx={scalePreviewValue(preview.logoTextSizePx)}
                fitContainer
                template={preview.gamePageTemplateId as ImmersiveScratchTemplateId}
              />
            ) : (
              <ScratchGame
                accent={preview.accent}
                resultLabel={preview.previewPrize}
                enabled={false}
                onReveal={() => undefined}
              />
            )
          )}
        </div>

        {preview.gameType !== "wheel" && !isImmersiveScratchTemplate ? (
          <button
            type="button"
            className={`okado-preview-cta mx-auto block w-full max-w-[360px] rounded-[24px] border font-semibold ${preview.previewCtaClass}`}
            style={{
              marginTop: `${scalePreviewValue(preview.blockSpacingPx)}px`,
              backgroundColor: preview.buttonStyle.backgroundColor,
              color: preview.buttonStyle.textColor,
              borderColor: preview.buttonStyle.borderColor,
              fontSize: fluidType(scalePreviewValue(preview.buttonStyle.textSizePx), {
                minRatio: 0.86,
                maxRatio: 1.08,
                viewportStep: 0.24,
              }),
              fontWeight: preview.buttonStyle.isBold ? 700 : 400,
            }}
          >
            {preview.ctaLabel}
          </button>
        ) : null}
        </div>
      </div>
    </div>
  );
});

const CampaignActionCard = memo(function CampaignActionCard({
  action,
  index,
  totalActions,
  onUpdate,
  onRemove,
  onMove,
}: {
  action: CampaignAction;
  index: number;
  totalActions: number;
  onUpdate: (actionId: string, patch: Partial<CampaignAction>) => void;
  onRemove: (actionId: string) => void;
  onMove: (actionId: string, direction: "up" | "down") => void;
}) {
  return (
    <div className="rounded-[24px] border border-[#dbe4f0] bg-white p-4 shadow-[0_12px_30px_rgba(122,136,166,0.08)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-[8px] border border-[#d7e0ed] bg-[#f7f9fc] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#64748b]">
            Action {index + 1}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onMove(action.id, "up")}
            disabled={index === 0}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#d7e0ed] bg-white text-[#182033] transition hover:bg-linen-canvas disabled:opacity-40"
            aria-label={`Monter l'action ${index + 1}`}
            title="Monter"
          >
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(action.id, "down")}
            disabled={index === totalActions - 1}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#d7e0ed] bg-white text-[#182033] transition hover:bg-linen-canvas disabled:opacity-40"
            aria-label={`Descendre l'action ${index + 1}`}
            title="Descendre"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className={`grid items-end gap-4 ${
          action.kind === "crm" ? "md:grid-cols-[0.74fr_auto]" : "md:grid-cols-[0.72fr_1fr_auto]"
        }`}
      >
        <label className="flex h-full flex-col text-sm">
          <span className="mb-2 flex h-6 items-center gap-3 leading-6 text-[#616b7c]"><SocialChannelIcon channel={action.kind} /><span>Canal</span></span>
          <select
            value={action.kind}
            onChange={(event) => onUpdate(action.id, { kind: event.target.value as ActionKind })}
            className="h-12 w-full rounded-[18px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
          >
            {actionKindOptions.map((kind) => (
              <option key={kind} value={kind}>
                {actionKindLabel(kind)}
              </option>
            ))}
          </select>
        </label>

        {action.kind !== "crm" ? (
          <label className="flex h-full flex-col text-sm">
            <span className="mb-2 flex h-6 items-center leading-6 text-[#616b7c]">Lien</span>
            <input
              value={action.url}
              onChange={(event) => onUpdate(action.id, { url: event.target.value })}
              className="h-12 w-full rounded-[18px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
              placeholder="https://..."
            />
          </label>
        ) : null}

        <div className="flex items-end gap-2">
          {action.kind !== "crm" ? (
            <a
              href={normalizeUrl(action.url)}
              target="_blank"
              rel="noreferrer"
              aria-label={`Ouvrir le lien de l'action ${index + 1}`}
              title="Ouvrir le lien"
              className="inline-flex h-[48px] w-[48px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-[#d7e0ed] bg-white text-[#182033] transition hover:bg-linen-canvas"
            >
              <SquareArrowOutUpRight className="h-5 w-5" aria-hidden="true" />
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => onRemove(action.id)}
            aria-label={`Supprimer l'action ${index + 1}`}
            title="Supprimer"
            className="inline-flex h-[48px] w-[48px] cursor-pointer items-center justify-center rounded-[8px] border border-[#111827] bg-[#111827] text-white transition hover:bg-[#273142]"
          >
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
});
const CampaignPrizeRow = memo(function CampaignPrizeRow({
  prize,
  isExistingCampaign,
  onUpdate,
  onRemove,
  onOpenConditions,
}: {
  prize: EditorState["prizes"][number];
  isExistingCampaign: boolean;
  onUpdate: (
    prizeId: string | undefined,
    patch: Partial<EditorState["prizes"][number]>,
  ) => void;
  onRemove: (prizeId: string | undefined) => void;
  onOpenConditions: (prizeId: string | undefined) => void;
}) {
  const gridColumns = isExistingCampaign
    ? "xl:grid-cols-[minmax(180px,1.35fr)_minmax(100px,.7fr)_minmax(110px,.75fr)_minmax(130px,.9fr)_minmax(120px,.85fr)_minmax(120px,1.15fr)_56px]"
    : "xl:grid-cols-[minmax(180px,1.5fr)_minmax(100px,.7fr)_minmax(130px,.9fr)_minmax(120px,.85fr)_minmax(120px,1.15fr)_56px]";

  return (
    <div className={`grid gap-3 rounded-[24px] border border-[#dbe4f0] bg-white p-4 ${gridColumns} xl:items-center`}>
      <label className="text-sm">
        <span className="mb-2 block text-[#616b7c] xl:hidden">Dotation</span>
        <input
          value={prize.label}
          onChange={(event) => onUpdate(prize.id, { label: event.target.value })}
          className="w-full rounded-[18px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
        />
      </label>

      <label className="text-sm">
        <span className="mb-2 block text-[#616b7c] xl:hidden">Stock initial</span>
        <input
          type="number"
          min={0}
          value={prize.totalQuantity ?? ""}
          placeholder="Illimité"
          readOnly={isExistingCampaign}
          onChange={(event) =>
            onUpdate(prize.id, {
              totalQuantity: event.target.value === "" ? null : Number(event.target.value),
            })
          }
          className={`w-full rounded-[18px] border border-[#d7e0ed] px-4 py-3 outline-none ${
            isExistingCampaign ? "cursor-default bg-linen-canvas text-ash" : "bg-white"
          }`}
        />
        {isExistingCampaign ? (
          <span className="mt-2 block text-xs text-[#8993a6]">Référence de départ</span>
        ) : null}
      </label>

      {isExistingCampaign ? (
        <label className="text-sm">
          <span className="mb-2 block text-[#616b7c] xl:hidden">Stock disponible</span>
          <input
            type="number"
            min={0}
            value={prize.remainingQuantity ?? ""}
            placeholder="Illimité"
            onChange={(event) =>
              onUpdate(prize.id, {
                remainingQuantity: event.target.value === "" ? null : Number(event.target.value),
              })
            }
            className="w-full rounded-[18px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
          />
        </label>
      ) : null}

      <label className="text-sm">
        <span className="mb-2 block text-[#616b7c] xl:hidden">Probabilité de gain (%)</span>
        <input
          type="number"
          min={0}
          max={100}
          value={prize.probability}
          onChange={(event) => onUpdate(prize.id, { probability: Number(event.target.value || 0) })}
          className="w-full rounded-[18px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
        />
      </label>

      <label className="text-sm">
        <span className="mb-2 block text-[#616b7c] xl:hidden">Coût unitaire</span>
        <input
          type="number"
          min={0}
          step="0.1"
          value={prize.estimatedUnitCostKnown === false ? "" : prize.estimatedUnitCost}
          onChange={(event) =>
            onUpdate(prize.id, { estimatedUnitCost: Number(event.target.value || 0), estimatedUnitCostKnown: event.target.value !== "" })
          }
          className="w-full rounded-[18px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
        />
      </label>

      <div className="flex flex-wrap items-center justify-end gap-2 xl:justify-start">
        <button
          type="button"
          onClick={() => onOpenConditions(prize.id)}
          className="min-h-[48px] rounded-[18px] border border-[#d7e0ed] bg-white px-4 py-3 text-sm font-semibold text-[#182033] transition hover:bg-linen-canvas"
        >
          Conditions
        </button>
      </div>
      <button
        type="button"
        onClick={() => onRemove(prize.id)}
        aria-label={`Supprimer le lot ${prize.label || ""}`.trim()}
        title="Supprimer"
        className="inline-flex h-[48px] w-[48px] cursor-pointer items-center justify-center justify-self-end rounded-[8px] border border-[#111827] bg-[#111827] text-white transition hover:bg-[#273142] xl:justify-self-start"
      >
        <Trash2 className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
});
function toEditorState(merchant: Merchant, campaign: CampaignPerformance | null): EditorState {
  if (!campaign) {
    return createDefaultState(merchant);
  }

  const templateId = campaign.campaign.presentation.layout.templateId ?? "classic";
  const defaultSubtitleSpacing = defaultWheelSubtitleSpacingForTemplate(templateId);

  return {
    id: campaign.campaign.id,
    merchantId: merchant.id,
    title: campaign.campaign.title,
    subtitle: limitCampaignSubtitleLines(
      campaign.campaign.gameType === "wheel"
        ? normalizeWheelSubtitle(campaign.campaign.subtitle)
        : campaign.campaign.subtitle,
      campaign.campaign.gameType === "wheel" && isBeautyWheelTemplate(templateId)
        ? MAX_BEAUTY_WHEEL_TITLE_LINES
        : undefined,
    ),
    emailCaptureEnabled: campaign.campaign.emailCaptureEnabled,
    googleClickRequired: campaign.campaign.googleClickRequired,
    googleClickAcceptanceId: campaign.campaign.googleClickAcceptanceId,
    gameType: campaign.campaign.gameType,
    ctaLabel: campaign.campaign.ctaLabel,
    isActive: campaign.campaign.isActive,
    logoMode: campaign.campaign.logoMode ?? (campaign.campaign.logoUrl ? "image" : "text"),
    logoText: campaign.campaign.logoText ?? merchant.companyName,
    logoUrl: campaign.campaign.logoUrl,
    accent:
      campaign.campaign.gameType === "scratch"
        ? normalizeScratchAccent(
            campaign.campaign.accent,
            campaign.campaign.presentation.layout.templateId,
          )
        : campaign.campaign.accent,
    presentation: {
      ...campaign.campaign.presentation,
      background: {
        ...campaign.campaign.presentation.background,
        color: wheelBackgroundForTemplate(
          campaign.campaign.presentation.layout.templateId ?? "classic",
          campaign.campaign.presentation.background.color,
          campaign.campaign.presentation.wheel.loseColor,
        ),
      },
      heading: {
        ...campaign.campaign.presentation.heading,
        textColor: campaign.campaign.gameType === "scratch"
          ? resolveScratchTemplateTextColor(campaign.campaign.presentation.heading.textColor, templateId)
          : campaign.campaign.presentation.heading.textColor,
        fontFamily: campaign.campaign.presentation.heading.fontFamily ?? "display",
        fontWeight: campaign.campaign.presentation.heading.fontWeight ?? 600,
        align: isBeautyWheelTemplate(templateId) ? campaign.campaign.presentation.heading.align : "center",
      },
      button: {
        ...campaign.campaign.presentation.button,
        isBold: campaign.campaign.presentation.button.isBold ?? true,
      },
      layout: {
        ...campaign.campaign.presentation.layout,
        blockSpacingPx: clampCampaignSpacingPx(
          campaign.campaign.presentation.layout.blockSpacingPx ??
            (campaign.campaign.gameType === "wheel" ? defaultWheelBlockSpacingForTemplate(templateId) : 20),
        ),
        templateId,
        subtitleSpacingPx: clampCampaignSpacingPx(
          campaign.campaign.presentation.layout.subtitleSpacingPx ??
            defaultSubtitleSpacing,
          defaultSubtitleSpacing,
        ),
      },
      logo: {
        ...campaign.campaign.presentation.logo,
        textColor: campaign.campaign.gameType === "scratch"
          ? (halloweenScratchTemplate(templateId)?.logo ?? resolveScratchTemplateTextColor(campaign.campaign.presentation.logo.textColor ?? campaign.campaign.presentation.heading.textColor, templateId))
          : campaign.campaign.presentation.logo.textColor,
        marginBottomPx: clampCampaignSpacingPx(
          campaign.campaign.presentation.logo.marginBottomPx ??
            (campaign.campaign.gameType === "wheel" ? DEFAULT_WHEEL_SPACING_PX : 20),
        ),
      },
      poster: normalizePosterSettings(
        campaign.campaign.presentation.poster,
        createPosterSettingsDefaults({
          logoMode: campaign.campaign.logoMode ?? "text",
          logoText: campaign.campaign.logoText ?? merchant.companyName,
          logoUrl: undefined,
          logoSizePercent: campaign.campaign.presentation.logo.sizePercent,
          logoBottomMarginPx: campaign.campaign.presentation.poster?.logoBottomMarginPx ?? 10,
          backgroundMode: campaign.campaign.presentation.background.mode,
          backgroundColor: campaign.campaign.presentation.background.color,
          backgroundImageUrl: "",
          headline: campaign.campaign.subtitle,
          headlineTextColor: campaign.campaign.presentation.wheel.winColor,
          headlineFontSizePx: campaign.campaign.presentation.heading.fontSizePx,
          headlineFontFamily:
            campaign.campaign.presentation.poster?.headlineFontFamily ?? "geogrotesque",
          wheel: {
            ...campaign.campaign.presentation.wheel,
            winColor: campaign.campaign.presentation.wheel.loseColor,
            alternateWinColor: campaign.campaign.presentation.wheel.loseColor,
            rimColor: campaign.campaign.presentation.wheel.loseColor,
          },
          footerBackgroundColor: campaign.campaign.accent.signal,
        }),
      ),
      email: normalizeCampaignEmailSettings(
        campaign.campaign.presentation.email,
        createCampaignEmailDefaults(merchant),
      ),
    },
    // E-mail capture is now a dedicated option, not a marketing action.
    actions: campaign.campaign.actions.filter((action) => action.kind !== "crm"),
    rewardRules: campaign.campaign.rewardRules,
    prizes: campaign.prizes.map((prize) => ({
      id: prize.id,
      label: prize.label,
      totalQuantity: prize.totalQuantity,
      remainingQuantity: prize.remainingQuantity,
      probability: prize.probability,
      estimatedUnitCost: prize.estimatedUnitCost,
      estimatedUnitCostKnown: prize.estimatedUnitCostKnown,
      purchaseRequired: Boolean(prize.purchaseRequired),
      usageConditions: prize.usageConditions ?? "",
    })),
  };
}

function buildPreviewSegments(prizes: EditorState["prizes"]): PreviewSegment[] {
  return buildWheelVisualSegments(
    prizes.map((prize, index) => ({
      id: prize.id || `preview-win-${index}`,
      label: prize.label,
      probability: prize.probability,
    })),
  );
}

export function buildCampaignLivePreviewModel(
  form: CampaignSetupInput,
  merchant: Merchant,
): CampaignEditorPreviewModel {
  const templateId = form.presentation.layout.templateId ?? "classic";
  const previewAccent =
    form.gameType === "scratch"
      ? resolveScratchAccent(form.accent, templateId)
      : form.accent;
  const previewSegments = buildPreviewSegments(form.prizes);
  const previewWinningSegment = previewSegments.find((segment) => segment.tone === "win") ?? previewSegments[0];
  const winningSegmentId = previewWinningSegment?.id ?? "win";
  const logoAlignmentClass =
    form.presentation.logo.align === "left"
      ? "justify-start"
      : form.presentation.logo.align === "right"
        ? "justify-end"
        : "justify-center";
  const headingAlignmentClass =
    form.presentation.heading.align === "left"
      ? "text-left"
      : form.presentation.heading.align === "right"
        ? "text-right"
        : "text-center";
  const headingFontClass = textFontClass(form.presentation.heading.fontFamily);
  const logoSizePercent = clampCampaignLogoSizePercent(form.presentation.logo.sizePercent);
  const logoWidthPx = Math.round(Math.max(56, Math.min(720, logoSizePercent * 3)));
  const logoTextSizePx = Math.round(
    campaignLogoTextSizePx(logoSizePercent, form.gameType) * (isBeautyWheelTemplate(templateId) || templateId === "rose-institut" ? 0.9 : 1),
  );
  const pageBackgroundColor = templateId === "cocorico-duo-wheel"
    ? wheelBackgroundForTemplate(templateId, form.presentation.background.color, form.presentation.wheel.loseColor)
    : form.presentation.background.color;
  const backgroundImage =
    christmasScratchBackgroundImage(templateId, form.presentation.background) ??
    (beautyScratchTemplate(templateId)
      ? `url("${beautyScratchTemplate(templateId)!.background}")`
      : form.presentation.background.mode === "image" && form.presentation.background.imageUrl
      ? userBackgroundImageStyle(form.presentation.background.imageUrl)
      : templateId === "restaurant-pop" || templateId === "signature-glossy"
        ? restaurantPopBackground(form.presentation.background.color, form.presentation.wheel.loseColor)
        : templateId === "classic"
          ? classicWheelBackground(form.presentation.wheel.loseColor)
        : templateId === "rose-institut"
          ? roseInstitutWheelBackground(form.presentation.background.color)
          : isBeautyWheelTemplate(templateId)
            ? beautyWheelBackground(templateId, form.presentation.background.color, form.presentation.wheel.loseColor)
            : templateId === "cocorico-duo-wheel"
              ? `linear-gradient(${pageBackgroundColor}, ${pageBackgroundColor})`
            : isCocoricoWheelTemplate(templateId)
              ? `radial-gradient(circle at 14% 12%, ${withHexAlpha(deriveLighterHex(resolveCocoricoBackgroundColor(form.presentation.background.color), 0.32), "e6")} 0 10%, transparent 11%), radial-gradient(circle at 88% 26%, ${withHexAlpha(deriveLighterHex(resolveCocoricoBackgroundColor(form.presentation.background.color), 0.12), "b3")} 0 15%, transparent 16%), linear-gradient(160deg, ${resolveCocoricoBackgroundColor(form.presentation.background.color)} 0%, ${resolveCocoricoBackgroundColor(form.presentation.background.color)} 48%, #063d78 100%)`
              : templateId === "cosmic-orbit"
              ? `radial-gradient(circle at 50% 112%, ${withHexAlpha(form.presentation.wheel.loseColor, "52")} 0 24%, transparent 43%), radial-gradient(circle at 9% 12%, ${withHexAlpha(form.presentation.wheel.winColor, "2b")} 0 14%, transparent 25%), linear-gradient(155deg, #07142e 0%, #0b1d42 55%, #071126 100%)`
                : templateId === "scratch-vault"
                ? `radial-gradient(circle at 50% 108%, ${withHexAlpha(previewAccent.signal, "58")} 0 27%, transparent 48%), radial-gradient(circle at 15% 10%, ${withHexAlpha(form.presentation.wheel.winColor, "4d")} 0 12%, transparent 22%), linear-gradient(155deg, #071126b8 0%, #111b3b99 56%, #071126b8 100%)`
                : templateId === "scratch-confetti"
                  ? `radial-gradient(circle at 12% 9%, ${withHexAlpha(previewAccent.signal, "52")} 0 10%, transparent 11%), radial-gradient(circle at 94% 12%, ${withHexAlpha(form.presentation.wheel.winColor, "30")} 0 12%, transparent 13%), linear-gradient(180deg, #f59e0b99 0%, #f9731680 58%, #ea580c99 100%)`
              : templateId === "sunburst-festival"
            ? `radial-gradient(circle at 12% 10%, ${withHexAlpha(form.presentation.wheel.loseColor, "33")} 0 12%, transparent 13%), radial-gradient(circle at 94% 18%, ${withHexAlpha(form.presentation.wheel.winColor, "38")} 0 14%, transparent 15%), linear-gradient(180deg, #fffdf5 0%, #fff8e8 56%, #fff2ce 100%)`
              : templateId === "scratch-coral"
              ? `radial-gradient(circle at 50% 0%, ${withHexAlpha(previewAccent.signal, "24")} 0 18%, transparent 42%), linear-gradient(180deg, #fffaf580 0%, #ffffff66 72%, #fff3e880 100%)`
              : templateId === "scratch-lilac"
                ? `radial-gradient(circle at 50% 0%, ${withHexAlpha(previewAccent.signal, "2c")} 0 20%, transparent 44%), linear-gradient(180deg, #fffaff80 0%, #f7edff80 100%)`
                : templateId === "scratch-sunburst"
                  ? `repeating-conic-gradient(from -18deg at 50% -2%, ${withHexAlpha(previewAccent.signal, "52")} 0deg 12deg, transparent 12deg 24deg), linear-gradient(180deg, #fff4bf99 0%, #ffdc5880 68%, #fff0c599 100%)`
            : "");

  return {
    formId: form.id ?? "new-campaign",
    backgroundStyle: {
      backgroundColor: pageBackgroundColor,
      backgroundImage,
      backgroundPosition: "center",
      backgroundSize: "cover",
      fontFamily: textFontFamily(form.presentation.heading.fontFamily),
    },
    hasCustomBackgroundImage: form.presentation.background.mode === "image" && Boolean(form.presentation.background.imageUrl),
    selectedBackgroundImageUrl: form.presentation.background.mode === "image" ? form.presentation.background.imageUrl : undefined,
    logoMode: form.logoMode,
    logoAlignmentClass,
    logoBottomSpacingPx: clampCampaignSpacingPx(form.presentation.logo.marginBottomPx),
    logoWidthPx,
    logoTextSizePx,
      logoUrl: form.logoUrl ?? "",
      logoText: form.logoText?.trim() || merchant.companyName,
      logoTextColor: form.gameType === "scratch"
        ? (halloweenScratchTemplate(templateId)?.logo ?? resolveScratchTemplateTextColor(form.presentation.logo.textColor ?? form.presentation.heading.textColor, templateId))
        : form.presentation.logo.textColor ?? form.presentation.heading.textColor,
      headingAlignmentClass,
      headingFontClass,
      headingFontFamily: form.presentation.heading.fontFamily,
      headingTextColor:
      templateId === "cosmic-orbit" || isCocoricoWheelTemplate(templateId)
        ? "#f8fbff"
        : form.gameType === "scratch" && !templateId.startsWith("travel-scratch-") &&
            form.presentation.heading.textColor.toLowerCase() === "#1f2937"
          ? previewAccent.ink
          : form.gameType === "scratch"
            ? resolveScratchTemplateTextColor(form.presentation.heading.textColor, templateId)
            : form.presentation.heading.textColor,
    headingFontSizePx: form.presentation.heading.fontSizePx,
    headingFontWeight: form.presentation.heading.fontWeight ?? 600,
    subtitle: limitCampaignSubtitleLines(
      form.subtitle,
      form.gameType === "wheel" && isBeautyWheelTemplate(templateId)
        ? MAX_BEAUTY_WHEEL_TITLE_LINES
        : undefined,
    ),
    scratchSubtitle: limitCampaignSubtitleLines(form.presentation.layout.scratchSubtitle ?? ""),
    wheelSubtitle: limitCampaignSubtitleLines(form.presentation.layout.wheelSubtitle ?? ""),
    blockSpacingPx: clampCampaignSpacingPx(form.presentation.layout.blockSpacingPx),
    subtitleSpacingPx: clampCampaignSpacingPx(
      form.presentation.layout.subtitleSpacingPx,
      DEFAULT_WHEEL_SUBTITLE_SPACING_PX,
    ),
    gamePageTemplateId: templateId,
    gameType: form.gameType,
    accent: previewAccent,
    wheelStyle: form.presentation.wheel,
    wheelPrimaryColor: form.presentation.wheel.loseColor,
    cocoricoPrimaryColor: templateId === "cocorico-duo-wheel"
      ? form.presentation.wheel.loseColor
      : resolveCocoricoPrimaryColor(form.presentation.wheel.loseColor),
    cocoricoSecondaryColor: form.presentation.wheel.alternateLoseColor,
    buttonStyle: {
      backgroundColor: form.presentation.button.backgroundColor,
      textColor: form.presentation.button.textColor,
      borderColor: form.gameType === "wheel" ? form.presentation.wheel.rimColor : form.presentation.button.borderColor,
      textSizePx: form.presentation.button.textSizePx,
      isBold: form.presentation.button.isBold ?? true,
    },
    previewSegments,
    winningSegmentId,
    previewPrize: form.prizes.find((prize) => prize.id === previewWinningSegment?.id)?.label || previewWinningSegment?.label || "Cadeau surprise",
    ctaLabel: form.ctaLabel,
    previewCtaClass: buttonSizeMap[form.presentation.button.size],
  };
}

function syncActionLabel(kind: ActionKind, currentLabel: string) {
  if (kind === "custom" && currentLabel.trim()) {
    return currentLabel;
  }

  return actionKindCta(kind);
}

function buildClassicSetupPayload(form: EditorState) {
  return {
    ...form,
    prizes: form.prizes.map((prize) => ({
      id: prize.id,
      label: prize.label,
      totalQuantity: prize.totalQuantity,
      remainingQuantity: prize.remainingQuantity,
      probability: prize.probability,
      estimatedUnitCost: prize.estimatedUnitCost,
      estimatedUnitCostKnown: prize.estimatedUnitCostKnown,
      purchaseRequired: Boolean(prize.purchaseRequired),
      usageConditions: prize.usageConditions,
    })),
    creationMode: "editor" as const,
    actions: form.actions
      .filter((action) => action.kind === "crm" || action.url.trim())
      .map((action) => ({
        ...action,
        label: syncActionLabel(action.kind, action.label),
        url: normalizeUrl(action.url),
      })),
  };
}

type ImageUploadField = "campaign-logo" | "background" | "poster-logo" | "poster-background";

function uploadUserImage(
  event: ChangeEvent<HTMLInputElement>,
  onLoaded: (value: string) => void,
  onError: ((message: string) => void) | undefined,
  field: ImageUploadField,
  onUploadStateChange: (isUploading: boolean) => void,
) {
  const file = event.target.files?.[0];

  if (!file) {
    return;
  }

  event.target.value = "";
  const kind = field === "background" || field === "poster-background" ? "background" : "logo";
  onUploadStateChange(true);
  void uploadMerchantImageFile(file, kind)
    .then(({ url }) => onLoaded(url))
    .catch((error: unknown) => onError?.(error instanceof Error ? error.message : "Import de l’image impossible."))
    .finally(() => onUploadStateChange(false));
}

export function CampaignEditor({
  merchant,
  initialCampaign = null,
  deferInlineAssets = false,
}: CampaignEditorProps) {
  const router = useRouter();
  const { confirmNoMarketingAction, noMarketingActionDialog } = useNoMarketingActionConfirmation();
  const [form, setForm] = useState<EditorState>(toEditorState(merchant, initialCampaign));
  const headingSizeManuallyEdited = useRef(false);
  const [lastSavedFormSnapshot, setLastSavedFormSnapshot] = useState(() =>
    JSON.stringify(toEditorState(merchant, initialCampaign)),
  );
  const formRef = useRef(form);
  const wheelTemplateState = useRef<NonNullable<CampaignSetupInput["presentation"]["layout"]["wheelTemplateStyles"]>>(
    initialCampaign?.campaign.presentation.layout.wheelTemplateStyles ?? {},
  );

  function selectBeautyWheelTemplate(templateId: GamePageTemplateId) {
    const seasonalTheme = christmasWheelTheme(templateId);
    if (seasonalTheme) {
      captureClientProductEvent("campaign_template_selected", { campaignType: "wheel", templateKey: templateId, wizardMode: "classic" });
      setForm((current) => {
        const previousId = current.presentation.layout.templateId ?? DEFAULT_GAME_PAGE_TEMPLATE_ID;
        if (previousId === templateId) return current;
        wheelTemplateState.current[previousId] = {
          wheel: current.presentation.wheel, backgroundColor: current.presentation.background.color,
          scratchSignal: current.accent.signal, scratchTextColor: current.accent.ink,
          headingTextColor: current.presentation.heading.textColor,
          logoTextColor: current.presentation.logo.textColor ?? current.presentation.heading.textColor,
          headingFontFamily: current.presentation.heading.fontFamily, headingAlign: current.presentation.heading.align,
          logoAlign: current.presentation.logo.align, logoBottomSpacingPx: current.presentation.logo.marginBottomPx,
          buttonBackgroundColor: current.presentation.button.backgroundColor,
          blockSpacingPx: current.presentation.layout.blockSpacingPx, subtitleSpacingPx: current.presentation.layout.subtitleSpacingPx,
        };
        const remembered = wheelTemplateState.current[templateId];
        return {
          ...current,
          presentation: {
            ...current.presentation,
            layout: { ...current.presentation.layout, templateId, wheelTemplateStyles: { ...current.presentation.layout.wheelTemplateStyles, [previousId]: wheelTemplateState.current[previousId] }, blockSpacingPx: remembered?.blockSpacingPx ?? defaultWheelBlockSpacingForTemplate(templateId), subtitleSpacingPx: remembered?.subtitleSpacingPx ?? defaultWheelSubtitleSpacingForTemplate(templateId) },
            background: { ...current.presentation.background, color: remembered?.backgroundColor ?? seasonalTheme.background },
            wheel: remembered?.wheel ?? wheelPaletteForTemplate(templateId, createDefaultWheelSettings()),
            heading: { ...current.presentation.heading, fontFamily: remembered?.headingFontFamily ?? wheelHeadingFontForTemplateSelection(templateId, current.presentation.heading.fontFamily), textColor: remembered?.headingTextColor ?? wheelHeadingColorForTemplateSelection(templateId, current.presentation.heading.textColor), align: remembered?.headingAlign ?? "center" },
            logo: { ...current.presentation.logo, textColor: remembered?.logoTextColor ?? wheelLogoColorForTemplateSelection(templateId, current.presentation.logo.textColor ?? current.presentation.heading.textColor), marginBottomPx: wheelLogoGapForTemplateSelection(templateId, previousId, current.presentation.logo.marginBottomPx, remembered?.logoBottomSpacingPx), align: remembered?.logoAlign ?? "center" },
            button: { ...current.presentation.button, backgroundColor: remembered?.buttonBackgroundColor ?? seasonalTheme.button },
          },
        };
      });
      return;
    }
    if (templateId === "rose-institut") {
      captureClientProductEvent("campaign_template_selected", {
        campaignType: "wheel",
        templateKey: templateId,
        wizardMode: "classic",
      });
      setForm((current) => {
        const previousId = current.presentation.layout.templateId ?? DEFAULT_GAME_PAGE_TEMPLATE_ID;
        if (previousId === templateId) return current;
        wheelTemplateState.current[previousId] = {
          wheel: current.presentation.wheel,
          backgroundColor: current.presentation.background.color,
          scratchSignal: current.accent.signal,
          scratchTextColor: current.accent.ink,
          headingTextColor: current.presentation.heading.textColor,
          logoTextColor: current.presentation.logo.textColor ?? current.presentation.heading.textColor,
          headingFontFamily: current.presentation.heading.fontFamily,
          headingAlign: current.presentation.heading.align,
          logoAlign: current.presentation.logo.align,
          logoBottomSpacingPx: current.presentation.logo.marginBottomPx,
          buttonBackgroundColor: current.presentation.button.backgroundColor,
          subtitleSpacingPx: current.presentation.layout.subtitleSpacingPx,
        };
        const remembered = wheelTemplateState.current[templateId];
        const wheel = remembered?.wheel ?? wheelPaletteForTemplate(templateId, createDefaultWheelSettings());
        return {
          ...current,
          presentation: {
            ...current.presentation,
            layout: {
              ...current.presentation.layout,
              templateId,
              wheelTemplateStyles: { ...current.presentation.layout.wheelTemplateStyles, [previousId]: wheelTemplateState.current[previousId] },
              subtitleSpacingPx: remembered?.subtitleSpacingPx ?? defaultWheelSubtitleSpacingForTemplate(templateId),
            },
            background: {
              ...current.presentation.background,
              color: remembered?.backgroundColor ?? wheelBackgroundForTemplateSelection(templateId, current.presentation.background.color),
            },
            wheel,
            heading: {
              ...current.presentation.heading,
              fontFamily: remembered?.headingFontFamily ?? DEFAULT_ROSE_INSTITUT_HEADING_FONT_FAMILY,
              textColor: remembered?.headingTextColor ?? DEFAULT_ROSE_INSTITUT_TEXT_COLOR,
              fontSizePx: [34, 40, 42].includes(current.presentation.heading.fontSizePx)
                ? DEFAULT_WHEEL_HEADING_FONT_SIZE_PX
                : current.presentation.heading.fontSizePx,
              align: remembered?.headingAlign ?? "center",
            },
            logo: {
              ...current.presentation.logo,
              textColor: remembered?.logoTextColor ?? DEFAULT_ROSE_INSTITUT_TEXT_COLOR,
              marginBottomPx: wheelLogoGapForTemplateSelection(templateId, previousId, current.presentation.logo.marginBottomPx, remembered?.logoBottomSpacingPx),
              align: remembered?.logoAlign ?? "center",
            },
            button: {
              ...current.presentation.button,
              backgroundColor: remembered?.buttonBackgroundColor ?? DEFAULT_ROSE_INSTITUT_TEXT_COLOR,
            },
          },
        };
      });
      return;
    }
    const theme = beautyWheelTheme(templateId)!;
    captureClientProductEvent("campaign_template_selected", {
      campaignType: "wheel",
      templateKey: templateId,
      wizardMode: "classic",
    });
    setForm((current) => {
      const previousId = current.presentation.layout.templateId ?? DEFAULT_GAME_PAGE_TEMPLATE_ID;
      if (previousId === templateId) return current;
      wheelTemplateState.current[previousId] = {
        wheel: current.presentation.wheel,
        backgroundColor: current.presentation.background.color,
        scratchSignal: current.accent.signal,
        scratchTextColor: current.accent.ink,
        headingTextColor: current.presentation.heading.textColor,
        logoTextColor: current.presentation.logo.textColor ?? current.presentation.heading.textColor,
        headingFontFamily: current.presentation.heading.fontFamily,
        headingAlign: current.presentation.heading.align,
        logoAlign: current.presentation.logo.align,
        logoBottomSpacingPx: current.presentation.logo.marginBottomPx,
        buttonBackgroundColor: current.presentation.button.backgroundColor,
        blockSpacingPx: current.presentation.layout.blockSpacingPx,
        subtitleSpacingPx: current.presentation.layout.subtitleSpacingPx,
      };
      const remembered = wheelTemplateState.current[templateId];
      return {
        ...current,
        presentation: {
          ...current.presentation,
          layout: { ...current.presentation.layout, templateId, blockSpacingPx: remembered?.blockSpacingPx ?? defaultWheelBlockSpacingForTemplate(templateId), subtitleSpacingPx: remembered?.subtitleSpacingPx ?? defaultWheelSubtitleSpacingForTemplate(templateId), wheelTemplateStyles: { ...current.presentation.layout.wheelTemplateStyles, [previousId]: wheelTemplateState.current[previousId] } },
          background: { ...current.presentation.background, color: remembered?.backgroundColor ?? theme.background },
          wheel: remembered?.wheel ?? wheelPaletteForTemplate(templateId, createDefaultWheelSettings()),
          heading: { ...current.presentation.heading, fontFamily: remembered?.headingFontFamily ?? theme.font, textColor: remembered?.headingTextColor ?? theme.text, align: remembered?.headingAlign ?? "center" },
          logo: { ...current.presentation.logo, marginBottomPx: wheelLogoGapForTemplateSelection(templateId, previousId, current.presentation.logo.marginBottomPx, remembered?.logoBottomSpacingPx), textColor: remembered?.logoTextColor ?? beautyWheelLogoColor(theme.id), align: remembered?.logoAlign ?? "center" },
          button: { ...current.presentation.button, backgroundColor: remembered?.buttonBackgroundColor ?? theme.primary },
        },
      };
    });
  }
  function selectBeautyScratchTemplate(templateId: GamePageTemplateId) {
    const theme = scratchVisualTheme(templateId);
    if (!theme) return;
    captureClientProductEvent("campaign_template_selected", {
      campaignType: "scratch",
      templateKey: templateId,
      wizardMode: "classic",
    });
    setForm((current) => {
      if (current.presentation.layout.templateId === templateId) return current;
      const previousId = current.presentation.layout.templateId ?? DEFAULT_GAME_PAGE_TEMPLATE_ID;
      wheelTemplateState.current[previousId] = {
        wheel: current.presentation.wheel,
        backgroundColor: current.presentation.background.color,
        scratchSignal: current.accent.signal,
        scratchTextColor: current.accent.ink,
        headingTextColor: current.presentation.heading.textColor,
        logoTextColor: current.presentation.logo.textColor ?? current.presentation.heading.textColor,
        headingFontFamily: current.presentation.heading.fontFamily,
        headingAlign: current.presentation.heading.align,
        logoAlign: current.presentation.logo.align,
        logoBottomSpacingPx: current.presentation.logo.marginBottomPx,
        buttonBackgroundColor: current.presentation.button.backgroundColor,
        blockSpacingPx: current.presentation.layout.blockSpacingPx,
        subtitleSpacingPx: current.presentation.layout.subtitleSpacingPx,
      };
      const remembered = wheelTemplateState.current[templateId];
      return {
        ...current,
        presentation: {
          ...current.presentation,
          layout: {
            ...current.presentation.layout,
            templateId,
            wheelTemplateStyles: {
              ...current.presentation.layout.wheelTemplateStyles,
              [previousId]: wheelTemplateState.current[previousId],
            },
          },
          background: {
            ...current.presentation.background,
            color: remembered?.backgroundColor ?? wheelBackgroundForTemplateSelection(templateId, current.presentation.background.color, current.presentation.wheel.loseColor),
          },
          heading: {
            ...current.presentation.heading,
            fontFamily: remembered?.headingFontFamily ?? theme.font,
            textColor: remembered?.headingTextColor ?? theme.text,
            fontSizePx: travelScratchTheme(templateId) && !initialCampaign && !savedCampaignId && !headingSizeManuallyEdited.current && current.presentation.heading.fontSizePx === DEFAULT_SCRATCH_HEADING_FONT_SIZE_PX ? 40 : current.presentation.heading.fontSizePx,
          },
          logo: {
            ...current.presentation.logo,
            textColor: remembered?.logoTextColor ?? travelScratchTheme(templateId)?.logo ?? theme.text,
            marginBottomPx: wheelLogoGapForTemplateSelection(templateId, previousId, current.presentation.logo.marginBottomPx, remembered?.logoBottomSpacingPx),
          },
        },
        accent: {
          ...normalizeScratchAccent(current.accent, templateId),
          signal: remembered?.scratchSignal ?? theme.scratch.base,
          ink: remembered?.scratchTextColor ?? theme.text,
        },
      };
    });
  }
  const gameTypeState = useRef<Partial<Record<EditorState["gameType"], GameTypeState>>>({});
  const [backgroundLibrary, setBackgroundLibrary] = useState<BackgroundLibraryAsset[]>([]);
  const [isLibraryLoading, setIsLibraryLoading] = useState(false);
  const [libraryMessage, setLibraryMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const saveRequestInFlightRef = useRef(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"info" | "error">("info");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveDialogTone, setSaveDialogTone] = useState<"info" | "error">("info");
  const [saveDialogTitle, setSaveDialogTitle] = useState("Jeu enregistré");
  const [saveDialogDescription, setSaveDialogDescription] = useState(
    "Vos modifications ont bien été prises en compte.",
  );
  const [savedCampaignId, setSavedCampaignId] = useState<string | null>(
    initialCampaign?.campaign.id ?? null,
  );
  const [backgroundLibraryDialogOpen, setBackgroundLibraryDialogOpen] = useState(false);
  const [isExpertMode, setIsExpertMode] = useState(false);
  const [editingPrizeConditionsId, setEditingPrizeConditionsId] = useState<string | null>(null);
  const [prizeSuggestionsOpen, setPrizeSuggestionsOpen] = useState(false);
  const prizeSuggestions = usePrizeSuggestions(merchant);
  const [qrPreviewOpen, setQrPreviewOpen] = useState(false);
  const [diffusionQrOpen, setDiffusionQrOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSaveDialogOpen, setPreviewSaveDialogOpen] = useState(false);
  const [previewSaveError, setPreviewSaveError] = useState<string | null>(null);
  const [isSavingBeforePreview, setIsSavingBeforePreview] = useState(false);
  const [imageUploadErrors, setImageUploadErrors] = useState<
    Partial<Record<ImageUploadField, string>>
  >({});
  const [imageUploads, setImageUploads] = useState<Partial<Record<ImageUploadField, boolean>>>({});


  const previewSegments = useMemo(() => buildPreviewSegments(form.prizes), [form.prizes]);
  const formSnapshot = useMemo(() => JSON.stringify(form), [form]);
  const isDirty = lastSavedFormSnapshot !== formSnapshot;
  const totalPrizeProbability = useMemo(
    () => form.prizes.reduce((total, prize) => total + (Number(prize.probability) || 0), 0),
    [form.prizes],
  );
  const prizeValidationMessages = useMemo(
    () =>
      getPrizeValidationMessages(
        form.prizes,
        form.rewardRules.isWinningEveryTime,
      ),
    [form.prizes, form.rewardRules.isWinningEveryTime],
  );
  const remainingPrizeProbability = Math.max(0, 100 - totalPrizeProbability);
  const previewWinningSegment = previewSegments.find((segment) => segment.tone === "win") ?? previewSegments[0];
  const previewPrize = form.prizes.find((prize) => prize.id === previewWinningSegment?.id)?.label || previewWinningSegment?.label || "Cadeau surprise";
  const previewCtaClass = buttonSizeMap[form.presentation.button.size];
  const logoSizePercent = clampCampaignLogoSizePercent(form.presentation.logo.sizePercent);
  const logoWidthPx = Math.round(
    Math.max(56, Math.min(720, logoSizePercent * 3)),
  );
  const logoTextSizePx = Math.round(
    campaignLogoTextSizePx(logoSizePercent, form.gameType) * (isBeautyWheelTemplate(form.presentation.layout.templateId) || form.presentation.layout.templateId === "rose-institut" ? 0.9 : 1),
  );
  const editingPrize = form.prizes.find((prize) => prize.id === editingPrizeConditionsId) ?? null;

  const logoAlignmentClass =
    form.presentation.logo.align === "left"
      ? "justify-start"
      : form.presentation.logo.align === "right"
        ? "justify-end"
        : "justify-center";
  const headingAlignmentClass =
    form.presentation.heading.align === "left"
      ? "text-left"
      : form.presentation.heading.align === "right"
        ? "text-right"
        : "text-center";
  const headingFontClass = textFontClass(form.presentation.heading.fontFamily);
  const currentTemplateId = form.presentation.layout.templateId ?? "classic";
  const isHalloweenTemplate = isHalloweenFixedPalette(currentTemplateId);
  const showBackgroundColor =
    currentTemplateId === "classic" ||
    currentTemplateId === "restaurant-pop" ||
    currentTemplateId === "signature-glossy" ||
    isCocoricoWheelTemplate(currentTemplateId);
  const previewModel = useMemo<CampaignEditorPreviewModel>(() => {
    const previewAccent =
      form.gameType === "scratch"
        ? resolveScratchAccent(form.accent, currentTemplateId)
        : form.accent;
    const winningSegmentId = previewWinningSegment?.id ?? "win";
    const pageBackgroundColor = currentTemplateId === "cocorico-duo-wheel"
      ? wheelBackgroundForTemplate(currentTemplateId, form.presentation.background.color, form.presentation.wheel.loseColor)
      : form.presentation.background.color;

    return {
      formId: form.id ?? "new-campaign",
      backgroundStyle: {
        backgroundColor: pageBackgroundColor,
        backgroundImage:
          christmasScratchBackgroundImage(currentTemplateId, {
            mode: form.presentation.background.mode,
            color: form.presentation.background.color,
            imageUrl: form.presentation.background.imageUrl,
          }) ??
          (beautyScratchTemplate(form.presentation.layout.templateId)
            ? `url("${beautyScratchTemplate(form.presentation.layout.templateId)!.background}")`
            : form.presentation.background.mode === "image" && form.presentation.background.imageUrl
            ? userBackgroundImageStyle(form.presentation.background.imageUrl)
            : ["restaurant-pop", "signature-glossy"].includes(form.presentation.layout.templateId ?? "classic")
              ? restaurantPopBackground(form.presentation.background.color, form.presentation.wheel.loseColor)
            : (form.presentation.layout.templateId ?? "classic") === "classic"
              ? classicWheelBackground(form.presentation.wheel.loseColor)
            : (form.presentation.layout.templateId ?? "classic") === "rose-institut"
              ? roseInstitutWheelBackground(form.presentation.background.color)
            : isBeautyWheelTemplate(currentTemplateId)
              ? beautyWheelBackground(currentTemplateId, form.presentation.background.color, form.presentation.wheel.loseColor)
            : currentTemplateId === "cocorico-duo-wheel"
              ? `linear-gradient(${pageBackgroundColor}, ${pageBackgroundColor})`
            : isCocoricoWheelTemplate(form.presentation.layout.templateId)
              ? `radial-gradient(circle at 14% 12%, ${withHexAlpha(deriveLighterHex(resolveCocoricoBackgroundColor(form.presentation.background.color), 0.32), "e6")} 0 10%, transparent 11%), radial-gradient(circle at 88% 26%, ${withHexAlpha(deriveLighterHex(resolveCocoricoBackgroundColor(form.presentation.background.color), 0.12), "b3")} 0 15%, transparent 16%), linear-gradient(160deg, ${resolveCocoricoBackgroundColor(form.presentation.background.color)} 0%, ${resolveCocoricoBackgroundColor(form.presentation.background.color)} 48%, #063d78 100%)`
            : (form.presentation.layout.templateId ?? "classic") === "cosmic-orbit"
                  ? `radial-gradient(circle at 50% 112%, ${withHexAlpha(form.presentation.wheel.loseColor, "52")} 0 24%, transparent 43%), radial-gradient(circle at 9% 12%, ${withHexAlpha(form.presentation.wheel.winColor, "2b")} 0 14%, transparent 25%), linear-gradient(155deg, #07142e 0%, #0b1d42 55%, #071126 100%)`
                : (form.presentation.layout.templateId ?? "classic") === "scratch-vault"
                  ? `radial-gradient(circle at 50% 108%, ${withHexAlpha(previewAccent.signal, "58")} 0 27%, transparent 48%), radial-gradient(circle at 15% 10%, ${withHexAlpha(form.presentation.wheel.winColor, "4d")} 0 12%, transparent 22%), linear-gradient(155deg, #071126b8 0%, #111b3b99 56%, #071126b8 100%)`
                : (form.presentation.layout.templateId ?? "classic") === "scratch-confetti"
                  ? `radial-gradient(circle at 12% 9%, ${withHexAlpha(previewAccent.signal, "52")} 0 10%, transparent 11%), radial-gradient(circle at 94% 12%, ${withHexAlpha(form.presentation.wheel.winColor, "30")} 0 12%, transparent 13%), linear-gradient(180deg, #f59e0b99 0%, #f9731680 58%, #ea580c99 100%)`
                : (form.presentation.layout.templateId ?? "classic") === "sunburst-festival"
                  ? `radial-gradient(circle at 12% 10%, ${withHexAlpha(form.presentation.wheel.loseColor, "33")} 0 12%, transparent 13%), radial-gradient(circle at 94% 18%, ${withHexAlpha(form.presentation.wheel.winColor, "38")} 0 14%, transparent 15%), linear-gradient(180deg, #fffdf5 0%, #fff8e8 56%, #fff2ce 100%)`
                  : (form.presentation.layout.templateId ?? "classic") === "scratch-coral"
                    ? `radial-gradient(circle at 50% 0%, ${withHexAlpha(previewAccent.signal, "24")} 0 18%, transparent 42%), linear-gradient(180deg, #fffaf580 0%, #ffffff66 72%, #fff3e880 100%)`
                    : (form.presentation.layout.templateId ?? "classic") === "scratch-lilac"
                      ? `radial-gradient(circle at 50% 0%, ${withHexAlpha(previewAccent.signal, "2c")} 0 20%, transparent 44%), linear-gradient(180deg, #fffaff80 0%, #f7edff80 100%)`
                      : (form.presentation.layout.templateId ?? "classic") === "scratch-sunburst"
                        ? `repeating-conic-gradient(from -18deg at 50% -2%, ${withHexAlpha(previewAccent.signal, "52")} 0deg 12deg, transparent 12deg 24deg), linear-gradient(180deg, #fff4bf99 0%, #ffdc5880 68%, #fff0c599 100%)`
                  : ""),
        backgroundPosition: "center",
        backgroundSize: "cover",
        fontFamily: textFontFamily(form.presentation.heading.fontFamily),
      },
      hasCustomBackgroundImage: form.presentation.background.mode === "image" && Boolean(form.presentation.background.imageUrl),
      selectedBackgroundImageUrl: form.presentation.background.mode === "image" ? form.presentation.background.imageUrl : undefined,
      logoMode: form.logoMode,
      logoAlignmentClass,
      logoBottomSpacingPx: clampCampaignSpacingPx(form.presentation.logo.marginBottomPx),
      logoWidthPx,
      logoTextSizePx,
      logoUrl: form.logoUrl ?? "",
      logoText: form.logoText?.trim() || merchant.companyName,
      logoTextColor: form.gameType === "scratch"
        ? (halloweenScratchTemplate(currentTemplateId)?.logo ?? resolveScratchTemplateTextColor(form.presentation.logo.textColor ?? form.presentation.heading.textColor, currentTemplateId))
        : form.presentation.logo.textColor ?? form.presentation.heading.textColor,
      headingAlignmentClass,
      headingFontClass,
      headingFontFamily: form.presentation.heading.fontFamily,
      headingTextColor: form.gameType === "scratch"
        ? resolveScratchTemplateTextColor(form.presentation.heading.textColor, currentTemplateId)
        : form.presentation.heading.textColor,
      headingFontSizePx: form.presentation.heading.fontSizePx,
      headingFontWeight: isCocoricoWheelTemplate(currentTemplateId) ? 900 : form.presentation.heading.fontWeight ?? 600,
      subtitle: limitCampaignSubtitleLines(
        form.subtitle,
        form.gameType === "wheel" && isBeautyWheelTemplate(currentTemplateId)
          ? MAX_BEAUTY_WHEEL_TITLE_LINES
          : undefined,
      ),
      scratchSubtitle: limitCampaignSubtitleLines(form.presentation.layout.scratchSubtitle ?? ""),
      wheelSubtitle: limitCampaignSubtitleLines(form.presentation.layout.wheelSubtitle ?? ""),
      blockSpacingPx: clampCampaignSpacingPx(form.presentation.layout.blockSpacingPx),
      subtitleSpacingPx: clampCampaignSpacingPx(
        form.presentation.layout.subtitleSpacingPx,
        DEFAULT_WHEEL_SUBTITLE_SPACING_PX,
      ),
      gamePageTemplateId: form.presentation.layout.templateId ?? "classic",
      gameType: form.gameType,
      accent: previewAccent,
      wheelStyle: form.presentation.wheel,
      wheelPrimaryColor: form.presentation.wheel.loseColor,
      cocoricoPrimaryColor: currentTemplateId === "cocorico-duo-wheel"
        ? form.presentation.wheel.loseColor
        : resolveCocoricoPrimaryColor(form.presentation.wheel.loseColor),
      cocoricoSecondaryColor: form.presentation.wheel.alternateLoseColor,
      buttonStyle: {
        backgroundColor:
          form.presentation.button.backgroundColor,
        textColor: form.presentation.button.textColor,
        borderColor:
          form.gameType === "wheel"
            ? form.presentation.wheel.rimColor
            : form.presentation.button.borderColor,
        textSizePx: form.presentation.button.textSizePx,
        isBold: form.presentation.button.isBold ?? true,
      },
      previewSegments,
      winningSegmentId,
      previewPrize,
      ctaLabel: form.ctaLabel,
      previewCtaClass,
    };
  }, [
    form.accent,
    form.ctaLabel,
    form.gameType,
    form.id,
    form.logoMode,
    form.logoText,
    form.logoUrl,
    form.presentation.background.color,
    form.presentation.background.imageUrl,
    form.presentation.background.mode,
    form.presentation.button.backgroundColor,
    form.presentation.button.borderColor,
    form.presentation.button.isBold,
    form.presentation.button.textColor,
    form.presentation.button.textSizePx,
    form.presentation.heading.fontSizePx,
    form.presentation.heading.fontFamily,
    form.presentation.heading.fontWeight,
    form.presentation.heading.textColor,
    form.presentation.layout.blockSpacingPx,
    form.presentation.layout.scratchSubtitle,
    form.presentation.layout.subtitleSpacingPx,
    form.presentation.layout.templateId,
    form.presentation.layout.wheelSubtitle,
    form.presentation.logo.marginBottomPx,
    form.presentation.logo.textColor,
    form.presentation.wheel,
    form.subtitle,
    currentTemplateId,
    headingAlignmentClass,
    headingFontClass,
    logoAlignmentClass,
    logoTextSizePx,
    logoWidthPx,
    merchant.companyName,
    previewCtaClass,
    previewPrize,
    previewWinningSegment,
    previewSegments,
  ]);
  const deferredPreview = useDeferredValue(previewModel);

  useEffect(() => {
    formRef.current = form;
  }, [form]);

  useEffect(() => {
    const campaignId = initialCampaign?.campaign.id;

    if (!deferInlineAssets || !campaignId) {
      return;
    }

    let cancelled = false;

    async function loadDeferredAssets() {
      try {
        const response = await fetch(`/api/campaigns/${campaignId}/assets?includeLogo=false`, {
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as
          | {
              assets: {
                logoUrl?: string;
                backgroundImageUrl?: string;
                posterLogoUrl?: string;
                posterBackgroundImageUrl?: string;
              };
            }
          | null;

        if (!response.ok || !payload?.assets || cancelled) {
          return;
        }

        const nextForm: EditorState = {
          ...formRef.current,
          logoUrl: payload.assets.logoUrl ?? formRef.current.logoUrl,
          presentation: {
            ...formRef.current.presentation,
            background: {
              ...formRef.current.presentation.background,
              imageUrl:
                payload.assets.backgroundImageUrl ?? formRef.current.presentation.background.imageUrl,
            },
            poster: {
              ...formRef.current.presentation.poster,
              logoUrl: payload.assets.posterLogoUrl ?? formRef.current.presentation.poster.logoUrl,
              backgroundImageUrl:
                payload.assets.posterBackgroundImageUrl ??
                formRef.current.presentation.poster.backgroundImageUrl,
            },
          },
        };
        setForm(nextForm);
        setLastSavedFormSnapshot(JSON.stringify(nextForm));
      } catch {
        // The editor remains usable when an uploaded asset cannot be reloaded.
      }
    }

    void loadDeferredAssets();

    return () => {
      cancelled = true;
    };
  }, [deferInlineAssets, initialCampaign?.campaign.id]);

  useEffect(() => {
    let cancelled = false;

    if (
      !isExpertMode ||
      (!backgroundLibraryDialogOpen && form.presentation.background.mode !== "image") ||
      backgroundLibrary.length > 0
    ) {
      return;
    }

    async function loadBackgroundLibrary() {
      try {
        setIsLibraryLoading(true);
        const response = await fetch("/api/background-library", { cache: "no-store" });
        const payload = (await response.json()) as {
          error: string;
          items: BackgroundLibraryAsset[];
        };

        if (!response.ok) {
          throw new Error(payload.error ?? "Chargement de la bibliothèque impossible.");
        }

        if (!cancelled) {
          setBackgroundLibrary(payload.items ?? []);
          setLibraryMessage(null);
        }
      } catch (error) {
        if (!cancelled) {
          setLibraryMessage(
            error instanceof Error
              ? error.message
              : "Chargement de la bibliothèque impossible.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLibraryLoading(false);
        }
      }
    }

    loadBackgroundLibrary();

    return () => {
      cancelled = true;
    };
  }, [
    backgroundLibrary.length,
    backgroundLibraryDialogOpen,
    form.presentation.background.mode,
    isExpertMode,
  ]);

  function setField<K extends keyof EditorState>(key: K, value: EditorState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setGameType(gameType: GameType) {
    setForm((current) => {
      if (current.gameType === gameType) {
        return current;
      }

      wheelTemplateState.current[current.presentation.layout.templateId ?? DEFAULT_GAME_PAGE_TEMPLATE_ID] = snapshotCampaignTemplateStyle(current);
      gameTypeState.current[current.gameType] = snapshotGameTypeState(current);
      const remembered = gameTypeState.current[gameType];

      if (remembered) {
        return {
          ...current,
          gameType,
          subtitle: remembered.subtitle,
          accent: { ...remembered.accent },
          presentation: {
            ...current.presentation,
            ...remembered.presentation,
            layout: { ...remembered.presentation.layout, wheelTemplateStyles: { ...wheelTemplateState.current } },
          },
        };
      }

      const scratchTemplateId = defaultScratchTemplateForIndustry(merchant.industry);
      const targetTemplateId = gameType === "scratch" ? scratchTemplateId : "cocorico-wheel";
      const targetStyle = wheelTemplateState.current[targetTemplateId];
      const beautyScratch = beautyScratchTemplate(scratchTemplateId);
      const scratchTextColor = targetStyle?.headingTextColor ?? beautyScratch?.text ?? defaultScratchTextColor(scratchTemplateId);
      const scratchFontFamily = beautyScratch?.font ?? defaultScratchTemplateFont(scratchTemplateId) ?? current.presentation.heading.fontFamily;

      const nextPrimaryColor =
        gameType === "scratch"
          ? targetStyle?.scratchSignal ?? scratchTemplateDefaultPrimaryColor(scratchTemplateId) ?? DEFAULT_SCRATCH_CORAL_COLOR
          : resolveWheelPrimaryColorAfterGameTypeSwitch(current.presentation.wheel.loseColor);

      return {
        ...current,
        gameType,
        presentation: {
          ...current.presentation,
          background: { ...current.presentation.background, color: targetStyle?.backgroundColor ?? wheelBackgroundForTemplateSelection(targetTemplateId, current.presentation.background.color, nextPrimaryColor) },
          heading: {
            ...current.presentation.heading,
            textColor:
              gameType === "scratch"
                ? scratchTextColor
                : targetStyle?.headingTextColor ?? wheelHeadingColorForTemplateSelection(targetTemplateId, "#1b2842"),
            fontFamily:
              gameType === "scratch"
                ? scratchFontFamily
                : current.presentation.heading.fontFamily,
            fontSizePx:
              gameType === "scratch" && !initialCampaign && !savedCampaignId && !headingSizeManuallyEdited.current && !travelScratchTheme(scratchTemplateId) && current.presentation.heading.fontSizePx === 40
                ? DEFAULT_SCRATCH_HEADING_FONT_SIZE_PX
                : gameType === "wheel" && !initialCampaign && !savedCampaignId && !headingSizeManuallyEdited.current && current.presentation.heading.fontSizePx === DEFAULT_SCRATCH_HEADING_FONT_SIZE_PX
                  ? 40
                  : current.presentation.heading.fontSizePx,
          },
          logo: {
            ...current.presentation.logo,
            textColor:
              gameType === "scratch"
                ? targetStyle?.logoTextColor ?? travelScratchTheme(scratchTemplateId)?.logo ?? scratchTextColor
                : targetStyle?.logoTextColor ?? wheelLogoColorForTemplateSelection(targetTemplateId, "#1b2842"),
          },
          layout: {
            ...current.presentation.layout,
            wheelTemplateStyles: { ...wheelTemplateState.current },
            templateId:
              gameType === "scratch"
                ? scratchTemplateId
                : "cocorico-wheel",
          },
          wheel:
            targetStyle?.wheel ?? (gameType === "wheel"
              ? {
                  ...current.presentation.wheel,
                  loseColor: nextPrimaryColor,
                  alternateLoseColor: deriveLighterHex(nextPrimaryColor),
                  rimColor: deriveLighterHex(nextPrimaryColor),
                }
              : current.presentation.wheel),
          button:
            gameType === "wheel"
              ? {
                  ...current.presentation.button,
                  backgroundColor: targetStyle?.buttonBackgroundColor ?? nextPrimaryColor,
                }
              : current.presentation.button,
        },
        subtitle: campaignSubtitleForGameTypeChange(current.subtitle, gameType),
        accent:
          gameType === "scratch"
            ? {
                ...normalizeScratchAccent(current.accent, scratchTemplateId),
                signal: nextPrimaryColor,
                ink: scratchTextColor,
              }
            : current.accent,
      };
    });
  }

  function updatePrimaryWheelColor(nextColor: string) {
    setForm((current) => {
      const buttonFollowsPrimary =
        current.presentation.button.backgroundColor.toLowerCase() ===
        current.presentation.wheel.loseColor.toLowerCase();

      return {
        ...current,
        presentation: {
          ...current.presentation,
          button: buttonFollowsPrimary
            ? { ...current.presentation.button, backgroundColor: nextColor }
            : current.presentation.button,
          background: {
            ...current.presentation.background,
            color: wheelBackgroundAfterPrimaryColorChange(current.presentation.layout.templateId, current.presentation.background.color, current.presentation.wheel.loseColor, nextColor),
          },
          wheel: {
            ...current.presentation.wheel,
            loseColor: nextColor,
            alternateLoseColor:
              current.presentation.layout.templateId === "rose-institut"
                ? DEFAULT_ROSE_INSTITUT_SECONDARY_COLOR
                : current.presentation.layout.templateId === "classic" || current.presentation.layout.templateId === "cocorico-duo-wheel" || isBeautyWheelTemplate(current.presentation.layout.templateId)
                  ? current.presentation.wheel.alternateLoseColor
                  : deriveLighterHex(nextColor),
            rimColor: isBeautyWheelTemplate(current.presentation.layout.templateId) ? nextColor : deriveLighterHex(nextColor),
          },
        },
      };
    });
  }

  function selectBackgroundImage(imageUrl: string) {
    setForm((current) => ({
      ...current,
      presentation: {
        ...current.presentation,
        background: {
          ...current.presentation.background,
          mode: "image",
          imageUrl,
        },
      },
    }));
  }

  const updatePrize = useCallback((
    prizeId: string | undefined,
    patch: Partial<EditorState["prizes"][number]>,
  ) => {
    setForm((current) => ({
      ...current,
      prizes: current.prizes.map((prize) =>
        prize.id === prizeId ? { ...prize, ...patch } : prize,
      ),
    }));
  }, []);

  function addPrize() {
    setForm((current) => ({
      ...current,
      prizes: [
        ...current.prizes,
        {
          id: createPrizeId(),
          label: "Nouveau lot",
          totalQuantity: null,
          probability: 10,
          estimatedUnitCost: merchant.defaultPrizeCost ?? 5,
          purchaseRequired: false,
          usageConditions: "",
        },
      ],
    }));
  }

  const removePrize = useCallback((prizeId: string | undefined) => {
    setForm((current) => ({
      ...current,
      prizes: current.prizes.filter((prize) => prize.id !== prizeId),
    }));
  }, []);

  function addAction() {
    setForm((current) => ({
      ...current,
      actions: [
        ...current.actions,
        {
          id: createActionId(),
          kind: "instagram",
          label: actionKindCta("instagram"),
          url: defaultActionUrl(merchant, "instagram"),
        },
      ],
    }));
  }

  const updateAction = useCallback((actionId: string, patch: Partial<CampaignAction>) => {
    setForm((current) => ({
      ...current,
      actions: current.actions.map((action) => {
        if (action.id !== actionId) {
          return action;
        }

        const nextAction = { ...action, ...patch };

        if (patch.kind) {
          nextAction.label = syncActionLabel(patch.kind, patch.label ?? action.label);
          nextAction.url = patch.url ?? defaultActionUrl(merchant, patch.kind);
        }

        return nextAction;
      }),
    }));
  }, [merchant]);

  const removeAction = useCallback((actionId: string) => {
    setForm((current) => ({
      ...current,
      actions: current.actions.filter((action) => action.id !== actionId),
    }));
  }, []);

  const moveAction = useCallback((actionId: string, direction: "up" | "down") => {
    setForm((current) => {
      const index = current.actions.findIndex((action) => action.id === actionId);
      if (index < 0) {
        return current;
      }

      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= current.actions.length) {
        return current;
      }

      const nextActions = [...current.actions];
      const [action] = nextActions.splice(index, 1);
      nextActions.splice(targetIndex, 0, action);

      return {
        ...current,
        actions: nextActions,
      };
    });
  }, []);

  async function saveCampaign(options?: {
    suppressSuccessDialog?: boolean;
    suppressErrorDialog?: boolean;
    onError?: (message: string) => void;
  }): Promise<string | null> {
    if (saveRequestInFlightRef.current) return null;
    if (form.isActive && !form.actions.length && !await confirmNoMarketingAction()) return null;
    saveRequestInFlightRef.current = true;
    setIsSaving(true);
    setMessage(null);
    setMessageTone("info");
    setSaveDialogOpen(false);
    if (form.id !== "__legacy_save__") {
      try {
        return await handleSaveCampaign(options);
      } finally {
        saveRequestInFlightRef.current = false;
      }
    }

    try {
      if (form.isActive && !form.prizes.length) {
        throw new Error("Ajoutez au moins un lot dans la section Dotation.");
      }

      if (form.isActive && form.prizes.some((prize) => prize.totalQuantity !== null && prize.totalQuantity <= 0)) {
        throw new Error("La quantité d’un lot doit être supérieure à 0 (ou illimitée).");
      }

      const totalProbability = form.prizes.reduce((total, prize) => total + (Number(prize.probability) || 0), 0);
      if (form.isActive && form.rewardRules.isWinningEveryTime && totalProbability < 99.9999) {
        throw new Error("Un jeu 100 % gagnant doit totaliser exactement 100 % de probabilités.");
      }

      if (
        form.isActive &&
        form.rewardRules.isWinningEveryTime &&
        !form.prizes.some((prize) => prize.totalQuantity === null)
      ) {
        throw new Error(
          "Pour un jeu 100% gagnant, au moins un lot doit avoir un stock illimité pour l'attribution.",
        );
      }

      const { response, payload } = await postCampaignSetup<{
        error?: string;
        campaign?: CampaignPerformance | { id?: string } | null;
      }>(buildClassicSetupPayload(form));
      if (!response.ok) {
        throw new Error(payload?.error || "Le jeu n'a pas pu être enregistré.");
      }

      setMessageTone("info");
      setMessage("Jeu enregistré.");
      const savedId =
        payload?.campaign && "campaign" in payload.campaign
          ? payload.campaign.campaign.id
          : payload?.campaign && "id" in payload.campaign
            ? payload.campaign.id
            : undefined;
      window.dispatchEvent(new Event("campaigns-updated"));
      router.replace(`/campaigns?updated=${encodeURIComponent(savedId ?? "saved")}`);
      return savedId ?? null;
    } catch (error) {
      captureClientProductEvent("campaign_save_failed", { creationMode: "classic", errorType: "request_failed" });
      const readableError = readableCampaignSaveError(
        error instanceof Error ? error.message : "Le jeu n'a pas pu être enregistré.",
      );
      options?.onError?.(readableError);
      setMessageTone("error");
      setMessage(null);
      if (!options?.suppressErrorDialog) {
        setSaveDialogTone("error");
        setSaveDialogTitle("Enregistrement impossible");
        setSaveDialogDescription(readableError);
        setSaveDialogOpen(true);
      }
      return null;
    } finally {
      setIsSaving(false);
    }
  }

  function addSuggestedPrize(suggestion: PrizeSuggestion) {
    if (suggestion.probability > remainingPrizeProbability) {
      setMessage(
        "Ajustez les probabilités existantes avant d'ajouter ce lot : le total ne peut pas dépasser 100 %.",
      );
      setMessageTone("error");
      return;
    }

    setForm((current) => ({
      ...current,
      prizes: [
        ...current.prizes,
        {
          id: createPrizeId(),
          ...prizeFieldsFromSuggestion(suggestion),
        },
      ],
    }));
  }

  async function handleSaveCampaign(options?: {
    suppressSuccessDialog?: boolean;
    suppressErrorDialog?: boolean;
    onError?: (message: string) => void;
  }): Promise<string | null> {
    setIsSaving(true);
    setMessage(null);
    setMessageTone("info");
    setSaveDialogOpen(false);

    try {
      if (form.isActive && !form.prizes.length) {
        throw new Error("Ajoutez au moins un lot dans la section Dotation.");
      }

      if (form.isActive && form.prizes.some((prize) => prize.totalQuantity !== null && prize.totalQuantity <= 0)) {
        throw new Error("La quantité d’un lot doit être supérieure à 0 (ou illimitée).");
      }

      const totalProbability = form.prizes.reduce((total, prize) => total + (Number(prize.probability) || 0), 0);
      if (form.isActive && form.rewardRules.isWinningEveryTime && totalProbability < 99.9999) {
        throw new Error("Un jeu 100 % gagnant doit totaliser exactement 100 % de probabilités.");
      }

      if (
        form.isActive &&
        form.rewardRules.isWinningEveryTime &&
        !form.prizes.some((prize) => prize.totalQuantity === null)
      ) {
        throw new Error(
          "Pour un jeu 100% gagnant, au moins un lot doit avoir un stock illimité.",
        );
      }

      const { response, payload } = await postCampaignSetup<{
        error?: string;
        campaign?: CampaignPerformance | { id?: string } | null;
      }>(buildClassicSetupPayload(form));

      if (!response.ok) {
        throw new Error(payload?.error || "Le jeu n'a pas pu être enregistré.");
      }

      const nextCampaignId =
        payload?.campaign && "campaign" in payload.campaign
          ? payload.campaign.campaign.id
          : payload?.campaign && "id" in payload.campaign
            ? payload.campaign.id
            : form.id ?? null;

      if (nextCampaignId) {
        setSavedCampaignId(nextCampaignId);
        const savedForm = { ...form, id: nextCampaignId };
        setForm(() => savedForm);
        setLastSavedFormSnapshot(JSON.stringify(savedForm));
      }

      if (!options?.suppressSuccessDialog) {
        setSaveDialogTone("info");
        setSaveDialogTitle("Jeu enregistré");
        setSaveDialogDescription("Vos modifications ont bien été prises en compte.");
        setSaveDialogOpen(true);
      }
      window.dispatchEvent(new Event("campaigns-updated"));
      router.refresh();
      return nextCampaignId ?? null;
    } catch (error) {
      const readableError = readableCampaignSaveError(
        error instanceof Error ? error.message : "Le jeu n'a pas pu être enregistré.",
      );
      options?.onError?.(readableError);
      setMessageTone("error");
      setMessage(null);
      if (!options?.suppressErrorDialog) {
        setSaveDialogTone("error");
        setSaveDialogTitle("Enregistrement impossible");
        setSaveDialogDescription(readableError);
        setSaveDialogOpen(true);
      }
      return null;
    } finally {
      saveRequestInFlightRef.current = false;
      setIsSaving(false);
    }
  }

  function openPreviewForCampaign(campaignId: string, reservedWindow?: Window | null) {
    openCampaignPreview(
      campaignId,
      () => {
        captureClientProductEvent("campaign_preview_opened", {
          campaignType: form.gameType,
          templateKey: form.presentation.layout.templateId ?? "classic",
        });
        setPreviewOpen(true);
      },
      undefined, reservedWindow,
    );
  }

  function requestPreview() {
    if (!form.id || isSaving || isSavingBeforePreview) return;
    if (isDirty) {
      setPreviewSaveError(null);
      setPreviewSaveDialogOpen(true);
      return;
    }
    openPreviewForCampaign(form.id);
  }

  async function saveAndPreview() {
    if (!form.id || isSavingBeforePreview) return;
    const tab = form.isActive && !form.actions.length ? null : reserveCampaignPreviewWindow();
    setPreviewSaveError(null);
    setIsSavingBeforePreview(true);
    const campaignId = await saveCampaign({
      suppressSuccessDialog: true,
      suppressErrorDialog: true,
      onError: setPreviewSaveError,
    });
    setIsSavingBeforePreview(false);
    if (!campaignId) { tab?.close(); return; }
    setPreviewSaveDialogOpen(false);
    openPreviewForCampaign(campaignId, tab);
  }

  function previewWithoutSaving() {
    if (!form.id || isSavingBeforePreview) return;
    setPreviewSaveDialogOpen(false);
    setPreviewSaveError(null);
    openPreviewForCampaign(form.id);
  }

  return (
    <div className="okado-campaign-editor space-y-6">
      {noMarketingActionDialog}
      <section className="grid gap-6 px-1 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="min-w-0">
            <p className="okado-label">
              Param&eacute;trage de l&apos;animation
            </p>
            <h1 className="okado-page-title mt-3">
              {initialCampaign ? "Modifier le jeu" : "Créer un jeu"}
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-ash">
              Structurez la mécanique de votre jeu concours tout en personnalisant le rendu
              graphique.
            </p>
          </div>

          <div
            className="okado-action-row flex flex-wrap items-center justify-start gap-3 xl:justify-end"
          >
            <Link
              href="/campaigns"
              prefetch={false}
              className="okado-secondary-action px-4"
            >
              Retour aux jeux
            </Link>
            <button
              type="button"
              onClick={() => void saveCampaign()}
              disabled={isSaving}
              className="okado-filled-action px-5 disabled:opacity-60"
            >
              {isSaving ? "Enregistrement..." : "Enregistrer"}
            </button>
               </div>
             </section>

      {false ? (
      <section className="okado-card p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Interface</p>
            <h2 className="mt-2 text-xl font-semibold text-[#111827]">Mode d&apos;&eacute;dition</h2>
            <p className="mt-2 text-sm leading-6 text-[#5c6577]">
              Le mode par défaut masque les réglages avancés pour se concentrer sur
              l&apos;essentiel. Le mode expert dévoile des options supplémentaires de
              personnalisation.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsExpertMode(false)}
              className={`rounded-[18px] px-4 py-3 text-sm font-semibold ${
                !isExpertMode
                   ? "border border-[#2f6df6] bg-[#eff4ff] text-[#214ccf]"
                  : "border border-[#d7e0ed] bg-[#f7f9fc] text-[#182033]"
              }`}
            >
              Par défaut
            </button>
            <button
              type="button"
              onClick={() => setIsExpertMode(true)}
              className={`rounded-[18px] px-4 py-3 text-sm font-semibold ${
                isExpertMode
                   ? "border border-[#2f6df6] bg-[#eff4ff] text-[#214ccf]"
                  : "border border-[#d7e0ed] bg-[#f7f9fc] text-[#182033]"
              }`}
            >
              Expert
            </button>
          </div>
        </div>
      </section>

      ) : null}

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 min-[1600px]:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-6">
          <section className="okado-card p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="okado-label">
                  Identité du jeu
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
                  Nommez votre animation
                </h2>
              </div>
              <label className="inline-flex items-center gap-3 rounded-[8px] border border-border bg-linen-canvas px-3 py-2 text-sm font-semibold text-[#182033]">
                <span>Jeu actif</span>
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) => setField("isActive", checked)}
                  aria-label="Activer le jeu"
                />
              </label>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-1">
              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Nom du jeu</span>
                <input
                  value={form.title}
                  onChange={(event) => setField("title", event.target.value)}
                  className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                />
              </label>
            </div>
          </section>

          <section className="okado-card p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">
                  Actions marketing
                </p>
                <h3 className="mt-2 text-xl font-semibold text-[#111827]">
                  Ordre des actions pour chaque participation
                </h3>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-[#5c6577]">
                  Définissez l’action marketing proposée avant le jeu à chaque visite. Le joueur doit revenir ici après l’action pour participer.
                </p>
              </div>
              <button
                type="button"
                onClick={addAction}
                className="rounded-[20px] border border-[#111827] bg-[#111827] px-4 py-3 text-sm font-semibold text-white"
              >
                Ajouter une action
              </button>
            </div>

            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-[18px] border border-[#d7e0ed] bg-[#f9fbfd] px-4 py-3 text-sm text-[#182033]">
              <input
                type="checkbox"
                checked={form.emailCaptureEnabled}
                onChange={(event) =>
                  setField("emailCaptureEnabled", event.target.checked)
                }
                className="mt-1 h-4 w-4 accent-[#111827]"
              />
              <span>
                <span className="block font-semibold">Collecter l’e-mail avant le jeu</span>
                <span className="mt-1 block text-xs leading-5 text-[#8993a6]">
                  Le joueur saisira son prénom et son e-mail avant de jouer. Sinon, l’e-mail est demandé uniquement après un gain.
                </span>
              </span>
            </label>

            <div className="mt-4 space-y-4">
              {form.actions.map((action, index) => (
                <CampaignActionCard
                  key={action.id}
                  action={action}
                  index={index}
                  totalActions={form.actions.length}
                  onUpdate={updateAction}
                  onRemove={removeAction}
                  onMove={moveAction}
                />
              ))}
            </div>
            <GoogleClickSetting merchantId={merchant.id} required={form.googleClickRequired}
              hasGoogle={form.actions.some(action => action.kind === "google")}
              onChange={(googleClickRequired, googleClickAcceptanceId) => setForm(current => ({ ...current, googleClickRequired, googleClickAcceptanceId }))} />
          </section>

          <section className="okado-card p-6">
            <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Mécanique de jeu</p>
            <div className="mt-2 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <h2 className="text-2xl font-semibold text-[#111827]">
                Choisissez l&apos;expérience client
              </h2>

              <label className="flex w-fit items-center gap-3 rounded-[8px] border border-border bg-linen-canvas px-3 py-2 text-sm font-semibold text-[#182033]">
                <span>Mode expert</span>
                <Switch
                  checked={isExpertMode}
                  onCheckedChange={setIsExpertMode}
                  aria-label="Activer le mode expert"
                />
              </label>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {gameModes.map((mode) => {
                const active = form.gameType === mode.value;

                return (
                  <GameTypeChoice
                    key={mode.value}
                    type={mode.value}
                    eyebrow={mode.eyebrow}
                    title={mode.title}
                    description={mode.description}
                    selected={active}
                    onSelect={() => setGameType(mode.value)}
                  />
                );
              })}
            </div>

            <div className="mt-6">
              {form.gameType === "wheel" && isBeautyIndustry(merchant.industry) ? (
                <BeautyWheelTemplateGallery
                  selectedTemplateId={form.presentation.layout.templateId}
                  onSelect={selectBeautyWheelTemplate}
                />
              ) : null}
              {form.gameType === "scratch" && isBeautyIndustry(merchant.industry) ? (
                <BeautyScratchTemplateGallery
                  selectedTemplateId={form.presentation.layout.templateId}
                  onSelect={selectBeautyScratchTemplate}
                />
              ) : null}
              {form.gameType === "scratch" && merchant.industry === "Agences de voyage" ? (
                <TravelScratchTemplateGallery
                  selectedTemplateId={form.presentation.layout.templateId}
                  onSelect={selectBeautyScratchTemplate}
                />
              ) : null}
              {form.gameType === "wheel" && merchant.industry === "Agences de voyage" ? <section aria-labelledby="travel-templates-heading" className="mb-5">
                <h3 id="travel-templates-heading" className="text-base font-semibold text-carbon">Modèles Voyage</h3>
                <div className="mt-3 grid gap-3 md:grid-cols-2" data-testid="travel-template-options">
                  {TRAVEL_WHEEL_THEMES.map(theme => <button key={theme.id} type="button" aria-pressed={form.presentation.layout.templateId === theme.id} onClick={() => selectBeautyWheelTemplate(theme.id)} className={`rounded-[22px] border p-4 text-left transition ${form.presentation.layout.templateId === theme.id ? "border-[#2f6df6] bg-[#eff4ff]" : "border-[#d7e0ed] bg-white hover:border-[#b8c5da]"}`}>
                    <WheelTemplateThumbnail templateId={theme.id} />
                    <span className="text-sm font-semibold text-[#111827]">{theme.name}</span><span className="mt-1 block text-xs text-[#526078]">{theme.description}</span>
                  </button>)}
                </div>
              </section> : null}
              <h3 className="text-base font-semibold text-carbon">Autres modèles</h3>
              <div className="mt-3 grid gap-3 md:grid-cols-2" data-testid="classic-template-options">
                {form.gameType === "scratch" && merchant.industry !== "Agences de voyage" ? <TravelScratchTemplateCard theme={travelScratchTheme("travel-scratch-sunset-drive")!} selectedTemplateId={form.presentation.layout.templateId} onSelect={selectBeautyScratchTemplate} /> : null}
                {form.gameType === "wheel" && merchant.industry !== "Agences de voyage" ? <button type="button" aria-pressed={form.presentation.layout.templateId === "travel-sunset-drive"} onClick={() => selectBeautyWheelTemplate("travel-sunset-drive")} className={`rounded-[22px] border p-4 text-left transition ${form.presentation.layout.templateId === "travel-sunset-drive" ? "border-[#2f6df6] bg-[#eff4ff]" : "border-[#d7e0ed] bg-white hover:border-[#b8c5da]"}`}><WheelTemplateThumbnail templateId="travel-sunset-drive" /><span className="text-sm font-semibold text-[#111827]">Sunset Drive</span><span className="mt-1 block text-xs text-[#526078]">Promenade au soleil couchant et roue corail</span></button> : null}
                {(form.gameType === "wheel"
                  ? wheelPageTemplateOptions.filter((template) => !isBeautyIndustry(merchant.industry) || (template.value !== "rose-institut" && template.value !== "christmas-rose"))
                  : scratchPageTemplateOptions.filter((template) => !isHiddenScratchTemplate(template.value) && (!isBeautyIndustry(merchant.industry) || template.value !== "scratch-christmas-rose"))
                ).map((template) => {
                  const active =
                    (form.presentation.layout.templateId ?? "classic") === template.value;

                  return (
                    <button
                      key={template.value}
                      aria-pressed={active}
                      type="button"
                      onClick={() => {
                        captureClientProductEvent("campaign_template_selected", {
                          campaignType: form.gameType,
                          templateKey: template.value,
                          wizardMode: "classic",
                        });
                        setForm((current) => {
                          if (current.presentation.layout.templateId === template.value) {
                            return current;
                          }

                          const currentTemplateId = current.presentation.layout.templateId ?? "classic";
                          wheelTemplateState.current[currentTemplateId] = {
                            wheel: current.presentation.wheel,
                            backgroundColor: current.presentation.background.color,
                            scratchSignal: current.accent.signal,
                            scratchTextColor: current.accent.ink,
                            headingTextColor: current.presentation.heading.textColor,
                            logoTextColor: current.presentation.logo.textColor ?? current.presentation.heading.textColor,
                            headingFontFamily: current.presentation.heading.fontFamily,
                            headingAlign: current.presentation.heading.align,
                            logoAlign: current.presentation.logo.align,
                            logoBottomSpacingPx: current.presentation.logo.marginBottomPx,
                            buttonBackgroundColor: current.presentation.button.backgroundColor,
                            blockSpacingPx: current.presentation.layout.blockSpacingPx,
                            subtitleSpacingPx: current.presentation.layout.subtitleSpacingPx,
                          };
                          const remembered = wheelTemplateState.current[template.value];
                          const wheel = remembered?.wheel ?? wheelPaletteForTemplate(template.value, createDefaultWheelSettings());
                          const backgroundColor = remembered?.backgroundColor ?? wheelBackgroundForTemplateSelection(template.value, current.presentation.background.color, wheel.loseColor);
                          const headingTextColor = remembered?.headingTextColor ?? (current.gameType === "scratch" ? defaultScratchTextColor(template.value) : template.value === "rose-institut" ? DEFAULT_ROSE_INSTITUT_TEXT_COLOR : wheelHeadingColorForTemplateSelection(template.value, isBeautyWheelTemplate(currentTemplateId) ? "#1b2842" : current.presentation.heading.textColor));
                          const logoTextColor = remembered?.logoTextColor ?? (current.gameType === "scratch" ? defaultScratchLogoColor(template.value) : template.value === "rose-institut" ? DEFAULT_ROSE_INSTITUT_TEXT_COLOR : wheelLogoColorForTemplateSelection(template.value, wheelHeadingColorForTemplateSelection(template.value, isBeautyWheelTemplate(currentTemplateId) ? "#1b2842" : current.presentation.logo.textColor ?? current.presentation.heading.textColor)));
                          const firstSelectionHeadingFont = wheelHeadingFontForTemplateSelection(template.value, current.presentation.heading.fontFamily);
                          const buttonBackgroundColor = remembered?.buttonBackgroundColor ?? christmasWheelTheme(template.value)?.button ?? (template.value === "rose-institut" ? DEFAULT_ROSE_INSTITUT_TEXT_COLOR : wheel.loseColor);
                          const scratchSignal =
                            remembered?.scratchSignal ??
                            scratchTemplateDefaultPrimaryColor(template.value) ?? current.accent.signal;

                          return {
                            ...current,
                            presentation: {
                              ...current.presentation,
                              background: {
                                ...current.presentation.background,
                                color: backgroundColor,
                              },
                              layout: {
                                ...current.presentation.layout,
                                templateId: template.value,
                                wheelTemplateStyles: { ...current.presentation.layout.wheelTemplateStyles, [currentTemplateId]: wheelTemplateState.current[currentTemplateId] },
                                blockSpacingPx: wheelTemplateState.current[template.value]?.blockSpacingPx ?? defaultWheelBlockSpacingForTemplate(template.value),
                                subtitleSpacingPx: remembered?.subtitleSpacingPx ?? defaultWheelSubtitleSpacingForTemplate(template.value),
                              },
                              heading:
                                {
                                  ...current.presentation.heading,
                                  textColor: headingTextColor,
                                  align: remembered?.headingAlign ?? (isBeautyWheelTemplate(currentTemplateId) ? "center" : current.presentation.heading.align),
                                  fontSizePx:
                                    template.value === "rose-institut" &&
                                    [34, 40, 42].includes(current.presentation.heading.fontSizePx)
                                      ? DEFAULT_WHEEL_HEADING_FONT_SIZE_PX
                                      : current.presentation.heading.fontSizePx,
                                  fontFamily:
                                    remembered?.headingFontFamily ??
                                    (current.gameType === "scratch"
                                      ? defaultScratchTemplateFont(template.value) ?? current.presentation.heading.fontFamily
                                      : template.value === "rose-institut"
                                      ? DEFAULT_ROSE_INSTITUT_HEADING_FONT_FAMILY
                                      : template.value === "classic"
                                      ? firstSelectionHeadingFont
                                      : isCocoricoWheelTemplate(template.value) || isClassicPopWheelTemplate(template.value)
                                      ? (template.value === "restaurant-pop" || template.value === "signature-glossy") ? "lato" : "fredoka"
                                      : firstSelectionHeadingFont),
                                },
                              logo: {
                                ...current.presentation.logo,
                                textColor: current.gameType === "scratch" ? (halloweenScratchTemplate(template.value)?.logo ?? resolveScratchTemplateTextColor(logoTextColor, template.value)) : logoTextColor,
                                marginBottomPx: wheelLogoGapForTemplateSelection(template.value, currentTemplateId, current.presentation.logo.marginBottomPx, remembered?.logoBottomSpacingPx),
                                align: remembered?.logoAlign ?? (isBeautyWheelTemplate(currentTemplateId) ? "center" : current.presentation.logo.align),
                              },
                              button:
                                current.gameType === "wheel"
                                  ? {
                                      ...current.presentation.button,
                                      backgroundColor: buttonBackgroundColor,
                                    }
                                  : current.presentation.button,
                              wheel,
                            },
                            accent:
                              current.gameType === "scratch"
                                ? {
                                    ...normalizeScratchAccent(current.accent, template.value),
                                    signal: scratchSignal,
                                    ink: remembered?.scratchTextColor ?? defaultScratchTextColor(template.value),
                                  }
                                : current.accent,
                          };
                        });
                      }}
                    className={`rounded-[22px] border p-4 text-left transition ${
                        active
                          ? "border-[#2f6df6] bg-[#eff4ff] shadow-[0_14px_26px_rgba(47,109,246,0.12)]"
                          : "border-[#d7e0ed] bg-white hover:border-[#b8c5da]"
                    }`}
                  >
                    {form.gameType === "wheel" ? <WheelTemplateThumbnail templateId={template.value} /> : null}
                    {form.gameType === "scratch" ? <ScratchTemplateThumbnail templateId={template.value} /> : null}
                    <span className="text-sm font-semibold text-[#111827]">
                        {template.title}
                      </span>
                      <span className="mt-1 block text-sm leading-6 text-[#5c6577]">
                        {template.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            {isHalloweenTemplate ? <p className="mt-5 text-sm leading-6 text-[#616b7c]">Décor Halloween et palette fixes. Le logo, les textes, leurs tailles et espacements restent personnalisables.</p> : null}
            {form.gameType === "scratch" && currentTemplateId !== CLASSIC_NUDE_SCRATCH_TEMPLATE_ID ? (
              <label className="mt-6 block max-w-md text-sm">
                <span className="mb-1 block font-semibold text-[#111827]">
                  Couleur principale du ticket
                </span>
                <span className="mb-3 block text-xs leading-5 text-[#69758a]">
                  {currentTemplateId === "travel-scratch-sunset-drive" ? "Palette fixe du template." : "Elle définit la teinte de la zone à gratter et reste personnalisable."}
                </span>
                <input
                  type="color" disabled={currentTemplateId === "travel-scratch-sunset-drive"}
                  value={form.accent.signal}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      accent: { ...current.accent, signal: event.target.value },
                    }))
                  }
                  className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                />
              </label>
            ) : null}
          </section>

          <section className="okado-card p-6">
            <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Logo</p>
            <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
              Personnalisation du logo
            </h2>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="text-sm md:col-span-2">
                <span className="mb-3 block text-[#616b7c]">Type de logo</span>
                <div className="grid gap-3 md:grid-cols-3">
                  {[
                    { value: "text", label: "Texte" },
                    { value: "image", label: "Image" },
                    { value: "none", label: "Aucun" },
                  ].map((mode) => {
                    const active = form.logoMode === mode.value;

                    return (
                      <button
                        key={mode.value}
                        type="button"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            logoMode: mode.value as EditorState["logoMode"],
                            logoText:
                              mode.value === "text"
                                ? current.logoText?.trim() || merchant.companyName
                                : current.logoText,
                          }))
                        }
                        className={`rounded-[20px] border px-4 py-3 text-sm font-semibold ${
                          active
                             ? "border-[#2f6df6] bg-[#eff4ff] text-[#214ccf]"
                            : "border-[#d7e0ed] bg-[#f7f9fc] text-[#182033]"
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {form.logoMode === "text" ? (
                <label className="text-sm md:col-span-2">
                  <span className="mb-2 block text-[#616b7c]">Texte affiché à la place du logo</span>
                  <input
                    value={form.logoText ?? merchant.companyName}
                    onChange={(event) => setField("logoText", event.target.value)}
                    className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                  />
                </label>
              ) : null}

              {form.logoMode === "image" ? (
              <div className="md:col-span-2">
              <label className="group relative flex min-h-[132px] cursor-pointer flex-col justify-between rounded-[24px] border border-dashed border-[#cfd9ea] bg-[#f7f9fc] p-4 text-sm transition hover:border-[#2f6df6] hover:bg-[#eef4ff]">
                <div>
                  <span className="mb-2 block text-[#616b7c]">Importer un logo</span>
                  <p className="max-w-md text-sm leading-6 text-[#516073]">
                    Déposez un fichier PNG, JPEG ou WebP pour remplacer le logo affiché sur la
                    page de jeu.
                  </p>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-[auto_1fr] md:items-center">
                  <div
                    className="flex min-h-[132px] items-center justify-center overflow-hidden rounded-[20px] border border-white/20 p-4"
                    style={{
                      backgroundColor: form.presentation.background.color,
                      backgroundImage:
                        form.presentation.background.mode === "image" &&
                        form.presentation.background.imageUrl
                          ? userBackgroundImageStyle(form.presentation.background.imageUrl)
                          : undefined,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  >
                    {form.logoUrl ? (
                      <Image
                        src={form.logoUrl}
                        alt="Aperçu du logo"
                        width={240}
                        height={140}
                        className="max-h-[110px] max-w-[180px] object-contain"
                      />
                    ) : (
                      <span className="text-sm font-medium text-white/72">Aucun logo affiché</span>
                    )}
                  </div>
                  <div className="space-y-3">
                    <span className="inline-flex rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#214ccf] shadow-sm">
                      {form.logoUrl ? "Logo chargé" : "Déposer un logo"}
                    </span>
                    <span aria-live="polite" className="flex items-center justify-center gap-2 rounded-[16px] bg-[#2f6df6] px-4 py-2 text-center text-xs font-semibold text-white shadow-[0_10px_18px_rgba(47,109,246,0.2)]">
                      {imageUploads["campaign-logo"] ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Import et optimisation…</> : "Choisir un fichier"}
                    </span>
                    <p className="text-xs leading-5 text-[#64748b]">
                      L&apos;aperçu reprend le fond actuellement sélectionné pour la page de jeu.
                      Formats PNG, JPEG ou WebP, 4 Mo maximum. L’image est optimisée avant stockage.
                    </p>
                  </div>
                </div>
                <input
                  type="file"
                  accept={MERCHANT_IMAGE_ACCEPT}
                  onChange={(event) =>
                    uploadUserImage(
                      event,
                      (value) => {
                        setImageUploadErrors((current) => ({ ...current, "campaign-logo": undefined }));
                        setForm((current) => ({ ...current, logoUrl: value, logoMode: "image" }));
                      },
                      (error) => {
                        setImageUploadErrors((current) => ({ ...current, "campaign-logo": error }));
                      },
                      "campaign-logo",
                      (isUploading) => setImageUploads((current) => ({ ...current, "campaign-logo": isUploading })),
                    )
                  }
                  disabled={imageUploads["campaign-logo"]}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
              {imageUploadErrors["campaign-logo"] ? (
                <p role="alert" className="mt-2 text-sm font-medium text-[#b42318]">
                  {imageUploadErrors["campaign-logo"]}
                </p>
              ) : null}
              </div>
              ) : null}

              {form.logoMode !== "none" ? (
              <label className="text-sm">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-[#616b7c]">Taille du logo</span>
                  <output className="font-semibold text-[#182033]">
                    {clampCampaignLogoSizePercent(form.presentation.logo.sizePercent)}%
                  </output>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  step={1}
                  value={clampCampaignLogoSizePercent(form.presentation.logo.sizePercent)}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        logo: {
                          ...current.presentation.logo,
                          sizePercent: Number(event.target.value),
                        },
                      },
                    }))
                  }
                  className="w-full cursor-pointer accent-[#2f6df6]"
                  aria-label="Taille du logo"
                />
              </label>
              ) : null}

            </div>
          </section>

          {isExpertMode ? (
            <section className="okado-card p-6">
              <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Mise en page</p>
              <h2 className="mt-2 text-2xl font-semibold text-[#111827]">Espacements</h2>
              <div className="mt-6">
                <CampaignSpacingControls
                  gameType={form.gameType}
                  logoMode={form.logoMode}
                  hasScratchSubtitle={Boolean(scratchVisualTheme(form.presentation.layout.templateId))}
                  logoSpacingPx={form.presentation.logo.marginBottomPx}
                  blockSpacingPx={form.presentation.layout.blockSpacingPx}
                  subtitleSpacingPx={form.presentation.layout.subtitleSpacingPx ?? DEFAULT_WHEEL_SUBTITLE_SPACING_PX}
                  onLogoSpacingChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        logo: {
                          ...current.presentation.logo,
                          marginBottomPx: clampCampaignSpacingPx(value),
                        },
                      },
                    }))
                  }
                   onBlockSpacingChange={(value) =>
                     setForm((current) => ({
                       ...current,
                       presentation: {
                         ...current.presentation,
                         layout: {
                           ...current.presentation.layout,
                           blockSpacingPx: clampCampaignSpacingPx(value),
                         },
                       },
                     }))
                   }
                   onSubtitleSpacingChange={(value) =>
                     setForm((current) => ({
                       ...current,
                       presentation: {
                         ...current.presentation,
                         layout: {
                           ...current.presentation.layout,
                           subtitleSpacingPx: clampCampaignSpacingPx(
                             value,
                             DEFAULT_WHEEL_SUBTITLE_SPACING_PX,
                           ),
                         },
                       },
                     }))
                   }
                 />
               </div>
             </section>
          ) : null}

          <section className="okado-card p-6">
            <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Phrase d&apos;entête</p>
            <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
              Style du texte principal
            </h2>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="text-sm md:col-span-2">
                <span className="mb-2 block text-[#616b7c]">Phrase affichée sur la page de jeu</span>
                <textarea
                  value={form.subtitle}
                  onChange={(event) => setField(
                    "subtitle",
                    limitCampaignSubtitleLines(
                      event.target.value,
                      form.gameType === "wheel" && isBeautyWheelTemplate(form.presentation.layout.templateId)
                        ? MAX_BEAUTY_WHEEL_TITLE_LINES
                        : undefined,
                    ),
                  )}
                  rows={form.gameType === "wheel" && isBeautyWheelTemplate(form.presentation.layout.templateId) ? MAX_BEAUTY_WHEEL_TITLE_LINES : 3}
                  maxLength={MAX_CAMPAIGN_SUBTITLE_LENGTH}
                  className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                />
                <span className="mt-1 block text-xs text-[#8993a6]">
                  {form.subtitle.length}/{MAX_CAMPAIGN_SUBTITLE_LENGTH} caractères · {form.gameType === "wheel" && isBeautyWheelTemplate(form.presentation.layout.templateId) ? `${MAX_BEAUTY_WHEEL_TITLE_LINES} lignes de saisie maximum · la taille reste celle que vous choisissez.` : "3 lignes maximum pour conserver un rendu lisible sur mobile."}
                </span>
              </label>

              {form.gameType === "scratch" && isImmersiveScratchPageTemplate(form.presentation.layout.templateId) ? (
                <label className="text-sm md:col-span-2">
                  <span className="mb-2 block font-semibold text-[#182033]">
                    Sous-titre du ticket <span className="font-normal text-[#8993a6]">(optionnel)</span>
                  </span>
                  <textarea
                    value={form.presentation.layout.scratchSubtitle ?? ""}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        presentation: {
                          ...current.presentation,
                          layout: {
                            ...current.presentation.layout,
                            scratchSubtitle: limitCampaignSubtitleLines(event.target.value),
                          },
                        },
                      }))
                    }
                    rows={2}
                    maxLength={MAX_CAMPAIGN_SUBTITLE_LENGTH}
                    placeholder="Ex. De belles surprises pour prendre soin de vous"
                    className="w-full resize-none rounded-[12px] border border-[#d7e0ed] bg-white px-4 py-3 leading-6 outline-none"
                  />
                  <span className="mt-1 block text-xs text-[#8993a6]">
                    {(form.presentation.layout.scratchSubtitle ?? "").length}/{MAX_CAMPAIGN_SUBTITLE_LENGTH} caractères · s’affiche sous le texte principal.
                  </span>
                </label>
              ) : null}

              {form.gameType === "wheel" ? (
                <label className="text-sm md:col-span-2">
                  <span className="mb-2 block font-semibold text-[#182033]">
                    Sous-titre de la roue <span className="font-normal text-[#8993a6]">(optionnel)</span>
                  </span>
                  <textarea
                    value={form.presentation.layout.wheelSubtitle ?? ""}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        presentation: {
                          ...current.presentation,
                          layout: {
                            ...current.presentation.layout,
                            wheelSubtitle: limitCampaignSubtitleLines(event.target.value),
                          },
                        },
                      }))
                    }
                    rows={2}
                    maxLength={MAX_CAMPAIGN_SUBTITLE_LENGTH}
                    placeholder="Ex. Tentez votre chance !"
                    className="w-full resize-none rounded-[12px] border border-[#d7e0ed] bg-white px-4 py-3 leading-6 outline-none"
                  />
                  <span className="mt-1 block text-xs text-[#8993a6]">
                    {(form.presentation.layout.wheelSubtitle ?? "").length}/{MAX_CAMPAIGN_SUBTITLE_LENGTH} caractères · 3 lignes maximum.
                  </span>
                </label>
              ) : null}

              {isExpertMode ? (
                <>
                  <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
                    <label className="text-sm" hidden={isHalloweenTemplate}>
                      <span className="mb-2 block text-[#616b7c]">Couleur du texte principal</span>
                      <input
                        type="color" disabled={(currentTemplateId === "travel-sunset-drive" || currentTemplateId === "travel-scratch-sunset-drive")}
                        value={(currentTemplateId === "travel-sunset-drive" || currentTemplateId === "travel-scratch-sunset-drive") ? "#fff0d6" : form.presentation.heading.textColor}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            presentation: {
                              ...current.presentation,
                              heading: {
                                ...current.presentation.heading,
                                textColor: event.target.value,
                              },
                            },
                          }))
                        }
                        className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none disabled:cursor-not-allowed disabled:opacity-55"
                      />
                    </label>
                    <label className="text-sm">
                      <span className="mb-2 block text-[#616b7c]">{(currentTemplateId === "travel-sunset-drive" || currentTemplateId === "travel-scratch-sunset-drive") ? "Couleur du logo" : "Couleur du logo et sous-titre"}</span>
                      <input
                        type="color" disabled={(currentTemplateId === "travel-sunset-drive" || currentTemplateId === "travel-scratch-sunset-drive")}
                        value={(currentTemplateId === "travel-sunset-drive" || currentTemplateId === "travel-scratch-sunset-drive") ? "#fff0d6" : form.presentation.logo.textColor ?? form.presentation.heading.textColor}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            presentation: {
                              ...current.presentation,
                              logo: {
                                ...current.presentation.logo,
                                textColor: event.target.value,
                              },
                            },
                          }))
                        }
                        className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none disabled:cursor-not-allowed disabled:opacity-55"
                        aria-label={(currentTemplateId === "travel-sunset-drive" || currentTemplateId === "travel-scratch-sunset-drive") ? "Couleur du logo" : "Couleur du logo et sous-titre"}
                      />
                      {(currentTemplateId === "travel-sunset-drive" || currentTemplateId === "travel-scratch-sunset-drive") ? <span className="mt-2 block text-xs text-[#526078]">Logo texte, titre et sous-titre : ivoire fixe du template.</span> : null}
                    </label>
                  </div>

                  <label className="text-sm">
                    <span className="mb-2 block text-[#616b7c]">Taille du texte (px)</span>
                    <input
                      type="number"
                      min={18}
                      max={72}
                      value={form.presentation.heading.fontSizePx} onInput={() => { headingSizeManuallyEdited.current = true; }}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          presentation: {
                            ...current.presentation,
                            heading: {
                              ...current.presentation.heading,
                              fontSizePx: Number(event.target.value || 40),
                            },
                          },
                        }))
                      }
                      className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                    />
                  </label>

                  <div className="text-sm">
                    <span className="mb-3 block text-[#616b7c]">Police du texte</span>
                    <div className="grid gap-3">
                      {headingFontOptionsForTemplate(form.presentation.layout.templateId).map((font) => {
                        const active = form.presentation.heading.fontFamily === font;

                        return (
                          <button
                            key={font}
                            type="button"
                            onClick={() =>
                              setForm((current) => ({
                                ...current,
                                presentation: {
                                  ...current.presentation,
                                  heading: {
                                    ...current.presentation.heading,
                                    fontFamily: font,
                                  },
                                },
                              }))
                            }
                            className={`rounded-[20px] border px-4 py-3 text-left text-sm font-semibold ${
                              active
                                 ? "border-[#2f6df6] bg-[#eff4ff] text-[#214ccf]"
                                : "border-[#d7e0ed] bg-[#f7f9fc] text-[#182033]"
                            }`}
                          >
                            <span className={textFontClass(font)}>{textFontLabel(font)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                </>
              ) : null}
              {!isExpertMode && isCocoricoWheelTemplate(currentTemplateId) ? (
                <label className="text-sm">
                  <span className="mb-2 flex items-center justify-between gap-3 text-[#616b7c]">
                    <span>Taille du texte (px)</span>
                    <output className="font-semibold text-aubergine">{form.presentation.heading.fontSizePx} px</output>
                  </span>
                  <input
                    type="number"
                    min={18}
                    max={72}
                    value={form.presentation.heading.fontSizePx} onInput={() => { headingSizeManuallyEdited.current = true; }}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        presentation: {
                          ...current.presentation,
                          heading: {
                            ...current.presentation.heading,
                            fontSizePx: Number(event.target.value || 40),
                          },
                        },
                      }))
                    }
                    className="w-full rounded-[12px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                    aria-label="Taille du texte Moderne (px)"
                  />
                </label>
              ) : null}
            </div>
          </section>

          {isExpertMode && !isHalloweenTemplate ? (
            <section className="okado-card p-6">
              <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Fond</p>
              <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
                Couleur ou image de fond
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-[#5c6577]">
                Gardez une couleur unie ou piochez un visuel dans votre bibliothèque pour habiller
                la page de jeu sans casser le parcours de configuration.
              </p>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="text-sm md:col-span-2">
                  <span className="mb-3 block text-[#616b7c]">Type de fond</span>
                  <div className="grid gap-3 md:grid-cols-2">
                    {[
                      { value: "color", label: "Couleur de fond" },
                      { value: "image", label: "Image de fond" },
                    ].filter((mode) => showBackgroundColor || mode.value === "image").map((mode) => {
                      const active = form.presentation.background.mode === mode.value;

                      return (
                        <button
                          key={mode.value}
                          type="button"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              presentation: {
                                ...current.presentation,
                                background: {
                                  ...current.presentation.background,
                                  mode: mode.value as "color" | "image",
                                },
                              },
                            }))
                          }
                          className={`rounded-[20px] border px-4 py-3 text-sm font-semibold ${
                            active
                               ? "border-[#2f6df6] bg-[#eff4ff] text-[#214ccf]"
                              : "border-[#d7e0ed] bg-[#f7f9fc] text-[#182033]"
                          }`}
                        >
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {showBackgroundColor && form.presentation.background.mode === "color" ? (
                  <label className="text-sm">
                    <span className="mb-2 block text-[#616b7c]">Couleur de fond</span>
                    <input
                      type="color"
                      value={form.presentation.background.color}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          presentation: {
                            ...current.presentation,
                            background: {
                              ...current.presentation.background,
                              color: event.target.value,
                            },
                          },
                        }))
                      }
                      className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                    />
                  </label>
                ) : null}

                {form.presentation.background.mode === "image" ? (
                  <div className="rounded-[24px] border border-[#e1e8f2] bg-[#f8fafc] p-4 md:col-span-2">
                    <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                      <div className="rounded-[24px] border border-[#e1e8f2] bg-white p-5">
                        <span className="block text-sm font-semibold text-[#182033]">
                          Image de fond
                        </span>
                        <p className="mt-2 text-sm leading-6 text-[#64748b]">
                          Chargez votre propre image ou sélectionnez un visuel existant dans la bibliothèque publique.
                          Formats PNG, JPEG ou WebP, 4 Mo maximum. L’image est optimisée avant stockage.
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <div className="flex flex-col items-start">
                          <label aria-live="polite" className={`inline-flex items-center gap-2 rounded-[18px] border border-[#d7e0ed] bg-white px-4 py-3 text-sm font-semibold text-[#182033] ${imageUploads.background ? "cursor-wait opacity-75" : "cursor-pointer"}`}>
                            {imageUploads.background ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Import et optimisation…</> : "Importer une image"}
                            <input
                              type="file"
                              accept={MERCHANT_IMAGE_ACCEPT}
                              disabled={imageUploads.background}
                              onChange={(event) =>
                                uploadUserImage(
                                  event,
                                   (value) => {
                                     setImageUploadErrors((current) => ({ ...current, background: undefined }));
                                     setForm((current) => ({
                                       ...current,
                                       presentation: {
                                         ...current.presentation,
                                         background: {
                                           ...current.presentation.background,
                                           mode: "image",
                                           imageUrl: value,
                                         },
                                       },
                                     }));
                                   },
                                   (error) => {
                                     setImageUploadErrors((current) => ({ ...current, background: error }));
                                   },
                                   "background",
                                   (isUploading) => setImageUploads((current) => ({ ...current, background: isUploading })),
                                 )
                              }
                              className="hidden"
                            />
                           </label>
                           {imageUploadErrors.background ? (
                             <p role="alert" className="mt-2 text-sm font-medium text-[#b42318]">
                               {imageUploadErrors.background}
                             </p>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={() => setBackgroundLibraryDialogOpen(true)}
                            className="rounded-[18px] border border-[#111827] bg-[#111827] px-4 py-3 text-sm font-semibold text-white"
                          >
                            Ouvrir la biblioth&egrave;que
                          </button>
                          <span className="inline-flex rounded-full bg-[#eef4ff] px-3 py-2 text-xs font-semibold text-[#214ccf] shadow-sm">
                        {form.presentation.background.imageUrl ? "Image sélectionnée" : "Aucune image"}
                          </span>
                        </div>
                        {libraryMessage ? (
                          <div className="mt-4 rounded-[18px] border border-[#f3d4d4] bg-[#fff4f4] px-4 py-3 text-sm text-[#9d3131]">
                            {libraryMessage}
                          </div>
                        ) : null}
                      </div>

                      <div className="rounded-[24px] border border-[#e1e8f2] bg-white p-4">
                        <span className="mb-3 block text-sm text-[#616b7c]">Aperçu du fond</span>
                        <div
                          className="min-h-[220px] rounded-[20px] border border-white bg-cover bg-center shadow-inner"
                          style={{
                            backgroundColor: form.presentation.background.color,
                            backgroundImage: form.presentation.background.imageUrl
                              ? `url("${form.presentation.background.imageUrl}")`
                              : undefined,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}
          {false ? (
          <section className="okado-card p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Affiche A4 / A5</p>
                <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
                  Personnalisation de l&apos;affiche
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    presentation: {
                      ...current.presentation,
                      poster: {
                        ...current.presentation.poster,
                        logoUrl: current.logoUrl,
                        logoSizePercent: current.presentation.logo.sizePercent,
                        backgroundImageUrl: current.presentation.background.imageUrl || "",
                        headline: current.subtitle,
                        headlineTextColor: current.presentation.wheel.winColor,
                        headlineFontSizePx: current.presentation.heading.fontSizePx,
                        headlineFontFamily: current.presentation.heading.fontFamily,
                        wheel: {
                          ...current.presentation.wheel,
                          winColor: current.presentation.wheel.loseColor,
                          alternateWinColor: current.presentation.wheel.loseColor,
                          rimColor: current.presentation.wheel.loseColor,
                        },
                        footerBackgroundColor: current.accent.signal,
                      },
                    },
                  }))
                }
                className="rounded-[18px] border border-[#d7e0ed] px-4 py-3 text-sm font-semibold text-[#182033]"
              >
                Reprendre les réglages publics
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
              <label className="group relative flex min-h-[132px] cursor-pointer flex-col justify-between rounded-[24px] border border-dashed border-[#cfd9ea] bg-[#f7f9fc] p-4 text-sm transition hover:border-[#2f6df6] hover:bg-[#eef4ff]">
                <div>
                  <span className="mb-2 block text-[#616b7c]">Logo de l&apos;affiche</span>
                  <p className="max-w-md text-sm leading-6 text-[#516073]">
                    Par défaut, le logo du jeu public est utilisé.
                    Formats PNG, JPEG ou WebP, 4 Mo maximum. L’image est optimisée avant stockage.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="inline-flex rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#214ccf] shadow-sm">
                    {form.presentation.poster.logoUrl ? "Logo chargé" : "Déposer un logo"}
                  </span>
                  <span aria-live="polite" className="inline-flex items-center gap-2 rounded-[16px] bg-[#2f6df6] px-4 py-2 text-xs font-semibold text-white shadow-[0_10px_18px_rgba(47,109,246,0.2)]">
                    {imageUploads["poster-logo"] ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Optimisation…</> : "Choisir un fichier"}
                  </span>
                </div>
                <input
                  type="file"
                  accept={MERCHANT_IMAGE_ACCEPT}
                  onChange={(event) =>
                    uploadUserImage(
                      event,
                       (value) => {
                         setImageUploadErrors((current) => ({ ...current, "poster-logo": undefined }));
                         setForm((current) => ({
                           ...current,
                           presentation: {
                             ...current.presentation,
                             poster: {
                               ...current.presentation.poster,
                               logoUrl: value,
                             },
                           },
                         }));
                       },
                       (error) => {
                         setImageUploadErrors((current) => ({ ...current, "poster-logo": error }));
                       },
                       "poster-logo",
                       (isUploading) => setImageUploads((current) => ({ ...current, "poster-logo": isUploading })),
                     )
                  }
                  disabled={imageUploads["poster-logo"]}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
              {imageUploadErrors["poster-logo"] ? (
                <p role="alert" className="mt-2 text-sm font-medium text-[#b42318]">
                  {imageUploadErrors["poster-logo"]}
                </p>
              ) : null}
              </div>

              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Taille du logo affiche (%)</span>
                <input
                  type="number"
                  min={40}
                  max={180}
                  value={form.presentation.poster.logoSizePercent}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        poster: {
                          ...current.presentation.poster,
                          logoSizePercent: Number(event.target.value || 100),
                        },
                      },
                    }))
                  }
                  className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                />
              </label>

              <div className="md:col-span-2">
              <label className="group relative flex min-h-[132px] cursor-pointer flex-col justify-between rounded-[24px] border border-dashed border-[#cfd9ea] bg-[#f7f9fc] p-4 text-sm transition hover:border-[#2f6df6] hover:bg-[#eef4ff]">
                <div>
                  <span className="mb-2 block text-[#616b7c]">Image de fond de l&apos;affiche</span>
                  <p className="max-w-md text-sm leading-6 text-[#516073]">
                    Une image par d&eacute;faut est appliqu&eacute;e tant qu&apos;aucun visuel personnalis&eacute; n&apos;est s&eacute;lectionn&eacute;.
                    Formats PNG, JPEG ou WebP, 4 Mo maximum. L’image est optimisée avant stockage.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="inline-flex rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#214ccf] shadow-sm">
                    {form.presentation.poster.backgroundImageUrl ? "Image chargée" : "Image par défaut"}
                  </span>
                  <span aria-live="polite" className="inline-flex items-center gap-2 rounded-[16px] bg-[#2f6df6] px-4 py-2 text-xs font-semibold text-white shadow-[0_10px_18px_rgba(47,109,246,0.2)]">
                    {imageUploads["poster-background"] ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Optimisation…</> : "Choisir un fichier"}
                  </span>
                </div>
                <input
                  type="file"
                  accept={MERCHANT_IMAGE_ACCEPT}
                  onChange={(event) =>
                    uploadUserImage(
                      event,
                       (value) => {
                         setImageUploadErrors((current) => ({ ...current, "poster-background": undefined }));
                         setForm((current) => ({
                           ...current,
                           presentation: {
                             ...current.presentation,
                             poster: {
                               ...current.presentation.poster,
                               backgroundImageUrl: value,
                             },
                           },
                         }));
                       },
                       (error) => {
                         setImageUploadErrors((current) => ({ ...current, "poster-background": error }));
                       },
                       "poster-background",
                       (isUploading) => setImageUploads((current) => ({ ...current, "poster-background": isUploading })),
                     )
                  }
                  disabled={imageUploads["poster-background"]}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
              {imageUploadErrors["poster-background"] ? (
                <p role="alert" className="mt-2 text-sm font-medium text-[#b42318]">
                  {imageUploadErrors["poster-background"]}
                </p>
              ) : null}
              </div>

              {form.presentation.poster.backgroundImageUrl ? (
                <div className="rounded-[24px] border border-[#e1e8f2] bg-[#f8fafc] p-4 md:col-span-2">
                  <span className="mb-3 block text-sm text-[#616b7c]">Aperçu du fond d&apos;affiche</span>
                  <div
                    className="min-h-[240px] rounded-[20px] border border-white bg-cover bg-center shadow-inner"
                    style={{
                      backgroundImage: `url("${form.presentation.poster.backgroundImageUrl}")`,
                    }}
                  />
                </div>
              ) : null}

              <label className="text-sm md:col-span-2">
                <span className="mb-2 block text-[#616b7c]">Texte sous le logo</span>
                <textarea
                  rows={3}
                  maxLength={MAX_POSTER_HEADLINE_LENGTH}
                  value={form.presentation.poster.headline}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        poster: {
                          ...current.presentation.poster,
                          headline: event.target.value,
                        },
                      },
                    }))
                  }
                  className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                />
                <span className="mt-2 block text-xs leading-5 text-[#7b8496]">
                  {form.presentation.poster.headline.length}/{MAX_POSTER_HEADLINE_LENGTH} caractères · jusqu&apos;à 4 lignes ; la mise en page s&apos;adapte à la taille du texte.
                </span>
              </label>

              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Couleur du texte</span>
                <input
                  type="color"
                  value={form.presentation.poster.headlineTextColor}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        poster: {
                          ...current.presentation.poster,
                          headlineTextColor: event.target.value,
                        },
                      },
                    }))
                  }
                  className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                />
              </label>

              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Taille du texte (px)</span>
                <input
                  type="number"
                  min={24}
                  max={84}
                  value={form.presentation.poster.headlineFontSizePx}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        poster: {
                          ...current.presentation.poster,
                          headlineFontSizePx: Number(event.target.value || 42),
                        },
                      },
                    }))
                  }
                  className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                />
              </label>

              <div className="text-sm">
                <span className="mb-3 block text-[#616b7c]">Police du texte</span>
                <div className="grid gap-3">
                  {(beautyWheelFontOptions(form.presentation.layout.templateId, "poster") ?? (isCocoricoWheelTemplate(form.presentation.layout.templateId) ? cocoricoTextFontOptions : textFontOptions)).map((font) => {
                    const active = form.presentation.poster.headlineFontFamily === font;

                    return (
                      <button
                        key={font}
                        type="button"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            presentation: {
                              ...current.presentation,
                              poster: {
                                ...current.presentation.poster,
                                headlineFontFamily: font,
                              },
                            },
                          }))
                        }
                        className={`rounded-[20px] border px-4 py-3 text-left text-sm font-semibold ${
                          active
                             ? "border-[#2f6df6] bg-[#eff4ff] text-[#214ccf]"
                            : "border-[#d7e0ed] bg-[#f7f9fc] text-[#182033]"
                        }`}
                      >
                        <span className={textFontClass(font)}>{textFontLabel(font)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Couleur du bandeau inférieur</span>
                <input
                  type="color"
                  value={form.presentation.poster.footerBackgroundColor}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        poster: {
                          ...current.presentation.poster,
                          footerBackgroundColor: event.target.value,
                        },
                      },
                    }))
                  }
                  className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                />
              </label>

              <div className="md:col-span-2">
                <span className="mb-3 block text-sm text-[#616b7c]">Couleurs de la roue sur l&apos;affiche</span>
                <div className="grid gap-4 md:grid-cols-2">
                  {[
                    ["rimColor", "Contour"],
                    ["winColor", "Gain 1"],
                    ["alternateWinColor", "Gain 2"],
                    ["loseColor", "Perdu 1"],
                    ["alternateLoseColor", "Perdu 2"],
                  ].map(([key, label]) => (
                    <label key={key} className="text-sm">
                      <span className="mb-2 block text-[#616b7c]">{label}</span>
                      <input
                        type="color"
                        value={
                          form.presentation.poster.wheel[
                            key as keyof typeof form.presentation.poster.wheel
                          ]
                        }
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            presentation: {
                              ...current.presentation,
                              poster: {
                                ...current.presentation.poster,
                                wheel: {
                                  ...current.presentation.poster.wheel,
                                  [key]: event.target.value,
                                },
                              },
                            },
                          }))
                        }
                        className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </section>
          ) : null}

          {false ? (

          <section className="okado-card p-6">
            <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Phrase d&apos;entête</p>
            <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
              Style du texte principal
            </h2>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="text-sm md:col-span-2">
                <span className="mb-2 block text-[#616b7c]">Phrase affichée sur la page de jeu</span>
                <textarea
                  value={form.subtitle}
                  onChange={(event) => setField("subtitle", event.target.value)}
                  rows={3}
                  className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                />
              </label>

              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Couleur du texte</span>
                <input
                  type="color"
                  value={form.presentation.heading.textColor}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        heading: {
                          ...current.presentation.heading,
                          textColor: event.target.value,
                        },
                      },
                    }))
                  }
                  className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                />
              </label>

              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Taille du texte (px)</span>
                <input
                  type="number"
                  min={18}
                  max={72}
                  value={form.presentation.heading.fontSizePx} onInput={() => { headingSizeManuallyEdited.current = true; }}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        heading: {
                          ...current.presentation.heading,
                          fontSizePx: Number(event.target.value || 40),
                        },
                      },
                    }))
                  }
                  className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                />
              </label>

              <div className="text-sm">
                <span className="mb-3 block text-[#616b7c]">Police du texte</span>
                <div className="grid gap-3">
                  {headingFontOptionsForTemplate(form.presentation.layout.templateId).map((font) => {
                    const active = form.presentation.heading.fontFamily === font;

                    return (
                      <button
                        key={font}
                        type="button"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            presentation: {
                              ...current.presentation,
                              heading: {
                                ...current.presentation.heading,
                                fontFamily: font,
                              },
                            },
                          }))
                        }
                        className={`rounded-[20px] border px-4 py-3 text-left text-sm font-semibold ${
                          active
                             ? "border-[#2f6df6] bg-[#eff4ff] text-[#214ccf]"
                            : "border-[#d7e0ed] bg-[#f7f9fc] text-[#182033]"
                        }`}
                      >
                        <span className={textFontClass(font)}>{textFontLabel(font)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          </section>
          ) : null}

          {form.gameType === "wheel" && !isHalloweenTemplate ? (
            <section className="okado-card p-6">
              <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Roue de la fortune</p>
              <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
                Couleurs de la roue
              </h2>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <label className="text-sm">
                  <span className="mb-2 block text-[#616b7c]">Couleur principale</span>
                  <input
                    type="color" disabled={(currentTemplateId === "travel-sunset-drive" || currentTemplateId === "travel-scratch-sunset-drive")}
                    value={
                      (currentTemplateId === "travel-sunset-drive" || currentTemplateId === "travel-scratch-sunset-drive") ? "#ee3949" : currentTemplateId === "cocorico-wheel"
                        ? resolveCocoricoPrimaryColor(form.presentation.wheel.loseColor)
                        : form.presentation.wheel.loseColor
                    }
                    onChange={(event) => updatePrimaryWheelColor(event.target.value)}
                    className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none disabled:cursor-not-allowed disabled:opacity-55"
                  />
                </label>

                {currentTemplateId === "classic" || currentTemplateId === "cocorico-duo-wheel" || isBeautyWheelTemplate(currentTemplateId) ? (
                  <label className="text-sm">
                    <span className="mb-2 block text-[#616b7c]">Couleur secondaire</span>
                    <input
                      type="color"
                      value={form.presentation.wheel.alternateLoseColor}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          presentation: {
                            ...current.presentation,
                            wheel: {
                              ...current.presentation.wheel,
                              alternateLoseColor: event.target.value,
                            },
                          },
                        }))
                      }
                      className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                    />
                  </label>
                ) : null}

              </div>
            </section>
          ) : false ? (
            <section className="okado-card p-6">
              <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Ticket à gratter</p>
              <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
                Personnalisation du ticket
              </h2>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <label className="text-sm">
                  <span className="mb-2 block text-[#616b7c]">Couleur du fond du ticket</span>
                  <input
                    type="color"
                    value={form.accent.paper}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        accent: {
                          ...current.accent,
                          paper: event.target.value,
                        },
                      }))
                    }
                    className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                  />
                </label>

                <label className="text-sm">
                  <span className="mb-2 block text-[#616b7c]">
                    {currentTemplateId === "scratch-lilac" ? "Couleur principale du ticket" : "Couleur de révélation"}
                  </span>
                  <input
                    type="color"
                    value={form.accent.signal}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        accent: {
                          ...current.accent,
                          signal: event.target.value,
                        },
                      }))
                    }
                    className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                  />
                </label>

                <label className="text-sm md:col-span-2">
                  <span className="mb-2 block text-[#616b7c]">Couleur du texte du ticket</span>
                  <span className="mb-3 block text-xs leading-5 text-[#8993a6]">
                    {currentTemplateId === "scratch-confetti"
                      ? "Ce modèle utilise sa propre palette ; la couleur sélectionnée ici n’est pas utilisée."
                      : "Utilisée pour le logo, le titre et les consignes. Elle est ajustée automatiquement pour rester lisible selon le modèle."}
                  </span>
                  <input
                    type="color"
                    value={form.accent.ink}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        accent: {
                          ...current.accent,
                          ink: event.target.value,
                        },
                      }))
                    }
                    className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                  />
                </label>
              </div>
            </section>
          ) : null}

          <section className="okado-card p-6" hidden={isHalloweenTemplate}>
              <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Bouton public</p>
              <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
                Personnalisation du bouton
              </h2>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">
                  {form.gameType === "wheel" ? "Couleur du bouton JOUER" : "Couleur du fond"}
                </span>
                <input
                  type="color"
                  value={
                    form.gameType === "wheel"
                      ? form.presentation.button.backgroundColor
                      : form.presentation.button.backgroundColor
                  }
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        button: {
                          ...current.presentation.button,
                          backgroundColor: event.target.value,
                        },
                      },
                    }))
                  }
                  className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                />
              </label>

              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Couleur du texte</span>
                <input
                  type="color"
                  value={form.presentation.button.textColor}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        button: {
                          ...current.presentation.button,
                          textColor: event.target.value,
                        },
                      },
                    }))
                  }
                  className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                />
              </label>

              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Couleur de bordure</span>
                <input
                  type="color"
                  value={form.presentation.button.borderColor}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        button: {
                          ...current.presentation.button,
                          borderColor: event.target.value,
                        },
                      },
                    }))
                  }
                  className="h-14 w-full rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-2 py-2 outline-none"
                />
              </label>

              <div className="text-sm">
                <span className="mb-3 block text-[#616b7c]">Taille</span>
                <div className="grid gap-3">
                  {(["sm", "md", "lg"] as const).map((size) => {
                    const active = form.presentation.button.size === size;

                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            presentation: {
                              ...current.presentation,
                              button: {
                                ...current.presentation.button,
                                size,
                              },
                            },
                          }))
                        }
                        className={`rounded-[20px] border px-4 py-3 text-left text-sm font-semibold ${
                          active
                             ? "border-[#2f6df6] bg-[#eff4ff] text-[#214ccf]"
                            : "border-[#d7e0ed] bg-[#f7f9fc] text-[#182033]"
                        }`}
                      >
                        {buttonSizeLabel(size)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="text-sm md:col-span-2">
                <span className="mb-2 block text-[#616b7c]">Taille du texte (px)</span>
                <input
                  type="number"
                  min={12}
                  max={32}
                  value={form.presentation.button.textSizePx}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        button: {
                          ...current.presentation.button,
                          textSizePx: Number(event.target.value || 24),
                        },
                      },
                    }))
                  }
                  className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                />
              </label>

              <label className="flex items-center gap-3 rounded-[20px] border border-[#d7e0ed] bg-[#f7f9fc] px-4 py-3 text-sm text-[#182033] md:col-span-2">
                <input
                  type="checkbox"
                  checked={form.presentation.button.isBold}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      presentation: {
                        ...current.presentation,
                        button: {
                          ...current.presentation.button,
                          isBold: event.target.checked,
                        },
                      },
                    }))
                  }
                />
                <span className="font-semibold">Texte du bouton en gras</span>
              </label>
            </div>
            </section>

          <section className="okado-card p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">Dotation</p>
                <h2 className="mt-2 text-2xl font-semibold text-[#111827]">
                  Lots, validité et conditions
                </h2>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3">
                {prizeSuggestions.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setPrizeSuggestionsOpen(true)}
                    className="inline-flex items-center gap-2 rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 text-sm font-semibold text-[#182033] transition hover:bg-[#f7f9fc]"
                  >
                    <Sparkles className="h-4 w-4 text-[#2f6df6]" aria-hidden="true" />
                    Suggérer des lots
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={addPrize}
                  className="rounded-[20px] bg-[#111827] px-4 py-3 text-sm font-semibold text-white"
                >
                  Ajouter un lot
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="flex min-h-[92px] cursor-pointer items-start gap-3 rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-4 text-sm transition hover:border-[#b8c8e4]">
                <input
                  type="checkbox"
                  checked={form.rewardRules.availableAfterHours > 0}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      rewardRules: {
                        ...current.rewardRules,
                        availableAfterHours: event.target.checked ? 24 : 0,
                      },
                    }))
                  }
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-[#cbd5e1] text-[#2f6df6] focus:ring-[#2f6df6]/20"
                />
                <span>
                  <span className="block font-semibold text-[#182033]">
                    Lot disponible lors d&apos;une prochaine visite
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-[#7b8496]">
                    Le lot sera disponible 24 h après la participation, à partir du lendemain.
                  </span>
                </span>
              </label>

              <label className="text-sm">
                <span className="mb-2 block text-[#616b7c]">Durée de retrait (jours)</span>
                <input
                  type="number"
                  min={0}
                  value={form.rewardRules.availabilityDurationDays}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      rewardRules: {
                        ...current.rewardRules,
                        availabilityDurationDays: Number(event.target.value || 0),
                      },
                    }))
                  }
                  className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                />
              </label>

              {isExpertMode ? (
                <label className="text-sm">
                  <span className="mb-2 block text-[#616b7c]">
                    Délai entre deux participations (jours)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={form.rewardRules.participationIntervalDays}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        rewardRules: {
                          ...current.rewardRules,
                          participationIntervalDays: Math.max(1, Number(event.target.value || 1)),
                        },
                      }))
                    }
                    className="w-full rounded-[20px] border border-[#d7e0ed] bg-white px-4 py-3 outline-none"
                  />
                </label>
              ) : null}

              <div className="space-y-3 rounded-[20px] border border-[#d7e0ed] bg-white p-4 text-sm text-[#182033]">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={form.rewardRules.isWinningEveryTime}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        rewardRules: {
                          ...current.rewardRules,
                          isWinningEveryTime: event.target.checked,
                        },
                      }))
                    }
                  />
                  Jeu 100% gagnant
                </label>
                <p className="text-xs leading-5 text-[#716b78]">Cocher cette case ne modifie pas les chances saisies. Pendant le jeu, si un stock est épuisé, ses chances sont réparties proportionnellement entre les lots disponibles à chance positive. Un lot à 0 % ne peut pas être gagné. Sans lot éligible, aucune nouvelle partie ne peut démarrer.</p>
              </div>
            </div>

            <div className={`mt-6 hidden gap-3 rounded-[22px] bg-[#f7f9fc] px-4 py-3 text-[11px] uppercase tracking-[0.24em] text-[#7b8496] xl:grid ${
              initialCampaign
                ? "grid-cols-[minmax(180px,1.35fr)_minmax(100px,.7fr)_minmax(110px,.75fr)_minmax(130px,.9fr)_minmax(120px,.85fr)_minmax(120px,1.15fr)_56px]"
                : "grid-cols-[minmax(180px,1.5fr)_minmax(100px,.7fr)_minmax(130px,.9fr)_minmax(120px,.85fr)_minmax(120px,1.15fr)_56px]"
            }`}>
              <span>Dotation</span>
              <span>Stock initial</span>
              {initialCampaign ? <span>Stock disponible</span> : null}
              <span>Probabilité de gain (%)</span>
              <span>Coût unitaire</span>
              <span />
            </div>

            <div className="mt-4 space-y-4">
              {form.prizes.length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-[#cfd9ea] bg-white px-5 py-6 text-sm leading-6 text-[#5c6577]">
                  Aucun lot n&apos;est encore configur&eacute;. Ajoutez au moins un lot pour pouvoir
                  enregistrer l&apos;animation.
                </div>
              ) : null}
              {form.prizes.map((prize) => (
                <CampaignPrizeRow
                  key={prize.id}
                  prize={prize}
                  isExistingCampaign={Boolean(initialCampaign)}
                  onUpdate={updatePrize}
                  onRemove={removePrize}
                          onOpenConditions={(prizeId) => setEditingPrizeConditionsId(prizeId ?? null)}
                />
              ))}
            </div>

            <div className="mt-3 hidden grid-cols-[minmax(180px,1.5fr)_minmax(100px,.7fr)_minmax(130px,.9fr)_minmax(120px,.85fr)_minmax(120px,1.15fr)_56px] gap-3 xl:grid">
              <span />
              <span />
              <div
                className={`rounded-[16px] border px-3 py-2 text-center text-sm font-semibold ${
                  totalPrizeProbability > 100
                    ? "border-[#fecaca] bg-[#fff1f2] text-[#be123c]"
                    : totalPrizeProbability === 100
                      ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]"
                      : "border-[#dbe4f0] bg-[#f7f9fc] text-[#64748b]"
                }`}
              >
                Total : {totalPrizeProbability} %
              </div>
              <span />
              <span />
              <span />
            </div>

            <div
              className={`mt-4 rounded-[16px] border px-4 py-3 text-sm font-semibold xl:hidden ${
                totalPrizeProbability > 100
                  ? "border-[#fecaca] bg-[#fff1f2] text-[#be123c]"
                  : totalPrizeProbability === 100
                    ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]"
                    : "border-[#dbe4f0] bg-[#f7f9fc] text-[#64748b]"
              }`}
            >
              Total des probabilités de gain : {totalPrizeProbability} %
            </div>

            {prizeValidationMessages.length > 0 ? (
              <div
                role="alert"
                aria-live="polite"
                className="mt-4 rounded-[18px] border border-[#f3c8c8] bg-[#fff7f7] px-4 py-4 text-sm text-[#9f1239]"
              >
                <p className="font-semibold text-[#861c35]">
                  Vérifiez la dotation avant l&apos;enregistrement
                </p>
                <ul className="mt-2 space-y-1.5 leading-6">
                  {prizeValidationMessages.map((validationMessage) => (
                    <li key={validationMessage} className="flex gap-2">
                      <span aria-hidden="true">•</span>
                      <span>{validationMessage}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          {form.id ? <CampaignEmailPreview merchant={merchant} form={form} /> : null}

          {message ? (
            <section
              className={`rounded-[24px] border px-5 py-4 text-sm shadow-[0_18px_44px_rgba(122,136,166,0.1)] ${
                messageTone === "error"
                  ? "border-[#fecaca] bg-[#fff1f2] text-[#9f1239]"
                  : "border-[#dbe4f0] bg-white text-[#182033]"
              }`}
            >
              <div className="font-semibold">
                {messageTone === "error" ? "Enregistrement impossible" : "Information"}
              </div>
              <p className="mt-1 leading-6">{message}</p>
            </section>
          ) : null}
        </div>

        <div className="space-y-6">
          <section className="pointer-events-none okado-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-[#7b8496]">
                  Prévisualisation mobile
                </p>
                <h2 className="okado-section-title mt-2">Rendu public</h2>
              </div>
              {form.id ? (
                <div className="okado-action-row pointer-events-auto flex flex-wrap justify-end gap-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="okado-secondary-action gap-2 px-4"
                        aria-label="Options du QR code"
                      >
                        <QrCode className="h-4 w-4" aria-hidden="true" />
                        <span>QR code</span>
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-[250px] rounded-[var(--okado-radius-control)] border-border p-1.5 shadow-[var(--shadow-product-card)]"
                    >
                      <DropdownMenuItem onSelect={() => setDiffusionQrOpen(true)} className="cursor-pointer gap-2 rounded-[10px] px-3 py-2.5">
                          <Download className="h-4 w-4" aria-hidden="true" />
                          <span>Télécharger le QR code</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer gap-2 rounded-[10px] px-3 py-2.5"
                        onSelect={() => setQrPreviewOpen(true)}
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span>Prévisualisation</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Link
                    href={`/campaigns/${form.id}/poster`}
                    prefetch={false}
                    className="okado-secondary-action px-4"
                  >
                    Affiche
                  </Link>
                  <button
                    type="button"
                    onClick={requestPreview}
                    disabled={isSaving || isSavingBeforePreview}
                    className="okado-primary-action px-4 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Prévisualiser
                  </button>
                </div>
              ) : null}
            </div>

            <SharedCampaignLivePreview merchant={merchant} preview={deferredPreview} compact />

          </section>
        </div>
      </div>
      {diffusionQrOpen && form.id ? <CampaignQrDownloadDialog campaignId={form.id} isActive={form.isActive} onClose={() => setDiffusionQrOpen(false)} /> : null}
      {form.id ? (
        <CampaignPreviewQrDialog
          open={qrPreviewOpen}
          campaignId={form.id}
          onClose={() => setQrPreviewOpen(false)}
        />
      ) : null}
      {form.id ? (
        <CampaignPreviewDialog
          open={previewOpen}
          campaignId={form.id}
          onClose={() => setPreviewOpen(false)}
        />
      ) : null}
      <ValidationDialog
        open={previewSaveDialogOpen}
        title="Enregistrer avant de prévisualiser ?"
        description="Vos modifications ne sont pas encore enregistrées. Enregistrez-les pour afficher la version la plus récente. Sans enregistrement, la prévisualisation affichera uniquement la dernière version sauvegardée."
        ctaLabel={isSavingBeforePreview ? "Enregistrement…" : "Enregistrer et prévisualiser"}
        secondaryCtaLabel="Prévisualiser sans enregistrer"
        cancelLabel="Annuler"
        error={previewSaveError}
        actionDisabled={isSavingBeforePreview}
        secondaryActionDisabled={isSavingBeforePreview}
        onAction={() => void saveAndPreview()}
        onSecondaryAction={previewWithoutSaving}
        onClose={() => {
          if (!isSavingBeforePreview) {
            setPreviewSaveDialogOpen(false);
            setPreviewSaveError(null);
          }
        }}
        onCancel={() => {
          if (!isSavingBeforePreview) {
            setPreviewSaveDialogOpen(false);
            setPreviewSaveError(null);
          }
        }}
      />
      <PrizeConditionsDialog
        open={Boolean(editingPrize)}
        prizeLabel={editingPrize?.label ?? ""}
        purchaseRequired={Boolean(editingPrize?.purchaseRequired)}
        value={editingPrize?.usageConditions ?? ""}
        onPurchaseRequiredChange={(nextValue) => {
          if (editingPrize?.id) {
            updatePrize(editingPrize.id, { purchaseRequired: nextValue });
          }
        }}
        onChange={(nextValue) => {
          if (editingPrize?.id) {
            updatePrize(editingPrize.id, { usageConditions: nextValue });
          }
        }}
        onClose={() => setEditingPrizeConditionsId(null)}
      />
      {prizeSuggestionsOpen ? <PrizeSuggestionDialog
        key={JSON.stringify([merchant.id, merchant.industry, merchant.industrySubsector])}
        open={prizeSuggestionsOpen}
        suggestions={prizeSuggestions}
        industry={merchant.industry}
        industrySubsector={merchant.industrySubsector}
        remainingProbability={remainingPrizeProbability}
        onAdd={addSuggestedPrize}
        onClose={() => setPrizeSuggestionsOpen(false)}
      /> : null}
      <BackgroundLibraryDialog
        open={backgroundLibraryDialogOpen}
        onClose={() => setBackgroundLibraryDialogOpen(false)}
        items={backgroundLibrary}
        isLoading={isLibraryLoading}
        error={libraryMessage}
        selectedImageUrl={form.presentation.background.imageUrl ?? ""}
        onSelect={selectBackgroundImage}
      />
      <ValidationDialog
        open={saveDialogOpen}
        title={saveDialogTitle}
        description={saveDialogDescription}
        tone={saveDialogTone}
        ctaLabel="Continuer"
        onClose={() => {
          setSaveDialogOpen(false);

          if (saveDialogTone !== "error" && !initialCampaign && savedCampaignId) {
            router.replace(`/campaigns/${savedCampaignId}/edit/guided`);
          }
        }}
      />
    </div>
  );
}
