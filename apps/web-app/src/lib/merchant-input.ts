import type {
  ActionKind,
  BackgroundMode,
  StaticBackgroundMode,
  ButtonSize,
  CampaignSetupInput,
  GamePageTemplateId,
  GameType,
  GoalType,
  LogoMode,
  MerchantAccountSettingsInput,
  MerchantOnboardingInput,
  PosterBackgroundMotif,
  PosterTemplateId,
  TextAlign,
  TextFont,
  WheelTemplateStyle,
} from "@/lib/types";
import { normalizeBackgroundGradient } from "@/lib/campaign-background";
import { BEAUTY_INDUSTRY, isBeautySubsector, normalizeBeautySubsector } from "@/lib/merchant-options";
import {
  CAMPAIGN_SPACING_MAX_PX,
  CAMPAIGN_SPACING_MIN_PX,
  DEFAULT_GAME_PAGE_TEMPLATE_ID,
  defaultWheelSubtitleSpacingForTemplate,
} from "@/lib/campaign-defaults";
import { MAX_POSTER_HEADLINE_LENGTH } from "@/lib/poster-utils";
import { prizeRuleErrors } from "@/lib/prize-budget";
import { getCanadianContestTimeZone } from "@/lib/canadian-contest";
import { normalizeInstagramAccountInput } from "@/lib/marketing-action-library";
import {
  normalizePosterBackgroundMotifStyles,
  normalizePosterTemplateStyles,
} from "@/lib/poster-template-settings";

const GOAL_TYPES = new Set<GoalType>(["lead_capture", "review_prompt", "social_follow"]);
const GAME_TYPES = new Set<GameType>(["wheel", "scratch"]);
const ACTION_KINDS = new Set<ActionKind>([
  "google",
  "instagram",
  "facebook",
  "tiktok",
  "tripadvisor",
  "crm",
  "custom",
]);
const LOGO_MODES = new Set<LogoMode>(["none", "image", "text"]);
const TEXT_ALIGNS = new Set<TextAlign>(["left", "center", "right"]);
const TEXT_FONTS = new Set<TextFont>([
  "roboto",
  "geogrotesque",
  "comfortaa",
  "days-one",
  "delius-unicase",
  "lato",
  "lobster",
  "pacifico",
  "syncopate",
  "anton",
  "display",
  "serif",
  "cormorant",
  "playfair",
  "dm-sans",
  "poppins",
  "bodoni",
  "space-grotesk",
  "fredoka",
  "inter",
  "bebas",
  // Compatibilité avec les campagnes historiques.
  "sans",
]);
const BUTTON_SIZES = new Set<ButtonSize>(["sm", "md", "lg"]);
const BACKGROUND_MODES = new Set<StaticBackgroundMode>(["color", "image"]);
const CAMPAIGN_BACKGROUND_MODES = new Set<BackgroundMode>(["color", "image", "gradient"]);
const GAME_PAGE_TEMPLATE_IDS = new Set<GamePageTemplateId>([
  "travel-sunset-drive",
  "travel-elegant",
  "travel-tropical",
  "travel-roadtrip",
  "travel-scratch-sunset-drive",
  "travel-scratch-elegant",
  "travel-scratch-tropical",
  "travel-scratch-roadtrip",
  "scratch-christmas-rose",
  "scratch-halloween-gold",
  "scratch-christmas-natural",
  "scratch-christmas-traditional",
  "scratch-christmas-evergreen",
  "scratch-christmas-champagne",
  "scratch-christmas-retro",
  "scratch-christmas-noir-or",
  "christmas-rose",
  "christmas-natural",
  "christmas-traditional",
  "halloween-gold",
  "classic",
  "restaurant-pop",
  "signature-glossy",
  "cocorico-wheel",
  "cocorico-duo-wheel",
  "rose-institut",
  "beauty-rose",
  "beauty-nude",
  "beauty-botanical",
  "beauty-pop",
  "beauty-editorial",
  "beauty-tech",
  "cosmic-orbit",
  "sunburst-festival",
  "scratch-vault",
  "scratch-confetti",
  "scratch-coral",
  "scratch-lilac",
  "scratch-sunburst",
  "scratch-nude-classic",
  "beauty-scratch-nude",
  "beauty-scratch-botanical",
  "beauty-scratch-noir-or",
  "beauty-scratch-lilas",
  "beauty-scratch-corail",
]);
const POSTER_TEMPLATE_IDS = new Set<PosterTemplateId>([
  "classic-wheel",
  "soft-gradient-wheel",
  "terracotta-wheel",
  "premium-wheel",
  "botanical-wheel",
  "botanical-editorial-poster",
  "pastel-editorial-wheel",
  "ivory-editorial-wheel",
  "christmas-rose-poster",
  "christmas-sage-poster",
]);
const POSTER_BACKGROUND_MOTIFS = new Set<PosterBackgroundMotif>([
  "plain",
  "soft-gradient",
  "terracotta",
]);
const MERCHANT_TIME_ZONES = new Set([
  "Europe/Paris",
  "America/Toronto",
  "America/Winnipeg",
  "America/Edmonton",
  "America/Vancouver",
]);
const ALLOWED_BACKGROUND_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_INLINE_IMAGE_BYTES = 2 * 1024 * 1024;

export class MerchantInputValidationError extends Error {
  readonly code = "invalid_merchant_input";

  constructor(message: string) {
    super(message);
    this.name = "MerchantInputValidationError";
  }
}

function ensureObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new MerchantInputValidationError("Payload invalide.");
  }

  return value as Record<string, unknown>;
}

function normalizeString(value: unknown, maxLength: number, fallback = "") {
  if (typeof value !== "string") {
    return fallback;
  }

  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function normalizeRedemptionPin(value: unknown, fallback?: string) {
  const pin = typeof value === "string" ? value.trim() : "";
  if (!pin && fallback !== undefined) return fallback;
  if (!/^\d{4}$/.test(pin)) {
    throw new MerchantInputValidationError("Le code PIN commerçant doit contenir exactement 4 chiffres.");
  }
  return pin;
}

function normalizeMultiline(value: unknown, maxLength: number, fallback = "") {
  if (typeof value !== "string") {
    return fallback;
  }

  return value.replace(/\r\n/g, "\n").trim().slice(0, maxLength);
}

function normalizeEmail(value: unknown, required = false) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";

  if (!email) {
    if (required) {
      throw new MerchantInputValidationError("Adresse e-mail invalide.");
    }

    return "";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new MerchantInputValidationError("Adresse e-mail invalide.");
  }

  return email.slice(0, 160);
}

function normalizeUrl(value: unknown) {
  const input = typeof value === "string" ? value.trim() : "";

  if (!input) {
    return "";
  }

  try {
    const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(input)
      ? input
      : `https://${input}`;
    const url = new URL(candidate);

    if (!["http:", "https:"].includes(url.protocol)) {
      throw new MerchantInputValidationError("URL invalide.");
    }

    return url.toString().slice(0, 500);
  } catch {
    throw new MerchantInputValidationError("URL invalide.");
  }
}

function normalizeOptionalHttpUrl(value: unknown) {
  const input = typeof value === "string" ? value.trim() : "";

  if (!input) return "";
  if (input.length > 500) throw new MerchantInputValidationError("Le lien de prise de rendez-vous ne peut pas dépasser 500 caractères.");

  try {
    const url = new URL(input);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname) {
      throw new MerchantInputValidationError("URL invalide.");
    }

    return input;
  } catch {
    throw new MerchantInputValidationError("Saisissez une URL complète commençant par http:// ou https://.");
  }
}

function normalizeImageSource(value: unknown) {
  const input = typeof value === "string" ? value.trim() : "";

  if (!input) {
    return "";
  }

  const inlineImage = /^data:image\/(png|jpe?g|webp|gif);base64,([a-z0-9+/=\s]+)$/i.exec(input);
  if (inlineImage) {
    const encoded = inlineImage[2].replace(/\s/g, "");
    const paddingLength = encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0;
    const estimatedBytes = Math.floor((encoded.length * 3) / 4) - paddingLength;

    if (estimatedBytes > MAX_INLINE_IMAGE_BYTES) {
      throw new MerchantInputValidationError("Image trop volumineuse. Importez une image de 2 Mo maximum.");
    }

    return `data:image/${inlineImage[1].toLowerCase()};base64,${encoded}`;
  }

  if (input.toLowerCase().startsWith("data:")) {
    throw new MerchantInputValidationError("Image invalide. Utilisez une image PNG, JPEG, WebP ou GIF.");
  }

  // Built-in library assets are same-origin paths such as /backgrounds/foo.svg.
  // They are valid image sources and must survive the API round-trip unchanged.
  if (input.startsWith("/") && !input.startsWith("//")) {
    return input.slice(0, 500);
  }

  return normalizeUrl(input);
}

function normalizeStringArray(value: unknown, maxItems: number, maxLength: number) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => normalizeString(item, maxLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

function normalizeNumber(
  value: unknown,
  options: {
    min: number;
    max: number;
    fallback: number;
    integer?: boolean;
  },
) {
  const raw = typeof value === "number" ? value : Number(value);

  if (!Number.isFinite(raw)) {
    return options.fallback;
  }

  const normalized = options.integer ? Math.round(raw) : raw;
  return Math.min(options.max, Math.max(options.min, normalized));
}

function normalizeNullableInteger(value: unknown, min: number, max: number) {
  if (value == null || value === "") {
    return null;
  }

  const numeric = normalizeNumber(value, {
    min,
    max,
    fallback: min,
    integer: true,
  });

  return numeric;
}

function normalizeEnum<T extends string>(value: unknown, allowed: Set<T>, fallback: T) {
  return typeof value === "string" && allowed.has(value as T) ? (value as T) : fallback;
}

function normalizeColor(value: unknown, fallback: string) {
  const normalized = normalizeString(value, 64, fallback);
  return normalized || fallback;
}

function normalizeWheelTemplateStyles(value: unknown): Partial<Record<GamePageTemplateId, WheelTemplateStyle>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const styles: Partial<Record<GamePageTemplateId, WheelTemplateStyle>> = {};
  for (const [id, rawStyle] of Object.entries(value)) {
    if (!GAME_PAGE_TEMPLATE_IDS.has(id as GamePageTemplateId) || !rawStyle || typeof rawStyle !== "object" || Array.isArray(rawStyle)) continue;
    const style = rawStyle as Record<string, unknown>;
    const wheel = style.wheel && typeof style.wheel === "object" && !Array.isArray(style.wheel)
      ? style.wheel as Record<string, unknown>
      : {};
    styles[id as GamePageTemplateId] = {
      logoBottomSpacingPx: normalizeOptionalNumber(style.logoBottomSpacingPx, { min: 0, max: 80, integer: true }),
      wheel: {
        rimColor: normalizeColor(wheel.rimColor, "#ffffff"),
        winColor: normalizeColor(wheel.winColor, "#ffffff"),
        alternateWinColor: normalizeColor(wheel.alternateWinColor, "#ffffff"),
        loseColor: normalizeColor(wheel.loseColor, "#2563eb"),
        alternateLoseColor: normalizeColor(wheel.alternateLoseColor, "#ffffff"),
      },
      ...(typeof style.backgroundColor === "string" ? { backgroundColor: normalizeColor(style.backgroundColor, "#ffffff") } : {}),
      ...(style.backgroundMode === undefined ? {} : { backgroundMode: normalizeEnum(style.backgroundMode, BACKGROUND_MODES, "color") }),
      ...(typeof style.backgroundImageUrl === "string" ? { backgroundImageUrl: normalizeImageSource(style.backgroundImageUrl) } : {}),
      scratchSignal: normalizeColor(style.scratchSignal, "#2563eb"),
      scratchTextColor:
        typeof style.scratchTextColor === "string"
          ? normalizeColor(style.scratchTextColor, "")
          : undefined,
      headingTextColor: normalizeColor(style.headingTextColor, "#1f2937"),
      logoTextColor: normalizeColor(style.logoTextColor, "#1f2937"),
      headingFontFamily: normalizeEnum(style.headingFontFamily, TEXT_FONTS, "roboto"),
      headingAlign: normalizeEnum(style.headingAlign, TEXT_ALIGNS, "center"),
      logoAlign: normalizeEnum(style.logoAlign, TEXT_ALIGNS, "center"),
      buttonBackgroundColor: normalizeColor(style.buttonBackgroundColor, "#2563eb"),
      blockSpacingPx: normalizeOptionalNumber(style.blockSpacingPx, { min: 0, max: 80, integer: true }),
      subtitleSpacingPx: normalizeOptionalNumber(style.subtitleSpacingPx, { min: 0, max: 80, integer: true }),
    };
  }
  return styles;
}

function normalizeOptionalNumber(value: unknown, options: { min: number; max: number; integer?: boolean }) {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;

  const normalized = Math.min(options.max, Math.max(options.min, value));
  return options.integer ? Math.round(normalized) : normalized;
}

function normalizeIndustrySubsector(value: unknown, industry: string) {
  const subsector = normalizeBeautySubsector(normalizeString(value, 80));
  if (!subsector) return "";
  if (industry !== BEAUTY_INDUSTRY || !isBeautySubsector(subsector)) {
    throw new MerchantInputValidationError("Le sous-secteur sélectionné n'est pas valide pour ce secteur.");
  }
  return subsector;
}

export function parseMerchantOnboardingInput(input: unknown): MerchantOnboardingInput {
  const payload = ensureObject(input);
  const industry = normalizeString(payload.industry, 80);

  return {
    companyName: normalizeString(payload.companyName, 120),
    industry,
    industrySubsector: normalizeIndustrySubsector(payload.industrySubsector, industry),
    restaurantType: normalizeString(payload.restaurantType, 80),
    city: normalizeString(payload.city, 80),
    contactName: normalizeString(payload.contactName, 120),
    phone: normalizeString(payload.phone, 40),
    restaurantEmail: normalizeEmail(payload.restaurantEmail, false),
    websiteUrl: normalizeUrl(payload.websiteUrl),
    appointmentUrl: normalizeOptionalHttpUrl(payload.appointmentUrl),
    address: normalizeString(payload.address, 200),
    defaultPrizeCost: normalizeNumber(payload.defaultPrizeCost, {
      min: 0,
      max: 100000,
      fallback: 0,
    }),
    preferredGoals: normalizeStringArray(payload.preferredGoals, 12, 80),
    diffusionSupport: normalizeStringArray(payload.diffusionSupport, 12, 80),
    googleReviewUrl: normalizeUrl(payload.googleReviewUrl),
    googlePlaceName: normalizeString(payload.googlePlaceName, 120),
    googlePlaceAddress: normalizeString(payload.googlePlaceAddress, 200),
    googlePlaceRating: normalizeOptionalNumber(payload.googlePlaceRating, { min: 0, max: 5 }),
    googlePlaceReviewCount: normalizeOptionalNumber(payload.googlePlaceReviewCount, { min: 0, max: 100000000, integer: true }),
    instagramUrl: normalizeUrl(normalizeInstagramAccountInput(typeof payload.instagramUrl === "string" ? payload.instagramUrl : "")),
    facebookUrl: normalizeUrl(payload.facebookUrl),
    tiktokUrl: normalizeUrl(payload.tiktokUrl),
    tripadvisorUrl: normalizeUrl(payload.tripadvisorUrl),
    customLinkUrl: normalizeUrl(payload.customLinkUrl),
    redemptionPin: normalizeRedemptionPin(payload.redemptionPin, "0000"),
  };
}

export function parseMerchantAccountSettingsInput(input: unknown): MerchantAccountSettingsInput {
  const payload = ensureObject(input);
  const industry = normalizeString(payload.industry, 80);

  return {
    companyName: normalizeString(payload.companyName, 120),
    industry,
    industrySubsector: normalizeIndustrySubsector(payload.industrySubsector, industry),
    restaurantType: normalizeString(payload.restaurantType, 80),
    city: normalizeString(payload.city, 80),
    address: normalizeString(payload.address, 200),
    contactName: normalizeString(payload.contactName, 120),
    phone: normalizeString(payload.phone, 40),
    restaurantEmail: normalizeEmail(payload.restaurantEmail, false),
    websiteUrl: normalizeUrl(payload.websiteUrl),
    appointmentUrl: normalizeOptionalHttpUrl(payload.appointmentUrl),
    googleReviewUrl: normalizeUrl(payload.googleReviewUrl),
    googlePlaceName: normalizeString(payload.googlePlaceName, 120),
    googlePlaceAddress: normalizeString(payload.googlePlaceAddress, 200),
    googlePlaceRating: normalizeOptionalNumber(payload.googlePlaceRating, { min: 0, max: 5 }),
    googlePlaceReviewCount: normalizeOptionalNumber(payload.googlePlaceReviewCount, { min: 0, max: 100000000, integer: true }),
    instagramUrl: normalizeUrl(normalizeInstagramAccountInput(typeof payload.instagramUrl === "string" ? payload.instagramUrl : "")),
    facebookUrl: normalizeUrl(payload.facebookUrl),
    tiktokUrl: normalizeUrl(payload.tiktokUrl),
    tripadvisorUrl: normalizeUrl(payload.tripadvisorUrl),
    customLinkUrl: normalizeUrl(payload.customLinkUrl),
    timeZone: normalizeEnum(payload.timeZone, MERCHANT_TIME_ZONES, "Europe/Paris"),
    defaultPrizeCost: normalizeNumber(payload.defaultPrizeCost, {
      min: 0,
      max: 100000,
      fallback: 0,
    }),
    redemptionPin: normalizeRedemptionPin(payload.redemptionPin),
    firstName: normalizeString(payload.firstName, 80),
    lastName: normalizeString(payload.lastName, 80),
    email: normalizeEmail(payload.email, true),
  };
}

export function parseCampaignSetupInput(input: unknown, merchantId: string): CampaignSetupInput {
  const payload = ensureObject(input);
  const presentation = ensureObject(payload.presentation);
  const canadianContest = payload.canadianContest == null ? null : ensureObject(payload.canadianContest);
  const logo = ensureObject(presentation.logo);
  const background = ensureObject(presentation.background);
  const heading = ensureObject(presentation.heading);
  const button = ensureObject(presentation.button);
  const layout = ensureObject(presentation.layout);
  const wheel = ensureObject(presentation.wheel);
  const poster = ensureObject(presentation.poster);
  const email = ensureObject(presentation.email);
  const rewardRules = ensureObject(payload.rewardRules);
  const invalidRule = Object.values(prizeRuleErrors(Object.fromEntries(
    ["availabilityDurationDays", "participationIntervalDays", "availableAfterHours"].flatMap((key) =>
      rewardRules[key] === undefined ? [] : [[key, rewardRules[key] === "" || rewardRules[key] === null ? NaN : Number(rewardRules[key])]]),
  )))[0];
  if (invalidRule) throw new MerchantInputValidationError(invalidRule);

  const actions = Array.isArray(payload.actions) ? payload.actions : [];
  const prizes = Array.isArray(payload.prizes) ? payload.prizes : [];
  const title = normalizeString(payload.title, 120);
  // Drafts are intentionally permissive: publication is the only operation
  // that requires a complete campaign configuration.
  const isActive = Boolean(payload.isActive);

  if (isActive && !title) {
    throw new MerchantInputValidationError("Le nom de l'animation est requis.");
  }

  if (isActive && !prizes.length) {
    throw new MerchantInputValidationError("Au moins une dotation est requise.");
  }

  const sanitizedPrizes = prizes.slice(0, 50).map((item, index) => {
    const prize = ensureObject(item);
    const label = normalizeString(prize.label, 120);
    const hasRemainingQuantity = Object.prototype.hasOwnProperty.call(prize, "remainingQuantity");
    const retailValue = prize.canadianRetailValueCents;
    if (retailValue != null && (typeof retailValue !== "number" || !Number.isSafeInteger(retailValue) || retailValue < 0)) {
      throw new MerchantInputValidationError(`La valeur marchande du lot ${index + 1} doit être un montant valide en dollars canadiens.`);
    }

    if (isActive && !label) {
      throw new MerchantInputValidationError(`Le libellé du lot ${index + 1} est requis.`);
    }

    return {
      id: normalizeString(prize.id, 120),
      label,
      canadianRetailValueCents: retailValue as number | null | undefined,
      totalQuantity: normalizeNullableInteger(prize.totalQuantity, 0, 1000000),
      expectedRemainingQuantity: prize.expectedRemainingQuantity === undefined ? undefined
        : normalizeNullableInteger(prize.expectedRemainingQuantity, 0, 1000000000),
      remainingQuantity: hasRemainingQuantity
        ? normalizeNullableInteger(prize.remainingQuantity, 0, 1000000000)
        : undefined,
      probability: normalizeNumber(prize.probability, {
        min: 0,
        max: 100,
        fallback: 0,
      }),
      estimatedUnitCost: normalizeNumber(prize.estimatedUnitCost, {
        min: 0,
        max: 100000,
        fallback: 0,
      }),
      estimatedUnitCostKnown: prize.estimatedUnitCostKnown === false || prize.estimatedUnitCost == null || prize.estimatedUnitCost === "" ? false : undefined,
      purchaseRequired: Boolean(prize.purchaseRequired),
      usageConditions: normalizeMultiline(prize.usageConditions, 1200),
      reusedFromPrizeId: normalizeString(prize.reusedFromPrizeId, 120) || undefined,
    };
  });

  const totalProbability = sanitizedPrizes.reduce((total, prize) => total + prize.probability, 0);
  if (isActive && totalProbability <= 0) {
    throw new MerchantInputValidationError("Ajoutez au moins un lot avec une chance de gain supérieure à 0 % avant de publier le jeu.");
  }
  if (isActive && sanitizedPrizes.some((prize) => prize.totalQuantity !== null && prize.totalQuantity <= 0)) {
    throw new MerchantInputValidationError("La quantité d’un lot doit être supérieure à 0 (ou illimitée).");
  }
  if (totalProbability > 100.0001) {
    throw new MerchantInputValidationError("Le total des probabilités ne peut pas dépasser 100 %.");
  }
  if (isActive && rewardRules.isWinningEveryTime && totalProbability < 99.9999) {
    throw new MerchantInputValidationError("Un jeu 100 % gagnant doit totaliser exactement 100 % de probabilités.");
  }

  const sanitizedActions = actions.slice(0, 12).map((item) => {
    const action = ensureObject(item);
    const kind = normalizeEnum(action.kind, ACTION_KINDS, "custom");
    const url = kind === "crm" ? "" : normalizeUrl(action.url);

    if (isActive && kind !== "crm" && !url) {
      throw new MerchantInputValidationError("Chaque action marketing doit contenir un lien valide.");
    }

    return {
      id: normalizeString(action.id, 120),
      kind,
      label: normalizeString(action.label, 120),
      url,
    };
  });

  const id = normalizeString(payload.id, 120) || undefined;
  const hasExplicitCreationMode = payload.creationMode === "wizard" || payload.creationMode === "editor";
  const creationMode = payload.creationMode === "wizard" ? "wizard" : "editor";
  // The classic editor never defines a marketing objective. Routes that only
  // update secondary settings omit creationMode and preserve the existing value.
  const hasExplicitGoalType = Object.prototype.hasOwnProperty.call(payload, "goalType");
  const goalType =
    creationMode === "wizard"
      ? id && hasExplicitGoalType && (payload.goalType === null || payload.goalType === "")
        ? null
        : normalizeEnum(payload.goalType, GOAL_TYPES, "review_prompt")
      : !hasExplicitCreationMode && id && typeof payload.goalType === "string" && GOAL_TYPES.has(payload.goalType as GoalType)
        ? (payload.goalType as GoalType)
        : null;
  // The dedicated capture toggle is authoritative when supplied. For older
  // campaigns, keep the legacy CRM/lead-capture behaviour so their player
  // flow does not silently change after this field is introduced.
  const emailCaptureEnabled =
    typeof payload.emailCaptureEnabled === "boolean"
      ? payload.emailCaptureEnabled
      : goalType === "lead_capture" || sanitizedActions.some((action) => action.kind === "crm");
  const templateId = normalizeEnum(layout.templateId, GAME_PAGE_TEMPLATE_IDS, DEFAULT_GAME_PAGE_TEMPLATE_ID);

  return {
    id,
    merchantId,
    canadianContest: canadianContest
      ? { contactEmail: normalizeEmail(canadianContest.contactEmail), timeZone: getCanadianContestTimeZone(canadianContest.timeZone) }
      : payload.canadianContest === null ? null : undefined,
    creationMode,
    title,
    subtitle: normalizeMultiline(payload.subtitle, 240),
    goalType,
    emailCaptureEnabled,
    googleClickRequired: typeof payload.googleClickRequired === "boolean" ? payload.googleClickRequired : undefined,
    googleClickAcceptanceId: normalizeString(payload.googleClickAcceptanceId, 120) || undefined,
    ctaLabel: normalizeString(payload.ctaLabel, 80),
    successMetric: normalizeString(payload.successMetric, 80),
    targetUrl: normalizeUrl(payload.targetUrl) || undefined,
    isActive,
    accent: {
      ink: normalizeColor(ensureObject(payload.accent).ink, "#1f2937"),
      paper: normalizeColor(ensureObject(payload.accent).paper, "#ffffff"),
      signal: normalizeColor(ensureObject(payload.accent).signal, "#f4c14a"),
    },
    gameType: normalizeEnum(payload.gameType, GAME_TYPES, "wheel"),
    logoMode: normalizeEnum(payload.logoMode, LOGO_MODES, "text"),
    logoText: normalizeString(payload.logoText, 120) || undefined,
    logoUrl: normalizeImageSource(payload.logoUrl) || undefined,
    presentation: {
      logo: {
        sizePercent: normalizeNumber(logo.sizePercent, {
          min: 10,
          max: 240,
          fallback: 100,
          integer: true,
        }),
        marginBottomPx: normalizeNumber(logo.marginBottomPx, {
          min: CAMPAIGN_SPACING_MIN_PX,
          max: CAMPAIGN_SPACING_MAX_PX,
          fallback: 20,
          integer: true,
        }),
        align: normalizeEnum(logo.align, TEXT_ALIGNS, "center"),
        textColor: normalizeColor(logo.textColor, normalizeColor(heading.textColor, "#1f2937")),
      },
      background: {
        mode: normalizeEnum(background.mode, CAMPAIGN_BACKGROUND_MODES, "color"),
        color: normalizeColor(background.color, "#ffffff"),
        imageUrl: normalizeImageSource(background.imageUrl) || undefined,
        gradient: background.mode === "gradient" ? normalizeBackgroundGradient(background.gradient) : undefined,
        darkenPercent: normalizeNumber(background.darkenPercent, {
          min: 0,
          max: 100,
          fallback: 0,
          integer: true,
        }),
      },
      heading: {
        textColor: normalizeColor(heading.textColor, "#1f2937"),
        fontSizePx: normalizeNumber(heading.fontSizePx, {
          min: 14,
          max: 96,
          fallback: 42,
          integer: true,
        }),
        fontFamily: normalizeEnum(heading.fontFamily, TEXT_FONTS, "roboto"),
        fontWeight: normalizeNumber(heading.fontWeight, {
          min: 300,
          max: 900,
          fallback: 500,
          integer: true,
        }),
        align: normalizeEnum(heading.align, TEXT_ALIGNS, "center"),
      },
      button: {
        backgroundColor: normalizeColor(button.backgroundColor, "#2f6df6"),
        textColor: normalizeColor(button.textColor, "#ffffff"),
        borderColor: normalizeColor(button.borderColor, "#2f6df6"),
        size: normalizeEnum(button.size, BUTTON_SIZES, "md"),
        textSizePx: normalizeNumber(button.textSizePx, {
          min: 10,
          max: 48,
          fallback: 24,
          integer: true,
        }),
        isBold: Boolean(button.isBold),
      },
      layout: {
        blockSpacingPx: normalizeNumber(layout.blockSpacingPx, {
          min: CAMPAIGN_SPACING_MIN_PX,
          max: CAMPAIGN_SPACING_MAX_PX,
          fallback: 40,
          integer: true,
        }),
        templateId,
        wheelTemplateStyles: normalizeWheelTemplateStyles(layout.wheelTemplateStyles),
        wheelSubtitle: normalizeMultiline(layout.wheelSubtitle, 240),
        scratchSubtitle: normalizeMultiline(layout.scratchSubtitle, 240),
        subtitleSpacingPx: normalizeNumber(layout.subtitleSpacingPx, {
          min: CAMPAIGN_SPACING_MIN_PX,
          max: CAMPAIGN_SPACING_MAX_PX,
          fallback: defaultWheelSubtitleSpacingForTemplate(templateId),
          integer: true,
        }),
      },
      wheel: {
        rimColor: normalizeColor(wheel.rimColor, "#bac0ca"),
        winColor: normalizeColor(wheel.winColor, "#f4c14a"),
        alternateWinColor: normalizeColor(wheel.alternateWinColor, "#eef2ff"),
        loseColor: normalizeColor(wheel.loseColor, "#1b2842"),
        alternateLoseColor: normalizeColor(wheel.alternateLoseColor, "#8795db"),
      },
      poster: {
        templateStyles: normalizePosterTemplateStyles(poster.templateStyles),
        backgroundMotifStyles: normalizePosterBackgroundMotifStyles(poster.backgroundMotifStyles),
        templateId: normalizeEnum(poster.templateId, POSTER_TEMPLATE_IDS, "classic-wheel"),
        logoSource:
          poster.logoSource === "wizard" || poster.logoSource === "poster"
            ? poster.logoSource
            : undefined,
        logoMode: normalizeEnum(poster.logoMode, LOGO_MODES, "text"),
        logoText: normalizeString(poster.logoText, 120) || undefined,
        logoUrl: normalizeImageSource(poster.logoUrl) || undefined,
        logoSizePercent: normalizeNumber(poster.logoSizePercent, {
          min: 10,
          max: 240,
          fallback: 100,
          integer: true,
        }),
        logoBottomMarginPx: normalizeNumber(poster.logoBottomMarginPx, {
          min: 0,
          max: 80,
          fallback: 10,
          integer: true,
        }),
        backgroundMode: normalizeEnum(poster.backgroundMode, BACKGROUND_MODES, "color"),
        backgroundMotif: normalizeEnum(poster.backgroundMotif, POSTER_BACKGROUND_MOTIFS, "plain"),
        backgroundColor: normalizeColor(poster.backgroundColor, "#ffffff"),
        backgroundImageUrl: normalizeImageSource(poster.backgroundImageUrl) || undefined,
        headline: normalizeMultiline(poster.headline, MAX_POSTER_HEADLINE_LENGTH),
        headlineTextColor: normalizeColor(poster.headlineTextColor, "#ffffff"),
        headlineFontSizePx: normalizeNumber(poster.headlineFontSizePx, {
          min: 14,
          max: 96,
          fallback: 42,
          integer: true,
        }),
        headlineFontFamily: normalizeEnum(poster.headlineFontFamily, TEXT_FONTS, "geogrotesque"),
        wheel: {
          rimColor: normalizeColor(ensureObject(poster.wheel).rimColor, "#f4c14a"),
          winColor: normalizeColor(ensureObject(poster.wheel).winColor, "#f4c14a"),
          alternateWinColor: normalizeColor(
            ensureObject(poster.wheel).alternateWinColor,
            "#eef2ff",
          ),
          loseColor: normalizeColor(ensureObject(poster.wheel).loseColor, "#1b2842"),
          alternateLoseColor: normalizeColor(
            ensureObject(poster.wheel).alternateLoseColor,
            "#8795db",
          ),
        },
        footerBackgroundColor: normalizeColor(poster.footerBackgroundColor, "transparent"),
      },
      email: {
        senderName: normalizeString(email.senderName, 120),
        replyTo: normalizeEmail(email.replyTo, false),
        subject: normalizeString(email.subject, 160),
        preheader: normalizeString(email.preheader, 160),
        headline: normalizeMultiline(email.headline, 240),
        body: normalizeMultiline(email.body, 4000),
        buttonLabel: normalizeString(email.buttonLabel, 80),
        footerNote: normalizeMultiline(email.footerNote, 600),
        accentColor: normalizeColor(email.accentColor, "#2f6df6"),
      },
    },
    actions: sanitizedActions,
    rewardRules: {
      rewardExpiryMinutes: normalizeNumber(rewardRules.rewardExpiryMinutes, {
        min: 0,
        max: 60 * 24 * 30,
        fallback: 20,
        integer: true,
      }),
      purchaseRequired: Boolean(rewardRules.purchaseRequired),
      availableAfterHours: normalizeNumber(rewardRules.availableAfterHours, {
        min: 0,
        max: 24 * 365,
        fallback: 0,
        integer: true,
      }),
      availabilityDurationDays: normalizeNumber(rewardRules.availabilityDurationDays, {
        min: 0,
        max: 365,
        fallback: 0,
        integer: true,
      }),
      participationIntervalDays: normalizeNumber(rewardRules.participationIntervalDays, {
        min: 1,
        max: 365,
        fallback: 1,
        integer: true,
      }),
      isWinningEveryTime: Boolean(rewardRules.isWinningEveryTime),
    },
    prizes: sanitizedPrizes,
  };
}

export function assertBackgroundUpload(file: File, label: string, category: string) {
  if (!label) {
    throw new Error("Le libellé est requis.");
  }

  if (label.length > 120) {
    throw new Error("Le libellé est trop long.");
  }

  if (category.length > 80) {
    throw new Error("La catégorie est trop longue.");
  }

  if (!ALLOWED_BACKGROUND_MIME_TYPES.has(file.type)) {
    throw new Error("Format d'image non pris en charge. Utilisez JPG, PNG ou WEBP.");
  }

  if (file.size <= 0 || file.size > 8 * 1024 * 1024) {
    throw new Error("Le fichier doit peser moins de 8 Mo.");
  }
}
