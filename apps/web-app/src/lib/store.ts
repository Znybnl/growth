import { PrizeStockConflict } from "@/lib/campaign-setup-errors";
import { GAME_MARKETING_NOTICE_VERSION } from "@/lib/game-marketing-notice";
import { countedMarketingClicks, countedScans, conversionRate, globalConversion, isMarketingClick, isPendingGain, effectiveRedemptionDate, marketingVolumes } from "@/lib/metric-rules";
import { normalizeMerchantSignupNames } from "@/lib/merchant-signup-contract";
import { hasLocalGoogleClickAcceptance } from "@/lib/google-click-acceptance";
import { buildDuplicatedGoogleClickSetting } from "@/lib/campaign-duplication";
import { selectGuaranteedPrize } from "@/lib/guaranteed-draw";
import {
  createDrawSessionInSupabase,
  createPreviewParticipationInSupabase,
  deleteCampaignForMerchantInSupabase,
  drawForLeadInSupabase,
  finalizeDrawSessionInSupabase,
  getSupabaseCampaignResults,
  getSupabaseResultsKpis,
  splitCampaignDataView,
  getSupabaseCampaignPerformance,
  getSupabaseCampaignSetupPerformance,
  getSupabaseMerchantCampaignLibrary,
  getSupabaseMerchantCampaignList,
  getSupabaseMerchantDashboard,
  findSupabaseMerchantLeadCampaign,
  getSupabaseMerchantLeads,
  getSupabaseMerchantRecentLeads,
  getSupabaseMerchantSupportOverview,
  findSupabaseMerchantLeadByRedemptionCode,
  findSupabasePublicRedemptionContextByCode,
  findSupabasePreviewRedemptionContextByCode,
  findSupabasePreviewRedemptionContextByLeadId,
  redeemSupabaseCashierLeadPrize,
  redeemSupabasePreviewParticipation,
  getSupabasePublicCampaign,
  toPublicCampaignFromPerformance,
  createPublicCampaignIdentity,
  deleteCampaignInSupabase,
  duplicateCampaignInSupabase,
  duplicateCampaignToMerchantInSupabase,
  markActionConfirmedInSupabase,
  mutateMerchantLeadPrizeInSupabase,
  recordEventInSupabase,
  resetPrizeStockInSupabase,
  toggleCampaignInSupabase,
  toggleCampaignForMerchantInSupabase,
  updatePrizeStockInSupabase,
  updateCampaignPosterSettingsInSupabase,
  updateCampaignVisualSupportsInSupabase,
  updateCampaignSetupInSupabase,
} from "@/lib/campaign-repository";
import { toPublicCampaignPresentation } from "@/lib/public-campaign";
import { getCanadianContestPublicationError, getCanadianPrizeValueCents, resolveCanadianContest, toPublicCanadianContest } from "@/lib/canadian-contest";
import {
  authenticateMerchantInSupabase,
  createMerchantAccountInSupabase,
  getSupabaseMerchantProfile,
  getSupabaseMerchantRedemptionPinStates,
  getSupabaseMerchantUser,
  getSupabaseMerchantUserByEmail,
  createSupabaseMerchantLocation,
  archiveSupabaseMerchantLocation,
  getSupabaseMerchantWorkspaceContext,
  updateMerchantAccountInSupabase,
  updateMerchantOnboardingInSupabase,
  verifySupabaseMerchantRedemptionPin,
} from "@/lib/merchant-account-repository";
import { assertDataBackendAvailable, getSupabaseAdmin } from "@/lib/supabase";
import { participationDates } from "@/lib/participation-metrics";
import { assertCampaignCanPublish } from "@/lib/campaign-compliance";
import { getMemorySupportLogs, logSupportEvent } from "@/lib/support-log";
import {
  createPosterSettingsDefaults,
  normalizePosterSettings,
  resolvePosterLogoSettings,
} from "@/lib/poster-utils";
import {
  DEFAULT_GAME_PAGE_TEMPLATE_ID,
  DEFAULT_WHEEL_HEADING_FONT_SIZE_PX,
  DEFAULT_WHEEL_SUBTITLE_SPACING_PX,
} from "@/lib/campaign-defaults";
import { cache } from "react";
import { defaultMerchantLogoText } from "@/lib/merchant-logo-text";
import { measureServerStage } from "@/lib/server-performance";
import {
  Campaign,
  CashierRedemptionContext,
  CampaignAction,
  CampaignDataView,
  CampaignEmailSettings,
  CampaignEvent,
  CampaignLibraryItem,
  CampaignListItem,
  CampaignPerformance,
  CampaignPresentation,
  CampaignBackgroundSettings,
  CampaignButtonSettings,
  CampaignHeadingSettings,
  CampaignLogoSettings,
  CampaignLayoutSettings,
  CampaignPosterSettings,
  CampaignVisualSupports,
  VisualSupportFormat,
  VisualSupportSettings,
  CampaignRewardRules,
  CampaignWheelSettings,
  CampaignSetupInput,
  CreateDrawSessionRequest,
  CreateDrawSessionResult,
  DrawSession,
  DrawRequest,
  DrawResultWithEmailContext,
  FinalizeDrawSessionRequest,
  Lead,
  Merchant,
  MerchantLocationAccess,
  MerchantWorkspace,
  MerchantAccountSettingsInput,
  MerchantDashboardData,
  MerchantLeadRow,
  MerchantSupportOverview,
  MerchantOnboardingInput,
  MerchantRedemptionPinState,
  MerchantSignInInput,
  MerchantSignUpInput,
  MerchantUser,
  Prize,
  PublicCampaign,
  PublicDrawResult,
  PublicRedemptionContext,
} from "@/lib/types";
import { createCampaignEmailDefaults, normalizeCampaignEmailSettings } from "@/lib/email-settings";
import { revalidateTag, unstable_cache } from "next/cache";
import { hashPassword, verifyPassword } from "@/lib/passwords";
import { decryptRedemptionPin, encryptRedemptionPin } from "@/lib/redemption-pin-crypto";

type Store = {
  merchants: Merchant[];
  users: MerchantUser[];
  campaigns: Campaign[];
  prizes: Prize[];
  leads: Lead[];
  previewLeads: Lead[];
  events: CampaignEvent[];
  drawSessions: DrawSession[];
};

type CampaignPresentationOverrides = {
  logo?: Partial<CampaignLogoSettings>;
  background?: Partial<CampaignBackgroundSettings>;
  heading?: Partial<CampaignHeadingSettings>;
  button?: Partial<CampaignButtonSettings>;
  layout?: Partial<CampaignLayoutSettings>;
  wheel?: Partial<CampaignWheelSettings>;
  poster?: Partial<CampaignPosterSettings>;
  email?: Partial<CampaignEmailSettings>;
};

function createPresentation(overrides?: CampaignPresentationOverrides): CampaignPresentation {
  const wheel = {
    rimColor: "#bac0ca",
    winColor: "#f4c14a",
    alternateWinColor: "#eef2ff",
    loseColor: "#1b2842",
    alternateLoseColor: "#8795db",
    ...overrides?.wheel,
  };

  return {
    logo: {
      sizePercent: 100,
      marginBottomPx: 20,
      align: "center",
      textColor: "#1f2937",
      ...overrides?.logo,
    },
    background: {
      mode: "color",
      color: "#ffffff",
      imageUrl: undefined,
      ...overrides?.background,
    },
    heading: {
      textColor: "#1f2937",
      fontSizePx: DEFAULT_WHEEL_HEADING_FONT_SIZE_PX,
      fontFamily: "roboto",
      fontWeight: 600,
      align: "center",
      ...overrides?.heading,
    },
    button: {
      backgroundColor: "#1f2937",
      textColor: "#ffffff",
      borderColor: "#2f6df6",
      size: "md",
      textSizePx: 24,
      isBold: true,
      ...overrides?.button,
    },
    layout: {
      blockSpacingPx: 50,
      templateId: DEFAULT_GAME_PAGE_TEMPLATE_ID,
      subtitleSpacingPx: DEFAULT_WHEEL_SUBTITLE_SPACING_PX,
      ...overrides?.layout,
    },
    wheel: {
      ...wheel,
    },
    poster: {
      logoUrl: undefined,
      logoSizePercent: 100,
      logoBottomMarginPx: 10,
      backgroundImageUrl: "",
      headline: "Scannez, jouez, récupérez votre cadeau !",
      headlineTextColor: "#ffffff",
      headlineFontSizePx: 42,
      headlineFontFamily: "roboto",
      wheel,
      footerBackgroundColor: "#8d9ae8",
      ...overrides?.poster,
    },
    email: normalizeCampaignEmailSettings(overrides?.email, createCampaignEmailDefaults(merchantSeed)),
  };
}

function createRewardRules(
  overrides?: Partial<CampaignRewardRules>,
): CampaignRewardRules {
  return {
    rewardExpiryMinutes: 20,
    purchaseRequired: false,
    availableAfterHours: 0,
    availabilityDurationDays: 0,
    participationIntervalDays: 1,
    isWinningEveryTime: false,
    ...overrides,
  };
}

function createAction(id: string, label: string, url: string, kind: CampaignAction["kind"]) {
  return { id, label, url, kind };
}

const merchantSeed: Merchant = {
  id: "merchant-maison-sora",
  workspaceId: "workspace-merchant-maison-sora",
  locationCode: "SORA-PAR",
  locationStatus: "active",
  companyName: "Maison Sora",
  logoText: "Maison Sora",
  logoUrl: undefined,
  industry: "Mode et maison",
  restaurantType: "Brasserie",
  city: "Paris Marais",
  address: "12 rue du Marais, 75004 Paris",
  contactName: "Pierre-Henri Brunelle",
  phone: "01 40 00 00 00",
  restaurantEmail: "contact@maisonsora.fr",
  websiteUrl: "https://maisonsora.fr",
  appointmentUrl: "",
  onboardingCompleted: true,
  preferredGoals: ["Avis Google", "Collecte CRM"],
  diffusionSupport: ["QR code vitrine et comptoir", "Script équipe magasin"],
  googleReviewUrl: "https://g.page/r/CampaignReview",
  instagramUrl: "https://instagram.com/maisonsora",
  facebookUrl: "https://facebook.com/maisonsora",
  tiktokUrl: "https://tiktok.com/@maisonsora",
  tripadvisorUrl: "https://tripadvisor.com/",
  customLinkUrl: "",
  defaultPrizeCost: 3.4,
  createdAt: "2026-06-01T08:00:00.000Z",
};

const memoryRedemptionPinHashes = new Map<string, string>([
  [merchantSeed.id, hashPassword("2468")],
]);
const memoryRedemptionPinEncrypted = new Map<string, string>();

const userSeed: MerchantUser[] = [
  {
    id: "user-maison-sora-admin",
    merchantId: merchantSeed.id,
    workspaceId: merchantSeed.workspaceId,
    role: "owner",
    firstName: "Pierre-Henri",
    lastName: "Brunelle",
    email: "camille@maisonsora.fr",
    password: "demo1234",
    createdAt: "2026-06-01T08:00:00.000Z",
  },
];

const campaignSeed: Campaign[] = [
  {
    id: "camp-sora-review",
    merchantId: merchantSeed.id,
    title: "Ticket vitrine · avis authentiques",
    subtitle: "Partagez votre expérience puis découvrez instantanément votre lot.",
    goalType: "review_prompt",
    emailCaptureEnabled: false,
    ctaLabel: "Je participe",
    successMetric: "Clics vers avis",
    targetUrl: merchantSeed.googleReviewUrl,
    isActive: true,
    createdAt: "2026-06-03T10:00:00.000Z",
    accent: {
      ink: "#121317",
      paper: "#f3eee6",
      signal: "#f5b93d",
    },
    gameType: "scratch",
    logoMode: "text",
    logoText: merchantSeed.companyName,
    logoUrl: undefined,
    presentation: createPresentation({
      background: { color: "#121317" },
      button: {
        backgroundColor: "#8d9ae8",
        textColor: "#ffffff",
        borderColor: "#f5b93d",
        textSizePx: 24,
      },
      layout: {
        blockSpacingPx: 30,
      },
    }),
    actions: [
      createAction(
        "action-google-1",
        "Partager mon expérience sur Google",
        merchantSeed.googleReviewUrl ?? "",
        "google",
      ),
    ],
    rewardRules: createRewardRules({
      rewardExpiryMinutes: 18,
      availabilityDurationDays: 0,
    }),
  },
  {
    id: "camp-sora-social",
    merchantId: merchantSeed.id,
    title: "Summer drop · traction Instagram",
    subtitle: "Découvrez nos réseaux puis tentez votre chance en sortie de caisse.",
    goalType: "social_follow",
    emailCaptureEnabled: false,
    ctaLabel: "Je participe",
    successMetric: "Clics sociaux",
    targetUrl: merchantSeed.instagramUrl,
    isActive: true,
    createdAt: "2026-06-06T09:00:00.000Z",
    accent: {
      ink: "#1e2231",
      paper: "#edf1ff",
      signal: "#8d9ae8",
    },
    gameType: "wheel",
    logoMode: "text",
    logoText: merchantSeed.companyName,
    logoUrl: undefined,
    presentation: createPresentation({
      background: { color: "#1e2231" },
      button: {
        backgroundColor: "#8d9ae8",
        textColor: "#ffffff",
        borderColor: "#8d9ae8",
        textSizePx: 24,
      },
      layout: {
        blockSpacingPx: 30,
      },
      wheel: {
        rimColor: "#f4c14a",
        winColor: "#f4c14a",
        alternateWinColor: "#f3f0ff",
      },
    }),
    actions: [
      createAction(
        "action-instagram-1",
        "Découvrir notre Instagram",
        merchantSeed.instagramUrl ?? "",
        "instagram",
      ),
      createAction(
        "action-facebook-1",
        "Voir notre Facebook",
        "https://facebook.com/maisonsora",
        "facebook",
      ),
    ],
    rewardRules: createRewardRules({
      rewardExpiryMinutes: 25,
      availableAfterHours: 24,
      availabilityDurationDays: 14,
    }),
  },
  {
    id: "camp-sora-leads",
    merchantId: merchantSeed.id,
    title: "Collectors club · base CRM locale",
    subtitle: "Laissez vos coordonnées et gagnez un avantage à utiliser plus tard en boutique.",
    goalType: "lead_capture",
    emailCaptureEnabled: true,
    ctaLabel: "Je participe",
    successMetric: "Nouveaux contacts opt-in",
    isActive: false,
    createdAt: "2026-06-07T10:00:00.000Z",
    accent: {
      ink: "#171210",
      paper: "#fff3e3",
      signal: "#ff7f50",
    },
    gameType: "scratch",
    logoMode: "text",
    logoText: merchantSeed.companyName,
    logoUrl: undefined,
    presentation: createPresentation({
      background: { color: "#171210" },
      button: {
        backgroundColor: "#ff7f50",
        textColor: "#ffffff",
        borderColor: "#ff7f50",
        textSizePx: 24,
      },
      layout: {
        blockSpacingPx: 30,
      },
    }),
    actions: [],
    rewardRules: createRewardRules({
      rewardExpiryMinutes: 15,
      purchaseRequired: true,
      isWinningEveryTime: true,
    }),
  },
];

const prizeSeed: Prize[] = [
  {
    id: "prize-review-1",
    campaignId: "camp-sora-review",
    label: "Café signature offert",
    totalQuantity: 50,
    remainingQuantity: 37,
    probability: 32,
    estimatedUnitCost: 1.9,
    purchaseRequired: false,
  },
  {
    id: "prize-review-2",
    campaignId: "camp-sora-review",
    label: "Mini dessert du jour",
    totalQuantity: 24,
    remainingQuantity: 17,
    probability: 14,
    estimatedUnitCost: 2.8,
    purchaseRequired: false,
  },
  {
    id: "prize-review-3",
    campaignId: "camp-sora-review",
    label: "Brunch upgrade",
    totalQuantity: null,
    remainingQuantity: null,
    probability: 54,
    estimatedUnitCost: 7.5,
    purchaseRequired: false,
  },
  {
    id: "prize-social-1",
    campaignId: "camp-sora-social",
    label: "Cookie atelier",
    totalQuantity: 60,
    remainingQuantity: 48,
    probability: 28,
    estimatedUnitCost: 1.5,
    purchaseRequired: false,
  },
  {
    id: "prize-social-2",
    campaignId: "camp-sora-social",
    label: "Bon retour 10%",
    totalQuantity: 80,
    remainingQuantity: 61,
    probability: 25,
    estimatedUnitCost: 2,
    purchaseRequired: false,
  },
  {
    id: "prize-leads-1",
    campaignId: "camp-sora-leads",
    label: "Tote bag capsule",
    totalQuantity: null,
    remainingQuantity: null,
    probability: 100,
    estimatedUnitCost: 5.8,
    purchaseRequired: false,
  },
];

const leadSeed: Lead[] = [
  {
    id: "lead-001",
    campaignId: "camp-sora-review",
    firstName: "Léa",
    email: "lea@example.com",
    marketingConsent: true,
    consentTimestamp: "2026-06-08T08:32:00.000Z",
    prizeId: "prize-review-1",
    status: "redeemed",
    createdAt: "2026-06-08T08:32:00.000Z",
    actionConfirmed: true,
    redemptionCode: "OK-4012",
    rewardAvailableAt: "2026-06-08T08:32:00.000Z",
    rewardExpiresAt: "2026-06-08T08:50:00.000Z",
  },
  {
    id: "lead-002",
    campaignId: "camp-sora-review",
    firstName: "Noé",
    email: "noe@example.com",
    marketingConsent: true,
    consentTimestamp: "2026-06-09T10:10:00.000Z",
    status: "lost",
    createdAt: "2026-06-09T10:10:00.000Z",
    actionConfirmed: false,
  },
  {
    id: "lead-003",
    campaignId: "camp-sora-social",
    firstName: "Inès",
    email: "ines@example.com",
    marketingConsent: true,
    consentTimestamp: "2026-06-10T12:05:00.000Z",
    prizeId: "prize-social-2",
    status: "claimed",
    createdAt: "2026-06-10T12:05:00.000Z",
    actionConfirmed: true,
    redemptionCode: "OK-5099",
    rewardAvailableAt: "2026-06-11T12:05:00.000Z",
    rewardExpiresAt: "2026-06-25T12:05:00.000Z",
  },
  {
    id: "lead-004",
    campaignId: "camp-sora-social",
    firstName: "Maya",
    email: "maya@example.com",
    marketingConsent: true,
    consentTimestamp: "2026-06-10T14:18:00.000Z",
    status: "lost",
    createdAt: "2026-06-10T14:18:00.000Z",
    actionConfirmed: true,
  },
];

const eventSeed: CampaignEvent[] = [
  { id: "evt-001", campaignId: "camp-sora-review", eventType: "scan", createdAt: "2026-06-08T08:30:00.000Z" },
  { id: "evt-002", campaignId: "camp-sora-review", eventType: "form_started", createdAt: "2026-06-08T08:31:00.000Z" },
  { id: "evt-003", campaignId: "camp-sora-review", leadId: "lead-001", eventType: "lead_created", createdAt: "2026-06-08T08:32:00.000Z" },
  { id: "evt-004", campaignId: "camp-sora-review", leadId: "lead-001", eventType: "review_clicked", createdAt: "2026-06-08T08:32:10.000Z" },
  { id: "evt-005", campaignId: "camp-sora-review", leadId: "lead-001", eventType: "review_confirmed", createdAt: "2026-06-08T08:32:34.000Z" },
  { id: "evt-006", campaignId: "camp-sora-review", leadId: "lead-001", eventType: "game_played", createdAt: "2026-06-08T08:32:36.000Z" },
  { id: "evt-007", campaignId: "camp-sora-review", leadId: "lead-001", eventType: "prize_won", createdAt: "2026-06-08T08:32:36.000Z" },
  { id: "evt-008", campaignId: "camp-sora-review", leadId: "lead-001", eventType: "prize_redeemed", createdAt: "2026-06-08T08:37:00.000Z" },
  { id: "evt-009", campaignId: "camp-sora-review", eventType: "scan", createdAt: "2026-06-09T10:08:00.000Z" },
  { id: "evt-010", campaignId: "camp-sora-review", leadId: "lead-002", eventType: "lead_created", createdAt: "2026-06-09T10:10:00.000Z" },
  { id: "evt-011", campaignId: "camp-sora-review", leadId: "lead-002", eventType: "game_played", createdAt: "2026-06-09T10:10:24.000Z" },
  { id: "evt-012", campaignId: "camp-sora-social", eventType: "scan", createdAt: "2026-06-10T12:03:00.000Z" },
  { id: "evt-013", campaignId: "camp-sora-social", leadId: "lead-003", eventType: "lead_created", createdAt: "2026-06-10T12:05:00.000Z" },
  { id: "evt-014", campaignId: "camp-sora-social", leadId: "lead-003", eventType: "social_clicked", createdAt: "2026-06-10T12:05:12.000Z" },
  { id: "evt-015", campaignId: "camp-sora-social", leadId: "lead-003", eventType: "game_played", createdAt: "2026-06-10T12:05:20.000Z" },
  { id: "evt-016", campaignId: "camp-sora-social", leadId: "lead-003", eventType: "prize_won", createdAt: "2026-06-10T12:05:20.000Z" },
  { id: "evt-017", campaignId: "camp-sora-social", eventType: "scan", createdAt: "2026-06-10T14:15:00.000Z" },
  { id: "evt-018", campaignId: "camp-sora-social", leadId: "lead-004", eventType: "lead_created", createdAt: "2026-06-10T14:18:00.000Z" },
  { id: "evt-019", campaignId: "camp-sora-social", leadId: "lead-004", eventType: "social_clicked", createdAt: "2026-06-10T14:18:10.000Z" },
  { id: "evt-020", campaignId: "camp-sora-social", leadId: "lead-004", eventType: "game_played", createdAt: "2026-06-10T14:18:20.000Z" },
];

function createSeededStore(): Store {
  return {
    merchants: [merchantSeed],
    users: userSeed,
    campaigns: campaignSeed,
    prizes: prizeSeed,
    leads: leadSeed,
    previewLeads: [],
    events: eventSeed,
    drawSessions: [],
  };
}

declare global {
  var __retailActivationStore: Store | undefined;
}

function normalizeCampaign(rawCampaign: Campaign | (Partial<Campaign> & Record<string, unknown>)): Campaign {
  const fallback =
    campaignSeed.find((campaign) => campaign.id === rawCampaign.id) ?? campaignSeed[0];
  const goalType = rawCampaign.goalType !== undefined ? rawCampaign.goalType : fallback.goalType;
  const targetUrl =
    typeof rawCampaign.targetUrl === "string" && rawCampaign.targetUrl.length > 0
      ? rawCampaign.targetUrl
      : goalType === "review_prompt"
        ? merchantSeed.googleReviewUrl
        : merchantSeed.instagramUrl;
  const presentation = rawCampaign.presentation ?? fallback.presentation;
  const wheel = {
    rimColor: presentation.wheel?.rimColor ?? "#f4c14a",
    winColor: presentation.wheel?.winColor ?? "#f4c14a",
    alternateWinColor: presentation.wheel?.alternateWinColor ?? "#eef2ff",
    loseColor: presentation.wheel?.loseColor ?? "#1b2842",
    alternateLoseColor: presentation.wheel?.alternateLoseColor ?? "#8795db",
  };

  return {
    id: rawCampaign.id ?? fallback.id,
    merchantId: rawCampaign.merchantId ?? merchantSeed.id,
    title: rawCampaign.title ?? fallback.title,
    subtitle: rawCampaign.subtitle ?? fallback.subtitle,
    goalType,
    googleClickRequired: rawCampaign.googleClickRequired === true,
    googleClickAcceptanceId: rawCampaign.googleClickAcceptanceId,
    emailCaptureEnabled:
      typeof rawCampaign.emailCaptureEnabled === "boolean"
        ? rawCampaign.emailCaptureEnabled
        : goalType === "lead_capture" || (rawCampaign.actions ?? []).some((action) => action.kind === "crm"),
    ctaLabel: rawCampaign.ctaLabel ?? fallback.ctaLabel,
    successMetric: rawCampaign.successMetric ?? fallback.successMetric,
    targetUrl,
    isActive: rawCampaign.isActive ?? fallback.isActive,
    createdAt: rawCampaign.createdAt ?? fallback.createdAt,
    accent: rawCampaign.accent ?? fallback.accent,
    gameType: rawCampaign.gameType ?? fallback.gameType,
    logoMode: rawCampaign.logoMode ?? fallback.logoMode ?? "text",
    logoText:
      typeof rawCampaign.logoText === "string" && rawCampaign.logoText.trim()
        ? rawCampaign.logoText
        : fallback.logoText ?? merchantSeed.companyName,
    logoUrl: rawCampaign.logoUrl,
    presentation: {
      ...presentation,
      wheel,
      button: {
        ...presentation.button,
        isBold: presentation.button.isBold ?? true,
      },
      poster: resolvePosterLogoSettings(
        normalizePosterSettings(
          presentation.poster,
          createPosterSettingsDefaults({
          logoMode: rawCampaign.logoMode ?? fallback.logoMode ?? "text",
          logoText:
            typeof rawCampaign.logoText === "string" && rawCampaign.logoText.trim()
              ? rawCampaign.logoText
              : fallback.logoText ?? merchantSeed.companyName,
          logoUrl: rawCampaign.logoUrl,
          logoSizePercent: presentation.logo?.sizePercent ?? 100,
          logoBottomMarginPx: presentation.logo?.marginBottomPx ?? 10,
          backgroundMode: presentation.background?.mode === "image" ? "image" : "color",
          backgroundColor: presentation.background?.color ?? "#ffffff",
          backgroundImageUrl: presentation.background?.imageUrl ?? "",
          headline: rawCampaign.subtitle ?? fallback.subtitle,
          headlineTextColor: presentation.heading?.textColor ?? "#ffffff",
          headlineFontSizePx: presentation.heading?.fontSizePx ?? DEFAULT_WHEEL_HEADING_FONT_SIZE_PX,
          headlineFontFamily: presentation.poster?.headlineFontFamily ?? "geogrotesque",
          wheel,
          footerBackgroundColor: rawCampaign.accent?.signal ?? fallback.accent.signal,
          }),
        ),
        {
          logoMode: rawCampaign.logoMode ?? fallback.logoMode ?? "text",
          logoText:
            typeof rawCampaign.logoText === "string" && rawCampaign.logoText.trim()
              ? rawCampaign.logoText
              : fallback.logoText ?? merchantSeed.companyName,
          logoUrl: rawCampaign.logoUrl,
          logoSizePercent: presentation.logo?.sizePercent ?? 100,
          logoBottomMarginPx: presentation.logo?.marginBottomPx ?? 10,
        },
      ),
      email: normalizeCampaignEmailSettings(
        presentation.email,
        createCampaignEmailDefaults(merchantSeed),
      ),
    },
    actions:
      rawCampaign.actions ??
      (targetUrl
        ? [
            createAction(
              `action-${rawCampaign.id ?? fallback.id}-1`,
              goalType === "review_prompt"
                ? "Partager mon expérience sur Google"
                : "Découvrir notre univers",
              targetUrl,
              goalType === "review_prompt" ? "google" : "instagram",
            ),
          ]
        : []),
    rewardRules:
      rawCampaign.rewardRules ??
      createRewardRules({
        rewardExpiryMinutes:
          typeof (rawCampaign as { rewardExpiryMinutes?: unknown }).rewardExpiryMinutes ===
          "number"
            ? ((rawCampaign as { rewardExpiryMinutes: number }).rewardExpiryMinutes ?? 20)
            : fallback.rewardRules.rewardExpiryMinutes,
      }),
  };
}

function normalizeStore(rawStore: Store): Store {
  return {
    merchants: rawStore.merchants?.length ? rawStore.merchants : [merchantSeed],
    users: rawStore.users?.length ? rawStore.users : userSeed,
    campaigns: (rawStore.campaigns ?? campaignSeed).map((campaign) => normalizeCampaign(campaign)),
    prizes: (rawStore.prizes ?? prizeSeed).map((prize) => ({
      ...prize,
      totalQuantity: prize.totalQuantity ?? null,
      remainingQuantity: prize.remainingQuantity === undefined ? prize.totalQuantity ?? null : prize.remainingQuantity,
    })),
    leads: rawStore.leads ?? [],
    previewLeads: rawStore.previewLeads ?? [],
    events: rawStore.events ?? [],
    drawSessions: rawStore.drawSessions ?? [],
  };
}

const store = normalizeStore(globalThis.__retailActivationStore ?? createSeededStore());
globalThis.__retailActivationStore = store;

function getDataBackend(operation: string) {
  return assertDataBackendAvailable(operation);
}

async function resolveMerchantForSupabase(
  merchantId: string,
  fallbackMerchant?: Merchant,
): Promise<Merchant> {
  if (fallbackMerchant?.id === merchantId) {
    return fallbackMerchant;
  }

  const merchant = await getSupabaseMerchantProfile(merchantId);

  if (!merchant) {
    throw new Error("Marchand introuvable");
  }

  return merchant;
}

async function resolveCampaignMerchantForSupabase(
  campaignId: string,
  fallbackMerchant?: Merchant,
): Promise<Merchant> {
  const performance = await getSupabaseCampaignPerformance(campaignId, fallbackMerchant);

  if (!performance) {
    throw new Error("Campagne introuvable");
  }

  return performance.merchant;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function getCampaign(id: string) {
  return store.campaigns.find((campaign) => campaign.id === id);
}

function getMerchant(id: string) {
  return store.merchants.find((merchant) => merchant.id === id);
}

function getUser(id: string) {
  return store.users.find((user) => user.id === id);
}

function getUserByEmail(email: string) {
  return store.users.find((user) => user.email === email.trim().toLowerCase());
}

function getCampaignPrizes(campaignId: string) {
  return store.prizes.filter((prize) => prize.campaignId === campaignId);
}

function toLeadRow(lead: Lead): MerchantLeadRow {
  const campaign = getCampaign(lead.campaignId);
  const prize = store.prizes.find((item) => item.id === lead.prizeId);
  const normalizedStatus = !lead.prizeId && lead.status === "claimed" ? "lost" : lead.status;

  return {
    ...lead,
    status: normalizedStatus,
    campaignTitle: campaign?.title ?? "Campagne",
    goalType: campaign?.goalType ?? "lead_capture",
    prizeLabel: lead.contactPending ? "" : lead.prizeId ? prize?.label ?? "Lot inconnu" : "Perdu",
    prizeUsageConditions: lead.prizeId ? prize?.usageConditions : undefined,
    emailDeliveryStatus: undefined,
    emailSentAt: undefined,
    emailDeliveredAt: undefined,
    emailErrorMessage: undefined,
  };
}

function toPublicCampaign(campaign: Campaign, actions = campaign.actions): PublicCampaign {
  const merchant = getMerchant(campaign.merchantId);

  if (!merchant) {
    throw new Error("Marchand introuvable");
  }

  const canadianContest = toPublicCanadianContest(campaign.canadianContest, merchant, campaign.publishedAt);
  return {
    id: campaign.id,
    title: campaign.title,
    subtitle: campaign.subtitle,
    goalType: campaign.goalType,
    emailCaptureEnabled: campaign.emailCaptureEnabled,
    googleClickRequired: campaign.googleClickRequired === true,
    gameType: campaign.gameType,
    ctaLabel: campaign.ctaLabel,
    targetUrl: campaign.targetUrl,
    merchantName: merchant.companyName,
    merchantLogoText: merchant.logoText,
    logoMode: campaign.logoMode ?? "text",
    logoText: campaign.logoText ?? merchant.companyName,
    logoUrl: campaign.logoUrl,
    accent: campaign.accent,
    canadianContest,
    prizes: getCampaignPrizes(campaign.id).map((prize) => ({
      id: prize.id,
      label: prize.label,
      totalQuantity: prize.totalQuantity,
      remainingQuantity: prize.remainingQuantity,
      probability: prize.probability,
      purchaseRequired: prize.purchaseRequired,
      canadianRetailValueCents: canadianContest ? prize.canadianRetailValueCents : undefined,
    })),
    presentation: toPublicCampaignPresentation(campaign.presentation),
    actions,
    rewardRules: campaign.rewardRules,
  };
}

function generateId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function recordEventInMemory(
  campaignId: string,
  eventType: CampaignEvent["eventType"],
  leadId?: string,
  metadata?: CampaignEvent["metadata"],
) {
  const event: CampaignEvent = {
    id: generateId("evt"),
    campaignId,
    leadId,
    eventType,
    metadata,
    createdAt: new Date().toISOString(),
  };

  store.events.push(event);

  return clone(event);
}

function computeKpis(campaign: Campaign) {
  const prizes = getCampaignPrizes(campaign.id);
  const leads = store.leads.filter((lead) => lead.campaignId === campaign.id);
  const events = store.events.filter((event) => event.campaignId === campaign.id);
  const scans = countedScans(events).length;
  const actions = countedMarketingClicks(events).length;
  const games = participationDates(leads, events).length;
  const wins = leads.filter((lead) => Boolean(lead.prizeId)).length;
  const redeemed = leads.filter((lead) => lead.status === "redeemed").length;
  const estimatedSpend = leads.reduce((total, lead) => {
    const prize = prizes.find((item) => item.id === lead.prizeId);
    return total + (prize ? prize.estimatedUnitCost : 0);
  }, 0);

  return {
    scans,
    contacts: leads.length,
    optIns: leads.filter((lead) => lead.marketingConsent).length,
    leads: leads.length,
    actions,
    games,
    wins,
    redeemed,
    conversionRate: conversionRate(games, scans),
    redemptionRate: wins ? Math.round((redeemed / wins) * 100) : 0,
    estimatedSpend: Number(estimatedSpend.toFixed(2)),
    costPerLead: leads.length ? Number((estimatedSpend / leads.length).toFixed(2)) : 0,
    costPerRedeemed: redeemed ? Number((estimatedSpend / redeemed).toFixed(2)) : 0,
  };
}

function buildPerformance(campaign: Campaign): CampaignPerformance {
  const merchant = getMerchant(campaign.merchantId);

  if (!merchant) {
    throw new Error("Marchand introuvable");
  }

  return {
    campaign: clone(campaign),
    merchant: clone(merchant),
    prizes: clone(getCampaignPrizes(campaign.id)),
    kpis: computeKpis(campaign),
  };
}

function isPrizeAvailable(prize: Prize) {
  return prize.remainingQuantity === null || prize.remainingQuantity > 0;
}

function decrementPrize(prize: Prize) {
  if (prize.remainingQuantity === null) {
    return;
  }

  prize.remainingQuantity -= 1;
}

function incrementPrize(prize: Prize) {
  if (prize.remainingQuantity === null) {
    return;
  }

  prize.remainingQuantity += 1;
}

function choosePrize(campaign: Campaign, prizes: Prize[]) {
  if (campaign.rewardRules.isWinningEveryTime) {
    const prize = selectGuaranteedPrize(prizes);
    decrementPrize(prize);
    return prize;
  }
  const available = prizes.filter(isPrizeAvailable);

  if (!available.length) {
    return null;
  }

  const roll = Math.random() * 100;
  let cursor = 0;

  for (const prize of available) {
    cursor += prize.probability;

    if (roll <= cursor) {
      decrementPrize(prize);
      return prize;
    }
  }

  return null;
}

function expireDrawSessionsFromMemory() {
  const now = Date.now();

  for (const session of store.drawSessions) {
    if (session.status !== "pending" || new Date(session.expiresAt).getTime() > now) {
      continue;
    }

    session.status = "expired";

    if (session.prizeId) {
      const prize = store.prizes.find((item) => item.id === session.prizeId);

      if (prize) {
        incrementPrize(prize);
      }
    }
  }
}

function buildLeadFromSession(
  campaign: Campaign,
  session: DrawSession,
  input: FinalizeDrawSessionRequest,
): Lead {
  const now = new Date();
  const lead: Lead = {
    id: generateId("lead"),
    campaignId: campaign.id,
    firstName: input.firstName.trim(),
    email: input.email.trim().toLowerCase(),
    marketingConsent: input.marketingConsent === true,
    consentTimestamp: input.marketingConsent === true ? now.toISOString() : undefined,
    status: "lost",
    createdAt: now.toISOString(),
    actionConfirmed: false,
  };

  if (!session.prizeId) {
    return lead;
  }

  const availableAt = new Date(
    now.getTime() + campaign.rewardRules.availableAfterHours * 60 * 60 * 1000,
  );
  const withdrawalDurationMs =
    Math.max(1, campaign.rewardRules.availabilityDurationDays) * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(availableAt.getTime() + withdrawalDurationMs);

  lead.prizeId = session.prizeId;
  lead.status = "claimed";
  lead.redemptionCode = `OK-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  lead.rewardAvailableAt = availableAt.toISOString();
  lead.rewardExpiresAt = expiresAt.toISOString();

  return lead;
}

function getMerchantProfileFromMemory(merchantId = merchantSeed.id) {
  const merchant = getMerchant(merchantId);

  if (!merchant) {
    throw new Error("Marchand introuvable");
  }

  const result = clone(merchant);
  result.redemptionPinConfigured = memoryRedemptionPinHashes.has(merchantId);
  return result;
}

function getMerchantUserFromMemory(userId: string) {
  const user = getUser(userId);

  return user ? clone(user) : null;
}

function getMerchantUserByEmailFromMemory(email: string) {
  const user = getUserByEmail(email);

  return user ? clone(user) : null;
}

function createMerchantAccountInMemory(input: MerchantSignUpInput) {
  const email = input.email.trim().toLowerCase();

  if (getUserByEmail(email)) {
    throw new Error("Un compte existe déjà avec cette adresse e-mail.");
  }

  const merchantId = generateId("merchant");
  const userId = generateId("user");
  const { firstName, lastName } = normalizeMerchantSignupNames(input);
  const companyName = input.companyName.trim();
  const city = input.city.trim();
  const phone = (input.phone ?? "").trim();

  const merchant: Merchant = {
    id: merchantId,
    companyName,
    logoText: defaultMerchantLogoText(companyName),
    logoUrl: undefined,
    industry: "",
    restaurantType: "Brasserie",
    city,
    address: "",
    contactName: `${firstName} ${lastName}`.trim(),
    phone,
    restaurantEmail: "",
    websiteUrl: "",
    appointmentUrl: "",
    onboardingCompleted: false,
    preferredGoals: [],
    diffusionSupport: [],
    googleReviewUrl: "",
    instagramUrl: "",
    facebookUrl: "",
    tiktokUrl: "",
    tripadvisorUrl: "",
    customLinkUrl: "",
    defaultPrizeCost: 3,
    createdAt: new Date().toISOString(),
  };

  const user: MerchantUser = {
    id: userId,
    merchantId,
    firstName,
    lastName,
    email,
    password: input.password,
    createdAt: new Date().toISOString(),
  };

  store.merchants.unshift(merchant);
  store.users.unshift(user);
  memoryRedemptionPinHashes.set(merchantId, hashPassword("0000"));
  memoryRedemptionPinEncrypted.set(merchantId, encryptRedemptionPin("0000"));

  return {
    user: clone(user),
    merchant: clone(merchant),
  };
}

function authenticateMerchantInMemory(input: MerchantSignInInput) {
  const user = getUserByEmail(input.email);

  if (!user || user.password !== input.password) {
    throw new Error("Identifiants invalides.");
  }

  const merchant = getMerchant(user.merchantId);

  if (!merchant) {
    throw new Error("Marchand introuvable.");
  }

  return {
    user: clone(user),
    merchant: clone(merchant),
  };
}

function updateMerchantOnboardingInMemory(userId: string, input: MerchantOnboardingInput) {
  const user = getUser(userId);

  if (!user) {
    throw new Error("Utilisateur introuvable.");
  }

  const merchant = getMerchant(user.merchantId);

  if (!merchant) {
    throw new Error("Marchand introuvable.");
  }

  merchant.companyName = input.companyName.trim();
  merchant.logoText = defaultMerchantLogoText(input.companyName);
  merchant.industry = input.industry.trim();
  merchant.industrySubsector = input.industrySubsector?.trim() || undefined;
  merchant.restaurantType = input.restaurantType.trim();
  merchant.city = input.city.trim();
  merchant.address = input.address.trim();
  merchant.contactName = input.contactName.trim();
  merchant.phone = input.phone.trim();
  merchant.restaurantEmail = input.restaurantEmail.trim().toLowerCase();
  merchant.websiteUrl = input.websiteUrl.trim();
  merchant.appointmentUrl = input.appointmentUrl.trim();
  merchant.defaultPrizeCost = input.defaultPrizeCost;
  merchant.preferredGoals = input.preferredGoals;
  merchant.diffusionSupport = input.diffusionSupport;
  merchant.googleReviewUrl = input.googleReviewUrl.trim();
  merchant.googlePlaceName = input.googlePlaceName?.trim() || undefined;
  merchant.googlePlaceAddress = input.googlePlaceAddress?.trim() || undefined;
  merchant.googlePlaceRating = input.googlePlaceRating;
  merchant.googlePlaceReviewCount = input.googlePlaceReviewCount;
  merchant.instagramUrl = input.instagramUrl.trim();
  merchant.facebookUrl = input.facebookUrl.trim();
  merchant.tiktokUrl = input.tiktokUrl.trim();
  merchant.tripadvisorUrl = input.tripadvisorUrl.trim();
  merchant.customLinkUrl = input.customLinkUrl.trim();
  const redemptionPin = input.redemptionPin?.trim() || "0000";
  memoryRedemptionPinHashes.set(merchant.id, hashPassword(redemptionPin));
  memoryRedemptionPinEncrypted.set(merchant.id, encryptRedemptionPin(redemptionPin));
  merchant.onboardingCompleted = true;

  return clone(merchant);
}

function updateMerchantAccountInMemory(
  userId: string,
  input: MerchantAccountSettingsInput,
  merchantId?: string,
) {
  const user = getUser(userId);

  if (!user) {
    throw new Error("Utilisateur introuvable.");
  }

  const email = input.email.trim().toLowerCase();
  const duplicate = store.users.find((item) => item.email === email && item.id !== userId);

  if (duplicate) {
    throw new Error("Cette adresse e-mail est déjà utilisée.");
  }

  const merchant = getMerchant(merchantId ?? user.merchantId);

  if (!merchant) {
    throw new Error("Marchand introuvable.");
  }

  const previousCompanyName = merchant.companyName.trim();

  user.firstName = input.firstName.trim();
  user.lastName = input.lastName.trim();
  user.email = email;

  merchant.companyName = input.companyName.trim();
  merchant.logoText = defaultMerchantLogoText(input.companyName);
  merchant.industry = input.industry.trim();
  merchant.industrySubsector = input.industrySubsector?.trim() || undefined;
  merchant.restaurantType = input.restaurantType.trim();
  merchant.city = input.city.trim();
  merchant.address = input.address.trim();
  merchant.contactName = input.contactName.trim();
  merchant.phone = input.phone.trim();
  merchant.restaurantEmail = input.restaurantEmail.trim().toLowerCase();
  merchant.websiteUrl = input.websiteUrl.trim();
  merchant.appointmentUrl = input.appointmentUrl.trim();
  merchant.googleReviewUrl = input.googleReviewUrl.trim();
  merchant.googlePlaceName = input.googlePlaceName?.trim() || undefined;
  merchant.googlePlaceAddress = input.googlePlaceAddress?.trim() || undefined;
  merchant.googlePlaceRating = input.googlePlaceRating;
  merchant.googlePlaceReviewCount = input.googlePlaceReviewCount;
  merchant.instagramUrl = input.instagramUrl.trim();
  merchant.facebookUrl = input.facebookUrl.trim();
  merchant.tiktokUrl = input.tiktokUrl.trim();
  merchant.tripadvisorUrl = input.tripadvisorUrl.trim();
  merchant.customLinkUrl = input.customLinkUrl.trim();
  merchant.defaultPrizeCost = input.defaultPrizeCost;

  if (previousCompanyName && previousCompanyName !== merchant.companyName.trim()) {
    for (const campaign of store.campaigns) {
      if (
        campaign.merchantId === merchant.id &&
        campaign.presentation.email.senderName.trim() === previousCompanyName
      ) {
        campaign.presentation.email.senderName = merchant.companyName.trim();
      }
    }
  }

  const redemptionPin = input.redemptionPin?.trim() || "0000";
  memoryRedemptionPinHashes.set(merchant.id, hashPassword(redemptionPin));
  memoryRedemptionPinEncrypted.set(merchant.id, encryptRedemptionPin(redemptionPin));

  return {
    merchant: clone(merchant),
    user: clone(user),
  };
}

export const getMerchantProfile = cache(async function getMerchantProfile(merchantId = merchantSeed.id) {
  if (getDataBackend("la lecture du profil marchand") === "supabase") {
    return getSupabaseMerchantProfile(merchantId);
  }

  return getMerchantProfileFromMemory(merchantId);
});

export async function getMerchantRedemptionPinStates(merchantIds: string[]) {
  if (getDataBackend("la lecture des PIN de retrait") === "supabase") {
    return measureServerStage("data.account-pins", () => getSupabaseMerchantRedemptionPinStates(merchantIds));
  }

  return Object.fromEntries(
    merchantIds.map((merchantId) => {
      const hash = memoryRedemptionPinHashes.get(merchantId) ?? "";
      if (merchantId === merchantSeed.id && !memoryRedemptionPinEncrypted.has(merchantId)) {
        memoryRedemptionPinEncrypted.set(merchantId, encryptRedemptionPin("2468"));
      }
      const value = decryptRedemptionPin(memoryRedemptionPinEncrypted.get(merchantId));
      const fallbackValue = !value && hash && verifyPassword("0000", hash) ? "0000" : null;
      return [
        merchantId,
        {
          value: value ?? fallbackValue,
          configured: Boolean(hash),
          recoverable: Boolean(value || fallbackValue),
        } satisfies MerchantRedemptionPinState,
      ];
    }),
  );
}

export const getMerchantUser = cache(async function getMerchantUser(userId: string) {
  if (getDataBackend("la lecture de l'utilisateur marchand") === "supabase") {
    return getSupabaseMerchantUser(userId);
  }

  return getMerchantUserFromMemory(userId);
});

export async function getMerchantUserByEmail(email: string) {
  if (getDataBackend("la recherche de l'utilisateur marchand") === "supabase") {
    return getSupabaseMerchantUserByEmail(email);
  }

  return getMerchantUserByEmailFromMemory(email);
}

export async function createMerchantAccount(input: MerchantSignUpInput) {
  if (getDataBackend("la création de compte marchand") === "supabase") {
    return createMerchantAccountInSupabase(input);
  }

  return createMerchantAccountInMemory(input);
}

export async function authenticateMerchant(input: MerchantSignInInput) {
  if (getDataBackend("la connexion marchand") === "supabase") {
    return authenticateMerchantInSupabase(input);
  }

  return authenticateMerchantInMemory(input);
}

export async function updateMerchantOnboarding(userId: string, input: MerchantOnboardingInput) {
  if (getDataBackend("la mise à jour de l'onboarding") === "supabase") {
    return updateMerchantOnboardingInSupabase(userId, input);
  }

  return updateMerchantOnboardingInMemory(userId, input);
}

export async function updateMerchantAccount(
  userId: string,
  input: MerchantAccountSettingsInput,
  merchantId?: string,
) {
  if (getDataBackend("la mise à jour du compte marchand") === "supabase") {
    return updateMerchantAccountInSupabase(userId, input, merchantId);
  }

  return updateMerchantAccountInMemory(userId, input, merchantId);
}

export async function getPublicRedemptionContext(code: string): Promise<PublicRedemptionContext | null> {
  if (getDataBackend("la lecture publique d'un retrait") === "supabase") {
    return (
      (await findSupabasePreviewRedemptionContextByCode(code)) ??
      (await findSupabasePublicRedemptionContextByCode(code))
    );
  }

  const normalizedCode = code.trim().toUpperCase();
  const previewLead = store.previewLeads.find(
    (item) => item.redemptionCode?.toUpperCase() === normalizedCode,
  );
  if (previewLead) {
    const performance = getCampaignPerformanceFromMemory(previewLead.campaignId);
    if (!performance) return null;
    const prize = previewLead.prizeId
      ? performance.prizes.find((item) => item.id === previewLead.prizeId)
      : null;
    const now = Date.now();
    const availableAt = previewLead.rewardAvailableAt
      ? new Date(previewLead.rewardAvailableAt).getTime()
      : 0;
    const expiresAt = previewLead.rewardExpiresAt
      ? new Date(previewLead.rewardExpiresAt).getTime()
      : 0;
    const status: CashierRedemptionContext["status"] =
      previewLead.status === "redeemed"
        ? "redeemed"
        : expiresAt > 0 && expiresAt < now
          ? "expired"
          : availableAt > now
            ? "not_available"
            : previewLead.status === "claimed"
              ? "available"
              : "invalid";

    return {
      status,
      leadId: previewLead.id,
      campaignId: previewLead.campaignId,
      campaignTitle: performance.campaign.title,
      firstName: previewLead.firstName,
      maskedEmail: previewLead.email,
      prizeLabel: prize?.label ?? "Perdu",
      prizeUsageConditions: prize?.usageConditions,
      redemptionCode: previewLead.redemptionCode,
      rewardAvailableAt: previewLead.rewardAvailableAt,
      rewardExpiresAt: previewLead.rewardExpiresAt,
      purchaseRequired: Boolean(prize?.purchaseRequired),
      redeemedAt: previewLead.redeemedAt,
      purchaseVerified: previewLead.purchaseVerified,
      merchantId: performance.merchant.id,
      merchantName: performance.merchant.companyName,
      merchantCity: performance.merchant.city,
      email: previewLead.email,
      isPreview: true,
    };
  }

  const lead = store.leads.find((item) => item.redemptionCode?.toUpperCase() === normalizedCode);
  if (!lead) return null;

  const campaign = getCampaign(lead.campaignId);
  const merchant = campaign ? getMerchant(campaign.merchantId) : null;
  if (!campaign || !merchant) return null;

  const context = findMerchantLeadByRedemptionCodeInMemory(merchant.id, normalizedCode);
  if (!context) return null;

  return {
    ...context,
    merchantId: merchant.id,
    merchantName: merchant.companyName,
    merchantCity: merchant.city,
    email: lead.email,
  };
}

export async function verifyPublicRedemptionPin(merchantId: string, pin: string) {
  if (getDataBackend("la validation du PIN de retrait") === "supabase") {
    return verifySupabaseMerchantRedemptionPin(merchantId, pin);
  }

  const storedHash = memoryRedemptionPinHashes.get(merchantId);
  return Boolean(storedHash && /^\d{4}$/.test(pin) && verifyPassword(pin, storedHash));
}

function getMerchantWorkspaceLocationsInMemory(merchant: Merchant): MerchantLocationAccess[] {
  const workspaceId = merchant.workspaceId ?? merchant.id;
  return store.merchants
    .filter((location) => (location.workspaceId ?? location.id) === workspaceId)
    .filter((location) => location.locationStatus !== "archived")
    .map((location) => ({ merchant: clone(location), role: "owner" as const }));
}

export async function getMerchantWorkspaceContext(userId: string, merchant: Merchant) {
  if (getDataBackend("la lecture des sites") === "supabase") {
    return getSupabaseMerchantWorkspaceContext(userId, merchant);
  }

  const locations = getMerchantWorkspaceLocationsInMemory(merchant);
  return {
    workspace: merchant.workspaceId
      ? ({
          id: merchant.workspaceId,
          name: merchant.companyName,
          slug: merchant.workspaceId,
          defaultTimeZone: merchant.timeZone ?? "Europe/Paris",
          createdAt: merchant.createdAt,
        } satisfies MerchantWorkspace)
      : undefined,
    locations: locations.length ? locations : [{ merchant: clone(merchant), role: "owner" as const }],
  };
}

export async function createMerchantLocation(input: {
  workspaceId: string;
  merchantUserId: string;
  companyName: string;
  city: string;
  address?: string;
  timeZone?: string;
}) {
  if (getDataBackend("la création d'un site") === "supabase") {
    return createSupabaseMerchantLocation(input);
  }

  const source = store.merchants.find(
    (merchant) => (merchant.workspaceId ?? merchant.id) === input.workspaceId,
  );
  const user = getUser(input.merchantUserId);
  if (!source || !user) throw new Error("Workspace introuvable.");
  const location: Merchant = {
    ...clone(source),
    id: generateId("merchant"),
    companyName: input.companyName.trim(),
    logoText: defaultMerchantLogoText(input.companyName),
    city: input.city.trim(),
    address: input.address?.trim() ?? "",
    locationCode: input.city.trim()
      ? `${input.city.trim().slice(0, 3)}-${Date.now().toString().slice(-3)}`.toUpperCase()
      : `${input.companyName.trim().slice(0, 3)}-${Date.now().toString().slice(-3)}`.toUpperCase(),
    locationStatus: "active",
    workspaceId: input.workspaceId,
    timeZone: input.timeZone ?? source.timeZone ?? "Europe/Paris",
    createdAt: new Date().toISOString(),
  };
  store.merchants.unshift(location);
  memoryRedemptionPinHashes.set(location.id, hashPassword("0000"));
  memoryRedemptionPinEncrypted.set(location.id, encryptRedemptionPin("0000"));
  return clone(location);
}

export async function archiveMerchantLocation(input: {
  workspaceId: string;
  merchantUserId: string;
  merchantId: string;
}) {
  if (getDataBackend("l'archivage d'un site") === "supabase") {
    return archiveSupabaseMerchantLocation(input);
  }

  const locations = store.merchants.filter(
    (merchant) => (merchant.workspaceId ?? merchant.id) === input.workspaceId && merchant.locationStatus !== "archived",
  );
  if (locations.length <= 1) throw new Error("Conservez au moins un site actif.");
  const target = store.merchants.find(
    (merchant) => merchant.id === input.merchantId && (merchant.workspaceId ?? merchant.id) === input.workspaceId,
  );
  if (!target) throw new Error("Site introuvable.");
  target.locationStatus = "archived";
  return clone(target);
}

export function listCampaigns() {
  return clone(store.campaigns);
}

export function getPrimaryCampaignId() {
  return store.campaigns.find((campaign) => campaign.isActive)?.id ?? store.campaigns[0]?.id;
}

function getPublicCampaignFromMemory(id: string) {
  const campaign = getCampaign(id);

  if (!campaign || !campaign.isActive) {
    return null;
  }

  const marketingActions = campaign.actions.filter((action) => action.kind !== "crm");
  return clone(toPublicCampaign(campaign, marketingActions.length ? [marketingActions[0]] : []));
}

function getCampaignPerformanceFromMemory(campaignId: string) {
  const campaign = getCampaign(campaignId);

  if (!campaign) {
    return null;
  }

  return buildPerformance(campaign);
}

function getMerchantDashboardFromMemory(
  merchantId = merchantSeed.id,
  fallbackMerchant?: Merchant,
): MerchantDashboardData {
  const merchant = getMerchant(merchantId) ?? fallbackMerchant;

  if (!merchant) {
    throw new Error("Marchand introuvable");
  }

  const campaigns = store.campaigns
    .filter((campaign) => campaign.merchantId === merchantId)
    .map((campaign) => buildPerformance(campaign));

  const campaignIds = new Set(campaigns.map((item) => item.campaign.id));
  const pendingRedemptionsByPrizeId = new Map<string, number>();
  for (const lead of store.leads) {
    if (campaignIds.has(lead.campaignId) && lead.prizeId && isPendingGain(lead)) {
      pendingRedemptionsByPrizeId.set(
        lead.prizeId,
        (pendingRedemptionsByPrizeId.get(lead.prizeId) ?? 0) + 1,
      );
    }
  }
  const prizeInventory = campaigns.flatMap((item) =>
    item.prizes.map((prize) => ({
      prizeId: prize.id,
      campaignId: item.campaign.id,
      campaignTitle: item.campaign.title,
      prizeLabel: prize.label,
      pendingRedemptions: pendingRedemptionsByPrizeId.get(prize.id) ?? 0,
      remainingQuantity: prize.remainingQuantity,
      totalQuantity: prize.totalQuantity,
    })),
  );

  const totalLeads = campaigns.reduce((total, item) => total + item.kpis.leads, 0);
  const totalRedeemed = campaigns.reduce((total, item) => total + item.kpis.redeemed, 0);
  const averageConversion = globalConversion(campaigns);
  const relevantLeads = store.leads.filter((lead) => campaignIds.has(lead.campaignId));
  const relevantEvents = store.events.filter((event) => campaignIds.has(event.campaignId));
  const latest = new Date();
  const dayKeys = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(Date.UTC(latest.getUTCFullYear(), latest.getUTCMonth(), latest.getUTCDate()));
    date.setUTCDate(latest.getUTCDate() - (30 - index - 1));
    return date.toISOString().slice(0, 10);
  });
  const scansByDay = new Map<string, number>();
  const participationsByDay = new Map<string, number>();

  for (const event of countedScans(relevantEvents)) {
    const day = event.createdAt.slice(0, 10);
    scansByDay.set(day, (scansByDay.get(day) ?? 0) + 1);
  }

  for (const playedAt of participationDates(relevantLeads, relevantEvents)) {
    const day = playedAt.slice(0, 10);
    participationsByDay.set(day, (participationsByDay.get(day) ?? 0) + 1);
  }

  return {
    merchant: clone(merchant),
    campaigns,
    prizeInventory,
    totalLeads,
    totalRedeemed,
    averageConversion,
    activityPoints: dayKeys.map((label) => ({
      label,
      scans: scansByDay.get(label) ?? 0,
      participations: participationsByDay.get(label) ?? 0,
    })),
  };
}

function getMerchantLeadsFromMemory(campaignId?: string) {
  return clone(
    store.leads
      .filter((lead) => (campaignId ? lead.campaignId === campaignId : true))
      .map((lead) => toLeadRow(lead))
      .sort((a, b) => (b.consentTimestamp ?? b.createdAt).localeCompare(a.consentTimestamp ?? a.createdAt)),
  );
}

function getCampaignDataViewFromMemory(
  campaignId: string,
  options: { leadLimit?: number; leadOffset?: number; query?: string; emailStatus?: "attention" } = {},
): CampaignDataView | null {
  const performance = getCampaignPerformanceFromMemory(campaignId);

  if (!performance) {
    return null;
  }

  const query = options.query?.trim().toLowerCase() ?? "";
  const allLeads = getMerchantLeadsFromMemory(campaignId).filter((lead) =>
    (options.emailStatus === "attention"
      ? ["failed", "bounced", "complained", "suppressed"].includes(lead.emailDeliveryStatus ?? "")
      : true) &&
    (query
      ? [lead.redemptionCode ?? "", lead.email, lead.firstName, lead.prizeLabel]
          .join(" ")
          .toLowerCase()
          .includes(query)
      : true),
  );
  const leadOffset = Math.max(options.leadOffset ?? 0, 0);
  const leadLimit = Math.min(Math.max(options.leadLimit ?? 50, 10), 100);
  const allEvents = clone(
    store.events
      .filter((event) => event.campaignId === campaignId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
  const reference = new Date();
  const metricLeads = store.leads.filter(l => l.campaignId === campaignId);
  const dailyStats = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(
      Date.UTC(reference.getUTCFullYear(), reference.getUTCMonth(), reference.getUTCDate()),
    );
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const label = date.toISOString().slice(0, 10);

    return {
      label,
      participations: participationDates(store.leads.filter((lead) => lead.campaignId === campaignId), allEvents)
        .filter((date) => date.slice(0, 10) === label).length,
      redeemed: metricLeads.filter(l => effectiveRedemptionDate(l, allEvents)?.slice(0,10) === label).length,
    };
  });

  return {
    performance,
    leads: allLeads.slice(leadOffset, leadOffset + leadLimit),
    events: allEvents.slice(0, 8),
    leadTotal: allLeads.length,
    leadOffset,
    leadLimit,
    dailyStats,
    actionVolumes: marketingVolumes(allEvents, performance.campaign.actions),
    undatedRedemptions: metricLeads.filter(l => l.status === "redeemed" && !effectiveRedemptionDate(l, allEvents)).length,
  };
}

const capturedContactIds = new Map<string, string>();

export async function capturePreGameContact(input: {
  campaignId: string; visitId: string; firstName: string; email: string; marketingConsent: boolean;
  marketingNoticeVersion?: string;
}) {
  if (getDataBackend("la collecte de coordonnées avant jeu") === "supabase") {
    const supabase = getSupabaseAdmin();
    const args = {
      p_campaign_id: input.campaignId,
      p_visit_id: input.visitId,
      p_lead_id: generateId("lead"),
      p_first_name: input.firstName,
      p_email: input.email,
      p_marketing_consent: input.marketingConsent,
    };
    const versioned = input.marketingConsent && input.marketingNoticeVersion === GAME_MARKETING_NOTICE_VERSION;
    const result = versioned
      ? await supabase.rpc("capture_pre_game_choice_1091", { ...args, p_notice_version: input.marketingNoticeVersion })
      : await supabase.rpc("capture_pre_game_contact", args);
    const { error } = versioned && result.error?.code === "PGRST202"
      ? await supabase.rpc("capture_pre_game_contact", args) : result;
    if (error) {
      if (error.message.includes("OKADO_PARTICIPATION_COOLDOWN")) throw new Error("Vous avez déjà participé à cette animation. Revenez plus tard pour rejouer.");
      throw new Error("Impossible d’enregistrer le contact.");
    }
    return;
  }

  const key = input.campaignId + ":" + input.visitId;
  const existing = store.leads.find((lead) => lead.id === capturedContactIds.get(key));
  if (existing) {
    if (!existing.contactPending || existing.email !== input.email ||
        existing.firstName !== input.firstName || existing.marketingConsent !== input.marketingConsent) {
      throw new Error("Un formulaire différent a déjà été enregistré pour cette visite.");
    }
    return;
  }
  const campaign = getCampaign(input.campaignId);
  const days = campaign?.rewardRules.participationIntervalDays ?? 1;
  if (store.leads.some(item => item.campaignId === input.campaignId && !item.contactPending && item.email.toLowerCase() === input.email.toLowerCase() && Date.parse(item.createdAt) > Date.now() - days * 86400000)) {
    throw new Error("Vous avez déjà participé à cette animation. Revenez plus tard pour rejouer.");
  }
  const createdAt = new Date().toISOString();
  const lead: Lead = {
    id: generateId("lead"), campaignId: input.campaignId, firstName: input.firstName, email: input.email,
    marketingConsent: input.marketingConsent, consentTimestamp: input.marketingConsent ? createdAt : undefined,
    status: null, createdAt, actionConfirmed: false, contactPending: true,
  };
  store.leads.push(lead);
  capturedContactIds.set(key, lead.id);
  recordEventInMemory(input.campaignId, "form_validated", lead.id, { visitId: input.visitId });
  recordEventInMemory(input.campaignId, "lead_created", lead.id, { visitId: input.visitId });
}

export async function getPublicVisitState(campaignId: string, visitId: string, actionId?: string) {
  if (getDataBackend("la reprise de visite") === "supabase") {
    const db = getSupabaseAdmin();
    const opening = await db.from("campaign_events").select("id").eq("campaign_id", campaignId).eq("event_type", "scan").contains("metadata", { visitId }).gte("created_at", new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()).limit(1).maybeSingle();
    if (opening.error) throw new Error("Reprise de visite indisponible.");
    if (!opening.data) return { contact: null, clickId: null };
    const contact = await db.from("leads").select("first_name,email,marketing_consent").eq("campaign_id", campaignId).eq("contact_visit_id", visitId).eq("contact_pending", true).maybeSingle();
    if (contact.error) throw new Error("Reprise de visite indisponible.");
    const click = actionId ? await db.from("campaign_events").select("id").eq("campaign_id", campaignId).eq("event_type", "review_clicked").contains("metadata", { visitId, actionId }).gte("created_at", new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle() : null;
    if (click?.error) throw new Error("Reprise de visite indisponible.");
    return { contact: contact.data ? { firstName: contact.data.first_name, email: contact.data.email, marketingConsent: contact.data.marketing_consent } : null, clickId: click?.data?.id ?? null };
  }
  const opening = store.events.find(e => e.campaignId === campaignId && e.eventType === "scan" && e.metadata?.visitId === visitId && Date.parse(e.createdAt) > Date.now() - 6 * 60 * 60 * 1000);
  if (!opening) return { contact: null, clickId: null };
  const lead = store.leads.find(l => l.id === capturedContactIds.get(campaignId + ":" + visitId) && l.contactPending);
  const click = store.events.find(e => e.campaignId === campaignId && e.eventType === "review_clicked" && e.metadata?.visitId === visitId && e.metadata?.actionId === actionId && Date.parse(e.createdAt) > Date.now() - 6 * 60 * 60 * 1000);
  return { contact: lead ? { firstName: lead.firstName, email: lead.email, marketingConsent: lead.marketingConsent } : null, clickId: click?.id ?? null };
}

const marketingContextBySession = new Map<string, NonNullable<CampaignEvent["metadata"]>>();

function createDrawSessionFromMemory(input: CreateDrawSessionRequest): CreateDrawSessionResult {
  expireDrawSessionsFromMemory();
  const campaign = getCampaign(input.campaignId);

  if (!campaign || !campaign.isActive) {
    throw new Error("Campagne indisponible");
  }

  const click = input.marketingClickEventId ? store.events.find(event => event.id === input.marketingClickEventId &&
    event.campaignId === campaign.id && isMarketingClick(event.eventType)) : undefined;
  if (input.marketingClickEventId && !click) throw new Error("Clic indisponible");
  const context: NonNullable<CampaignEvent["metadata"]> = click ? {
    marketingActionClicked: true, marketingActionKind: click.metadata?.actionKind ?? null,
    marketingActionId: click.metadata?.actionId ?? null, marketingClickedAt: click.createdAt,
  } : { marketingActionClicked: false };

  const prize = choosePrize(campaign, getCampaignPrizes(campaign.id));
  const session: DrawSession = {
    id: generateId("session"),
    campaignId: campaign.id,
    prizeId: prize?.id,
    status: "pending",
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  };

  store.drawSessions.push(session);
  if (input.visitId) context.visitId = input.visitId;
  marketingContextBySession.set(session.id, context);
  if (campaign.gameType === "wheel") {
    recordEventInMemory(campaign.id, "game_played", undefined, {
      trigger: "session_started",
      sessionId: session.id,
      ...context,
    });
  }

  return {
    session: clone(session),
    prize: prize ? clone(prize) : null,
    campaign: toPublicCampaign(campaign),
  };
}

function redeemPreviewLeadInMemory(input: {
  leadId: string;
  merchantId: string;
  purchaseConfirmed: boolean;
  forceRedemption?: boolean;
}) {
  const lead = store.previewLeads.find((item) => item.id === input.leadId);
  if (!lead) throw new Error("Gain de prévisualisation introuvable");
  const performance = getCampaignPerformanceFromMemory(lead.campaignId);
  if (!performance || performance.merchant.id !== input.merchantId) {
    throw new Error("Gain de prévisualisation introuvable");
  }
  const prize = lead.prizeId
    ? performance.prizes.find((item) => item.id === lead.prizeId)
    : undefined;
  if (prize?.purchaseRequired && !input.purchaseConfirmed) {
    throw new Error("Achat à confirmer avant le retrait");
  }
  const availableAt = lead.rewardAvailableAt ? new Date(lead.rewardAvailableAt).getTime() : 0;
  const expiresAt = lead.rewardExpiresAt ? new Date(lead.rewardExpiresAt).getTime() : 0;
  if (input.forceRedemption && lead.status !== "expired" && availableAt <= Date.now() && (!expiresAt || expiresAt >= Date.now())) {
    throw new Error("Le forçage est réservé aux lots hors période de validité.");
  }
  if (
    (!input.forceRedemption && lead.status !== "claimed") ||
    (!input.forceRedemption && availableAt > 0 && availableAt > Date.now()) ||
    (!input.forceRedemption && expiresAt > 0 && expiresAt < Date.now()) ||
    (input.forceRedemption && lead.status !== "claimed" && lead.status !== "expired")
  ) {
    throw new Error("Ce lot ne peut pas être retiré dans son état actuel");
  }
  lead.status = "redeemed";
  lead.redeemedAt = new Date().toISOString();
  lead.purchaseVerified = input.purchaseConfirmed;
  return getPublicRedemptionContext(lead.redemptionCode ?? "");
}

function choosePreviewPrize(prizes: Prize[]) {
  const available = prizes.filter(
    (prize) => prize.remainingQuantity === null || prize.remainingQuantity > 0,
  );
  if (!available.length) return null;

  const totalProbability = available.reduce(
    (total, prize) => total + Math.max(0, prize.probability),
    0,
  );
  if (totalProbability <= 0) return available[0];

  const roll = Math.random() * totalProbability;
  let cursor = 0;
  for (const prize of available) {
    cursor += Math.max(0, prize.probability);
    if (roll <= cursor) return prize;
  }

  return available.at(-1) ?? null;
}

export async function createPreviewDrawSession(
  input: CreateDrawSessionRequest,
): Promise<CreateDrawSessionResult> {
  const preparationStartedAt = globalThis.performance.now();
  const campaignReadStartedAt = globalThis.performance.now();
  const performance = await getCampaignPerformance(input.campaignId);
  const campaignReadMs = Math.round(globalThis.performance.now() - campaignReadStartedAt);
  if (!performance) {
    throw new Error("Campagne indisponible");
  }
  const campaign = toPublicCampaignFromPerformance(performance);

  const selectionStartedAt = globalThis.performance.now();
  const prize = choosePreviewPrize(performance.prizes);
  const selectionMs = Math.round(globalThis.performance.now() - selectionStartedAt);
  const session: DrawSession = {
    id: generateId("preview-session"),
    campaignId: input.campaignId,
    prizeId: prize?.id,
    status: "pending",
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    isPreview: true,
  };

  logSupportEvent("info", "preview_draw_repository_timing", {
    campaignId: input.campaignId,
    totalMs: Math.round(globalThis.performance.now() - preparationStartedAt),
    campaignReadMs,
    selectionMs,
    mode: "preview",
  });

  return {
    session,
    prize: prize ? clone(prize) : null,
    campaign,
  };
}

export async function finalizePreviewParticipation(input: {
  campaignId: string;
  sessionId: string;
  prizeId: string | null;
  firstName: string;
  email: string;
  marketingConsent?: boolean;
}): Promise<DrawResultWithEmailContext> {
  const performance = await getCampaignPerformance(input.campaignId);
  if (!performance) {
    throw new Error("Campagne indisponible");
  }
  const campaign = toPublicCampaignFromPerformance(performance);

  const prize = input.prizeId
    ? performance.prizes.find((item) => item.id === input.prizeId) ?? null
    : null;
  const now = new Date();
  const availableAt = prize
    ? new Date(now.getTime() + performance.campaign.rewardRules.availableAfterHours * 60 * 60 * 1000)
    : null;
  const expiresAt = prize
    ? new Date(
        (availableAt ?? now).getTime() +
          Math.max(1, performance.campaign.rewardRules.availabilityDurationDays) * 24 * 60 * 60 * 1000,
      )
    : null;
  const leadId = generateId("preview-lead");
  const redemptionCode = prize
    ? `PREVIEW-${crypto.randomUUID().slice(0, 10).toUpperCase()}`
    : null;
  const lead: Lead = {
    id: leadId,
    campaignId: input.campaignId,
    firstName: input.firstName.trim(),
    email: input.email.trim().toLowerCase(),
    marketingConsent: input.marketingConsent === true,
    consentTimestamp: input.marketingConsent === true ? now.toISOString() : undefined,
    prizeId: prize?.id,
    status: prize ? "claimed" : "lost",
    createdAt: now.toISOString(),
    actionConfirmed: false,
    redemptionCode: redemptionCode ?? undefined,
    rewardAvailableAt: availableAt?.toISOString(),
    rewardExpiresAt: expiresAt?.toISOString(),
    prizeLabelSnapshot: prize?.label,
    prizeUsageConditions: prize?.usageConditions,
    isPreview: true,
  };

  if (getDataBackend("la participation de prévisualisation") === "supabase") {
    await createPreviewParticipationInSupabase({
      id: lead.id,
      campaignId: lead.campaignId,
      sessionId: input.sessionId,
      firstName: lead.firstName,
      email: lead.email,
      marketingConsent: lead.marketingConsent,
      prizeId: lead.prizeId ?? null,
      status: lead.status,
      redemptionCode: lead.redemptionCode ?? null,
      rewardAvailableAt: lead.rewardAvailableAt ?? null,
      rewardExpiresAt: lead.rewardExpiresAt ?? null,
    });
  } else {
    store.previewLeads.push(lead);
  }

  return {
    lead: clone(lead),
    prize: prize ? clone(prize) : null,
    rewardEmailAppointmentUrl: performance.merchant.appointmentUrl,
    rewardEmailMerchantId: performance.merchant.id,
    campaign,
  };
}

function getMerchantCampaignLibraryFromMemory(
  merchantId = merchantSeed.id,
  fallbackMerchant?: Merchant,
): CampaignLibraryItem[] {
  const merchant = getMerchant(merchantId) ?? fallbackMerchant;

  if (!merchant) {
    throw new Error("Marchand introuvable");
  }

  return clone(
    store.campaigns
      .filter((campaign) => campaign.merchantId === merchantId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((campaign) => ({
        id: campaign.id,
        title: campaign.title,
        gameType: campaign.gameType,
        isActive: campaign.isActive,
        createdAt: campaign.createdAt,
        participations: participationDates(
          store.leads.filter((lead) => lead.campaignId === campaign.id),
          store.events.filter((event) => event.campaignId === campaign.id),
        ).length,
        scans: countedScans(store.events.filter((event) => event.campaignId === campaign.id)).length,
      })),
  );
}

const MERCHANT_NAVIGATION_CACHE_SECONDS = 15;

function merchantCampaignsTag(merchantId: string) {
  return `merchant:${merchantId}:campaigns`;
}

function getCachedSupabaseMerchantCampaignList(merchantId: string) {
  return unstable_cache(
    () => getSupabaseMerchantCampaignList(merchantId),
    ["merchant-campaign-list", merchantId],
    {
      tags: [merchantCampaignsTag(merchantId)],
      revalidate: MERCHANT_NAVIGATION_CACHE_SECONDS,
    },
  )();
}

function getCachedSupabaseMerchantCampaignLibrary(merchantId: string) {
  return unstable_cache(
    () => getSupabaseMerchantCampaignLibrary(merchantId),
    ["merchant-campaign-library", merchantId],
    {
      tags: [merchantCampaignsTag(merchantId)],
      revalidate: MERCHANT_NAVIGATION_CACHE_SECONDS,
    },
  )();
}

function getCachedSupabaseCampaignSetupPerformance(campaignId: string, fallbackMerchant?: Merchant) {
  return getSupabaseCampaignSetupPerformance(campaignId, fallbackMerchant);
}

function invalidateCampaignNavigationCache(merchantId?: string, campaignId?: string) {
  void campaignId;

  if (merchantId) {
    revalidateTag(merchantCampaignsTag(merchantId), { expire: 0 });
  }
}

export function invalidateMerchantCampaignOverview(merchantId: string) {
  invalidateCampaignNavigationCache(merchantId);
}

function finalizeDrawSessionFromMemory(input: FinalizeDrawSessionRequest): DrawResultWithEmailContext {
  expireDrawSessionsFromMemory();
  const session = store.drawSessions.find((item) => item.id === input.sessionId);

  if (!session || session.status !== "pending") {
    throw new Error("Session de jeu introuvable ou expirée.");
  }

  const campaign = getCampaign(session.campaignId);

  if (!campaign || !campaign.isActive) {
    throw new Error("Campagne indisponible");
  }

  const context = marketingContextBySession.get(session.id);
  const key = campaign.id + ":" + context?.visitId;
  const captured = store.leads.find((item) => item.contactPending && item.id === capturedContactIds.get(key));
  if (captured && captured.email !== input.email.trim().toLowerCase()) {
    throw new Error("Coordonnées incompatibles avec cette session.");
  }
  const lead = buildLeadFromSession(campaign, session, captured ? { ...input, ...captured } : input);
  if (captured) {
    lead.id = captured.id;
    lead.consentTimestamp = captured.consentTimestamp;
  }
  const previousParticipations = store.leads.filter(
    (item) => !item.contactPending && item.campaignId === campaign.id && item.email === lead.email,
  ).length;
  const marketingActions = campaign.actions.filter((action) => action.kind !== "crm");
  const actionForVisit = marketingActions[previousParticipations];
  const prize = lead.prizeId
    ? getCampaignPrizes(campaign.id).find((item) => item.id === lead.prizeId) ?? null
    : null;

  if (captured) Object.assign(captured, lead, { contactPending: false });
  else store.leads.push(lead);
  session.status = "completed";
  if (captured) {
    const event = store.events.find(e => e.eventType === "lead_created" && e.leadId === lead.id);
    if (event) event.metadata = { ...event.metadata, sessionId: session.id, ...context };
  } else recordEventInMemory(campaign.id, "lead_created", lead.id, { sessionId: session.id, ...context });

  if (prize) {
    recordEventInMemory(campaign.id, "prize_won", lead.id, { prizeId: prize.id, sessionId: session.id, ...context });
  }

  return {
    lead: clone(lead),
    prize: prize ? clone(prize) : null,
    rewardEmailAppointmentUrl: getMerchant(campaign.merchantId)?.appointmentUrl,
    rewardEmailMerchantId: campaign.merchantId,
    campaign: toPublicCampaign(campaign, actionForVisit ? [actionForVisit] : []),
  };
}

function drawForLeadFromMemory(input: DrawRequest): DrawResultWithEmailContext {
  const preview = createDrawSessionFromMemory({ campaignId: input.campaignId });

  return finalizeDrawSessionFromMemory({
    sessionId: preview.session.id,
    firstName: input.firstName,
    email: input.email,
    marketingConsent: input.marketingConsent,
  });
}

function markActionConfirmedInMemory(leadId: string, campaignId?: string) {
  const lead = store.leads.find(
    (item) => item.id === leadId && (!campaignId || item.campaignId === campaignId),
  );

  if (!lead) {
    return null;
  }

  lead.actionConfirmed = true;

  return clone(lead);
}

function findMerchantLeadInMemory(leadId: string, merchantId: string) {
  const lead = store.leads.find((item) => item.id === leadId);
  return lead && getCampaign(lead.campaignId)?.merchantId === merchantId ? lead : null;
}

function redeemLeadPrizeInMemory(lead: Lead, input: {
  purchaseConfirmed: boolean;
  operatorUserId: string;
  forceRedemption?: boolean;
}) {
  if (lead.status === "redeemed") {
    throw new Error("Lot déjà retiré");
  }

  if (!lead.prizeId) {
    throw new Error("Aucun lot à retirer");
  }

  const forceRedemption = Boolean(input.forceRedemption);
  if (forceRedemption && lead.status !== "expired"
    && (!lead.rewardAvailableAt || new Date(lead.rewardAvailableAt).getTime() <= Date.now())
    && (!lead.rewardExpiresAt || new Date(lead.rewardExpiresAt).getTime() >= Date.now())) {
    throw new Error("Le forçage est réservé aux lots hors période de validité.");
  }
  if (!forceRedemption && lead.rewardAvailableAt && new Date(lead.rewardAvailableAt).getTime() > Date.now()) {
    throw new Error("Lot pas encore disponible");
  }

  if (!forceRedemption && lead.rewardExpiresAt && new Date(lead.rewardExpiresAt).getTime() < Date.now()) {
    lead.status = "expired";
    recordEventInMemory(lead.campaignId, "prize_expired", lead.id);
    throw new Error("Lot expiré");
  }

  if (lead.status !== "claimed" && !(forceRedemption && lead.status === "expired")) {
    throw new Error("Lot indisponible");
  }
  const prize = store.prizes.find((item) => item.id === lead.prizeId && item.campaignId === lead.campaignId);
  if (!prize) throw new Error("Lot introuvable");
  if (prize.purchaseRequired && !input.purchaseConfirmed) throw new Error("Achat à confirmer avant le retrait");

  lead.status = "redeemed";
  lead.purchaseVerified = input.purchaseConfirmed;
  lead.redeemedAt = new Date().toISOString();
  lead.redeemedByUserId = input.operatorUserId;
  recordEventInMemory(lead.campaignId, "prize_redeemed", lead.id);

  return clone(lead);
}

function maskCashierEmailInMemory(email: string) {
  const [localPart, domain] = email.split("@");
  if (!localPart || !domain) return "Adresse masquée";
  return `${localPart.slice(0, 1)}${"•".repeat(Math.max(2, Math.min(localPart.length - 1, 4)))}@${domain}`;
}

function findMerchantLeadByRedemptionCodeInMemory(
  merchantId: string,
  code: string,
): CashierRedemptionContext | null {
  const normalizedCode = code.trim().toUpperCase();
  const lead = store.leads.find((item) => item.redemptionCode?.toUpperCase() === normalizedCode);
  if (!lead) return null;

  const performance = getCampaignPerformanceFromMemory(lead.campaignId);
  if (!performance || performance.merchant.id !== merchantId) return null;
  const leadRow = toLeadRow(lead);

  const now = Date.now();
  const availableAt = lead.rewardAvailableAt ? new Date(lead.rewardAvailableAt).getTime() : 0;
  const expiresAt = lead.rewardExpiresAt ? new Date(lead.rewardExpiresAt).getTime() : 0;
  const status: CashierRedemptionContext["status"] =
    lead.status === "redeemed"
      ? "redeemed"
      : expiresAt > 0 && expiresAt < now
        ? "expired"
        : availableAt > now
          ? "not_available"
          : lead.status === "claimed"
            ? "available"
            : "invalid";

  return {
    status,
    leadId: lead.id,
    campaignId: lead.campaignId,
    campaignTitle: performance.campaign.title,
    firstName: lead.firstName,
    maskedEmail: maskCashierEmailInMemory(lead.email),
    prizeLabel: leadRow.prizeLabel,
    prizeUsageConditions: leadRow.prizeUsageConditions,
    redemptionCode: lead.redemptionCode,
    rewardAvailableAt: lead.rewardAvailableAt,
    rewardExpiresAt: lead.rewardExpiresAt,
    purchaseRequired: Boolean(performance.prizes.find((item) => item.id === lead.prizeId)?.purchaseRequired),
    redeemedAt: lead.redeemedAt,
    purchaseVerified: lead.purchaseVerified,
  };
}

function redeemMerchantLeadPrizeInMemory(input: {
  leadId: string;
  merchantId: string;
  operatorUserId: string;
  purchaseConfirmed: boolean;
  forceRedemption?: boolean;
  forceReason?: string;
}): CashierRedemptionContext {
  const lead = findMerchantLeadInMemory(input.leadId, input.merchantId);
  if (!lead) throw new Error("Gain introuvable");

  const updated = redeemLeadPrizeInMemory(lead, input);
  return findMerchantLeadByRedemptionCodeInMemory(input.merchantId, updated.redemptionCode ?? "") ?? {
    status: "redeemed",
    leadId: updated.id,
    campaignId: updated.campaignId,
    firstName: updated.firstName,
    maskedEmail: maskCashierEmailInMemory(updated.email),
    prizeLabel: toLeadRow(updated).prizeLabel,
    redemptionCode: updated.redemptionCode,
    purchaseVerified: input.purchaseConfirmed,
    redeemedAt: updated.redeemedAt,
  };
}

function resetLeadPrizeInMemory(lead: Lead) {
  if (!lead.prizeId) {
    throw new Error("Aucun lot à réinitialiser");
  }

  lead.status = "claimed";
  recordEventInMemory(lead.campaignId, "prize_reset", lead.id);

  return clone(lead);
}

function updatePrizeStockInMemory(prizeId: string, remainingQuantity: number | null) {
  const prize = store.prizes.find((item) => item.id === prizeId);

  if (!prize) {
    throw new Error("Dotation introuvable");
  }

  prize.remainingQuantity = remainingQuantity;

  return clone(prize);
}

function resetPrizeStockInMemory(prizeId: string) {
  const prize = store.prizes.find((item) => item.id === prizeId);

  if (!prize) {
    throw new Error("Dotation introuvable");
  }

  prize.remainingQuantity = prize.totalQuantity;

  return clone(prize);
}

function updateCampaignSetupInMemory(input: CampaignSetupInput, defaultContestEmail?: string) {
  const existing = input.id ? getCampaign(input.id) : undefined;
  const canadianContest = resolveCanadianContest(
    getMerchant(input.merchantId) ?? undefined, input.canadianContest ?? existing?.canadianContest, defaultContestEmail,
  );
  const existingPrizes = existing ? getCampaignPrizes(existing.id) : [];
  const prizeInputs = input.prizes.map((prize) => ({
    ...prize,
    canadianRetailValueCents: canadianContest
      ? getCanadianPrizeValueCents({
        ...prize,
        canadianRetailValueCents: prize.canadianRetailValueCents === undefined
          ? existingPrizes.find((item) => item.id === prize.id)?.canadianRetailValueCents
          : prize.canadianRetailValueCents,
      }) ?? undefined : undefined,
  }));
  if (input.isActive) {
    const error = getCanadianContestPublicationError(canadianContest, prizeInputs);
    if (error) throw new Error(error);
  }
  const publishedContest = canadianContest ? {
    contactEmail: canadianContest.contactEmail,
    timeZone: canadianContest.timeZone,
    publishedAt: existing?.canadianContest?.publishedAt ?? (input.isActive ? new Date().toISOString() : undefined),
  } : undefined;

  if (existing) {
    const remainingByPrizeId = new Map(
      existingPrizes.map((prize) => [prize.id, prize.remainingQuantity]),
    );
    for (const prize of input.prizes) {
      const current = remainingByPrizeId.get(prize.id ?? "");
      if (current !== undefined && prize.expectedRemainingQuantity !== undefined && current !== prize.expectedRemainingQuantity) {
        throw new PrizeStockConflict(prize.id!, current);
      }
    }
    existing.title = input.title;
    existing.subtitle = input.subtitle;
    existing.goalType = input.goalType;
    existing.emailCaptureEnabled = input.emailCaptureEnabled;
    existing.googleClickRequired = input.googleClickRequired ?? existing.googleClickRequired ?? false;
    existing.googleClickAcceptanceId = input.googleClickAcceptanceId ?? existing.googleClickAcceptanceId;
    existing.ctaLabel = input.ctaLabel;
    existing.successMetric = input.successMetric;
    existing.targetUrl = input.targetUrl;
    existing.isActive = input.isActive;
    existing.accent = input.accent;
    existing.gameType = input.gameType;
    existing.logoMode = input.logoMode;
    existing.logoText = input.logoText;
    existing.logoUrl = input.logoUrl;
    existing.presentation = {
      ...input.presentation,
      visualSupports: input.presentation.visualSupports ?? existing.presentation.visualSupports,
    };
    existing.actions = input.actions;
    existing.rewardRules = input.rewardRules;
    existing.canadianContest = publishedContest;

    store.prizes = store.prizes.filter((prize) => prize.campaignId !== existing.id);
    prizeInputs.forEach((prize) => {
      const hasExplicitRemaining = prize.remainingQuantity !== undefined;
      store.prizes.push({
        id: prize.id ?? generateId("prize"),
        campaignId: existing.id,
        label: prize.label,
        totalQuantity: prize.totalQuantity ?? null,
        remainingQuantity: remainingByPrizeId.has(prize.id ?? "") && !hasExplicitRemaining
          ? remainingByPrizeId.get(prize.id ?? "")!
          : hasExplicitRemaining ? prize.remainingQuantity ?? null : prize.totalQuantity ?? null,
        probability: prize.probability,
        estimatedUnitCost: prize.estimatedUnitCost,
        purchaseRequired: Boolean(prize.purchaseRequired),
        usageConditions: prize.usageConditions,
        estimatedUnitCostKnown: prize.estimatedUnitCostKnown,
        canadianRetailValueCents: prize.canadianRetailValueCents,
      });
    });

    return clone(existing);
  }

  const campaignId = generateId("camp");
  const campaign: Campaign = {
    id: campaignId,
    merchantId: input.merchantId,
    title: input.title,
    subtitle: input.subtitle,
    goalType: input.goalType,
    emailCaptureEnabled: input.emailCaptureEnabled,
    googleClickRequired: input.googleClickRequired ?? false,
    googleClickAcceptanceId: input.googleClickAcceptanceId,
    ctaLabel: input.ctaLabel,
    successMetric: input.successMetric,
    targetUrl: input.targetUrl,
    isActive: input.isActive,
    accent: input.accent,
    gameType: input.gameType,
    logoMode: input.logoMode,
    logoText: input.logoText,
    logoUrl: input.logoUrl,
    createdAt: new Date().toISOString(),
    presentation: input.presentation,
    actions: input.actions,
    rewardRules: input.rewardRules,
    canadianContest: publishedContest,
  };

  store.campaigns.unshift(campaign);

  prizeInputs.forEach((prize) => {
    store.prizes.push({
      id: prize.id ?? generateId("prize"),
      campaignId,
      label: prize.label,
      totalQuantity: prize.totalQuantity ?? null,
      remainingQuantity: prize.totalQuantity ?? null,
      probability: prize.probability,
      estimatedUnitCost: prize.estimatedUnitCost,
      purchaseRequired: Boolean(prize.purchaseRequired),
      usageConditions: prize.usageConditions,
      estimatedUnitCostKnown: prize.estimatedUnitCostKnown,
      canadianRetailValueCents: prize.canadianRetailValueCents,
    });
  });

  return clone(campaign);
}

function deleteCampaignInMemory(id: string) {
  const campaign = getCampaign(id);

  if (!campaign) {
    throw new Error("Campagne introuvable");
  }

  store.events = store.events.filter((event) => event.campaignId !== id);
  store.leads = store.leads.filter((lead) => lead.campaignId !== id);
  store.prizes = store.prizes.filter((prize) => prize.campaignId !== id);
  store.campaigns = store.campaigns.filter((item) => item.id !== id);

  return clone(campaign);
}

function duplicateCampaignInMemory(id: string, merchantId = merchantSeed.id) {
  const campaign = store.campaigns.find((item) => item.id === id && item.merchantId === merchantId);

  if (!campaign) {
    throw new Error("Campagne introuvable");
  }

  const campaignId = generateId("camp");
  const duplicate: Campaign = {
    ...clone(campaign),
    ...buildDuplicatedGoogleClickSetting(campaign),
    googleClickAcceptanceId: undefined,
    id: campaignId,
    title: `${campaign.title} (copie)`,
    canadianContest: campaign.canadianContest
      ? { contactEmail: campaign.canadianContest.contactEmail, timeZone: campaign.canadianContest.timeZone }
      : undefined,
    isActive: false,
    createdAt: new Date().toISOString(),
    actions: campaign.actions.map((action) => ({
      ...action,
      id: generateId("action"),
    })),
  };

  store.campaigns.unshift(duplicate);
  store.prizes
    .filter((prize) => prize.campaignId === id)
    .forEach((prize) => {
      store.prizes.push({
        ...clone(prize),
        id: generateId("prize"),
        campaignId,
        remainingQuantity: prize.totalQuantity,
      });
    });

  return clone(duplicate);
}

function toggleCampaignInMemory(id: string, isActive: boolean) {
  const campaign = getCampaign(id);

  if (!campaign) {
    throw new Error("Campagne introuvable");
  }

  if (isActive && campaign.canadianContest) {
    const error = getCanadianContestPublicationError(campaign.canadianContest, getCampaignPrizes(id));
    if (error) throw new Error(error);
    campaign.canadianContest.publishedAt ??= new Date().toISOString();
  }
  campaign.isActive = isActive;

  return clone(campaign);
}

export async function recordEvent(
  campaignId: string,
  eventType: CampaignEvent["eventType"],
  leadId?: string,
  metadata?: CampaignEvent["metadata"],
) {
  if (getDataBackend("l'enregistrement d'un événement campagne") === "supabase") {
    return recordEventInSupabase(campaignId, eventType, leadId, metadata);
  }

  if (isMarketingClick(eventType) && typeof metadata?.eventId === "string") {
    const { actionId, eventId } = metadata;
    const action = getCampaign(campaignId)?.actions.find(item => item.id === actionId);
    if (!action) throw new Error("Action indisponible");
    metadata = { ...metadata, actionKind: action.kind };
    const existing = store.events.find(e => e.campaignId === campaignId && isMarketingClick(e.eventType) &&
      e.metadata?.eventId === eventId);
    if (existing) {
      if (existing.eventType !== eventType || existing.metadata?.actionId !== actionId) throw new Error("Événement incompatible");
      return clone(existing);
    }
  }

  return recordEventInMemory(campaignId, eventType, leadId, metadata);
}

export async function recordDrawSessionParticipation(campaignId: string, sessionId: string) {
  if (getDataBackend("l'enregistrement d'une participation") === "supabase") {
    const { data, error } = await getSupabaseAdmin().rpc("record_draw_session_participation", {
      p_campaign_id: campaignId, p_session_id: sessionId,
    });
    if (error) throw new Error("Enregistrement de la participation indisponible.");
    return data === true;
  }
  const session = store.drawSessions.find((item) => item.id === sessionId && item.campaignId === campaignId);
  if (!session || session.isPreview) return false;
  const context = marketingContextBySession.get(sessionId);
  if (!context?.visitId && session.status === "completed" && store.events.some((event) =>
      event.campaignId === campaignId && event.eventType === "lead_created" &&
      event.metadata?.sessionId === sessionId)) return true;
  if (store.events.some((event) => event.campaignId === campaignId &&
      event.eventType === "game_played" && event.metadata?.sessionId === sessionId)) return true;
  const campaign = getCampaign(campaignId);
  if (!campaign?.isActive || campaign.gameType !== "scratch" ||
      (session.status !== "pending" && session.status !== "completed") || Date.parse(session.expiresAt) <= Date.now()) return false;
  recordEventInMemory(campaignId, "game_played", undefined, { sessionId, trigger: "first_touch", ...context });
  return true;
}

export const getPublicCampaign = cache(async function getPublicCampaign(
  id: string,
  participantToken?: string,
) {
  if (getDataBackend("la lecture d'une campagne publique") === "supabase") {
    return getSupabasePublicCampaign(id, participantToken);
  }

  return getPublicCampaignFromMemory(id);
});

/**
 * Loads a campaign for an explicitly requested preview, including drafts.
 * Drafts never go through the regular public campaign reader.
 */
export const getCampaignPreview = cache(async function getCampaignPreview(
  id: string,
  fallbackMerchant?: Merchant,
) {
  if (getDataBackend("la lecture d'une prévisualisation campagne") === "supabase") {
    return getSupabasePublicCampaign(id, undefined, true, fallbackMerchant);
  }

  const performance = getCampaignPerformanceFromMemory(id);
  if (!performance) return null;
  if (fallbackMerchant && performance.merchant.id !== fallbackMerchant.id) return null;

  const marketingActions = performance.campaign.actions.filter((action) => action.kind !== "crm");
  return toPublicCampaign(
    performance.campaign,
    marketingActions.length ? [marketingActions[0]] : [],
  );
});

export const getCampaignPerformance = cache(async function getCampaignPerformance(campaignId: string, fallbackMerchant?: Merchant) {
  if (getDataBackend("la lecture des performances campagne") === "supabase") {
    return getSupabaseCampaignPerformance(campaignId, fallbackMerchant);
  }

  return getCampaignPerformanceFromMemory(campaignId);
});

export const getCampaignSetupPerformance = cache(async function getCampaignSetupPerformance(
  campaignId: string,
  fallbackMerchant?: Merchant,
) {
  if (getDataBackend("la lecture du paramétrage campagne") === "supabase") {
    return getCachedSupabaseCampaignSetupPerformance(campaignId, fallbackMerchant);
  }

  const performance = getCampaignPerformanceFromMemory(campaignId);
  if (!performance) return null;

  const assignedPrizeIds = store.leads.flatMap((lead) =>
    lead.campaignId === campaignId && lead.prizeId ? [lead.prizeId] : [],
  );
  return { ...performance, assignedPrizeIds: [...new Set(assignedPrizeIds)] };
});

export const getMerchantDashboard = cache(async function getMerchantDashboard(
  merchantId = merchantSeed.id,
  fallbackMerchant?: Merchant,
) {
  if (getDataBackend("la lecture du dashboard marchand") === "supabase") {
    return getSupabaseMerchantDashboard(
      await resolveMerchantForSupabase(merchantId, fallbackMerchant),
    );
  }

  return getMerchantDashboardFromMemory(merchantId, fallbackMerchant);
});

export const getMerchantWorkspaceDashboard = cache(async function getMerchantWorkspaceDashboard(
  locations: readonly MerchantLocationAccess[],
  activeMerchant: Merchant,
) {
  const dashboards = await Promise.all(
    locations.map(({ merchant }) => getMerchantDashboard(merchant.id, merchant)),
  );
  const campaigns = dashboards.flatMap((dashboard) => dashboard.campaigns);
  const prizeInventory = dashboards.flatMap((dashboard) => dashboard.prizeInventory);
  const activityByDay = new Map<string, { scans: number; participations: number }>();
  dashboards.forEach((dashboard) => {
    dashboard.activityPoints.forEach((point) => {
      const current = activityByDay.get(point.label) ?? { scans: 0, participations: 0 };
      activityByDay.set(point.label, {
        scans: current.scans + point.scans,
        participations: current.participations + point.participations,
      });
    });
  });

  return {
    merchant: activeMerchant,
    campaigns,
    prizeInventory,
    totalLeads: dashboards.reduce((total, dashboard) => total + dashboard.totalLeads, 0),
    totalRedeemed: dashboards.reduce((total, dashboard) => total + dashboard.totalRedeemed, 0),
    averageConversion: globalConversion(campaigns),
    activityPoints: [...activityByDay.entries()].map(([label, values]) => ({ label, ...values })),
  } satisfies MerchantDashboardData;
});

export const getMerchantCampaignList = cache(async function getMerchantCampaignList(
  merchantId = merchantSeed.id,
  fallbackMerchant?: Merchant,
) {
  if (getDataBackend("la lecture de la liste des campagnes") === "supabase") {
    return getCachedSupabaseMerchantCampaignList(merchantId);
  }

  return getMerchantDashboardFromMemory(merchantId, fallbackMerchant).campaigns
    .map(({ campaign, kpis }): CampaignListItem => ({
      id: campaign.id, title: campaign.title, subtitle: campaign.subtitle,
      gameType: campaign.gameType, isActive: campaign.isActive,
      games: kpis.games, wins: kpis.wins, redeemed: kpis.redeemed,
    }));
});

export const getMerchantCampaignLibrary = cache(async function getMerchantCampaignLibrary(
  merchantId = merchantSeed.id,
  fallbackMerchant?: Merchant,
) {
  if (getDataBackend("la lecture de la bibliothèque de campagnes") === "supabase") {
    return getCachedSupabaseMerchantCampaignLibrary(fallbackMerchant?.id ?? merchantId);
  }

  return getMerchantCampaignLibraryFromMemory(merchantId, fallbackMerchant);
});

export const getMerchantLeads = cache(async function getMerchantLeads(merchantId = merchantSeed.id, campaignId?: string) {
  if (getDataBackend("la lecture des leads") === "supabase") {
    return getSupabaseMerchantLeads(merchantId, campaignId);
  }

  const allowedCampaignIds = new Set(store.campaigns.filter(c => c.merchantId === merchantId).map(c => c.id));
  return getMerchantLeadsFromMemory(campaignId).filter(l => allowedCampaignIds.has(l.campaignId));
});

export async function rememberPublicCampaignParticipant(
  campaignId: string,
  email: string,
  token: string,
) {
  if (getDataBackend("la mémorisation du parcours joueur") === "supabase") {
    return createPublicCampaignIdentity(campaignId, email, token);
  }
  return token;
}

export const findMerchantLeadCampaign = cache(async function findMerchantLeadCampaign(
  merchantId = merchantSeed.id,
  query = "",
) {
  if (getDataBackend("la recherche d'un lead") === "supabase") {
    return findSupabaseMerchantLeadCampaign(merchantId, query);
  }

  const normalizedQuery = query.trim().toLowerCase();
  return (
    getMerchantLeadsFromMemory().find((lead) =>
      [lead.redemptionCode ?? "", lead.email, lead.firstName]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery),
    )?.campaignId ?? null
  );
});

export const getMerchantRecentLeads = cache(async function getMerchantRecentLeads(
  merchantId = merchantSeed.id,
  limit = 5,
  query = "",
) {
  if (getDataBackend("la lecture des leads récents") === "supabase") {
    return measureServerStage("data.recent-contacts", () => getSupabaseMerchantRecentLeads(merchantId, limit, query));
  }

  const normalizedQuery = query.trim().toLowerCase();

  const campaignIds = new Set(store.campaigns
    .filter((campaign) => campaign.merchantId === merchantId)
    .map((campaign) => campaign.id));
  return getMerchantLeadsFromMemory()
    .filter((lead) => campaignIds.has(lead.campaignId))
    .filter((lead) =>
      normalizedQuery
        ? `${lead.firstName} ${lead.email} ${lead.campaignTitle}`.toLowerCase().includes(normalizedQuery)
        : true,
    )
    .slice(0, limit);
});

export async function getResultsCampaignLibrary(merchant: Merchant) {
  if (getDataBackend("la lecture du sélecteur de résultats") === "supabase") {
    return getSupabaseMerchantCampaignLibrary(merchant.id, true);
  }

  return getMerchantCampaignLibraryFromMemory(merchant.id, merchant);
}

export async function getCampaignResultsKpis(campaignId: string, merchant: Merchant) {
  if (getDataBackend("la lecture des indicateurs de résultats") === "supabase") {
    return getSupabaseResultsKpis(merchant.id, campaignId);
  }

  const performance = getCampaignPerformanceFromMemory(campaignId);
  return performance?.campaign.merchantId === merchant.id ? performance.kpis : null;
}

export async function getCampaignResults(
  campaignId: string,
  merchant: Merchant,
  options: { leadLimit?: number; leadOffset?: number; query?: string; emailStatus?: "attention" } = {},
) {
  if (getDataBackend("la lecture des données campagne") === "supabase") {
    return measureServerStage("data.results", () => getSupabaseCampaignResults(campaignId, merchant, options));
  }

  const view = getCampaignDataViewFromMemory(campaignId, options);
  return view?.performance.campaign.merchantId === merchant.id ? splitCampaignDataView(view) : null;
}

export const getMerchantSupportOverview = cache(async function getMerchantSupportOverview(
  merchantId = merchantSeed.id,
  fallbackMerchant?: Merchant,
  options: { includeAllMerchants?: boolean } = {},
) {
  if (getDataBackend("la lecture de la supervision") === "supabase") {
    return getSupabaseMerchantSupportOverview(
      await resolveMerchantForSupabase(merchantId, fallbackMerchant),
      options,
    );
  }

  const leads = getMerchantLeadsFromMemory();
  const campaigns = getMerchantDashboardFromMemory(merchantId, fallbackMerchant).campaigns;
  const campaignTitleById = new Map(campaigns.map((item) => [item.campaign.id, item.campaign.title]));

  const pendingClaims: MerchantSupportOverview["pendingClaims"] = leads
    .filter((lead) => lead.status === "claimed" && Boolean(lead.redemptionCode))
    .slice(0, 30)
    .map((lead) => ({
      leadId: lead.id,
      campaignId: lead.campaignId,
      campaignTitle: campaignTitleById.get(lead.campaignId) ?? "Campagne",
      firstName: lead.firstName,
      email: lead.email,
      prizeLabel: lead.prizeLabel,
      redemptionCode: lead.redemptionCode ?? "",
      status: "claimed",
      availableAt: lead.rewardAvailableAt,
      expiresAt: lead.rewardExpiresAt,
    }));

  return {
    failedEmails: [],
    handledEmails: [],
    activeEmailCount: 0,
    webhooks: [],
    pendingClaims,
    businessLogs: getMemorySupportLogs()
      .filter((entry) => options.includeAllMerchants || entry.payload?.merchantId === merchantId)
      .slice(0, 50)
      .map((entry) => ({
        id: entry.id,
        createdAt: entry.createdAt,
        level: entry.level,
        event: entry.event,
        merchantId:
          typeof entry.payload?.merchantId === "string" ? entry.payload.merchantId : undefined,
        campaignId:
          typeof entry.payload?.campaignId === "string" ? entry.payload.campaignId : undefined,
        leadId: typeof entry.payload?.leadId === "string" ? entry.payload.leadId : undefined,
        email:
          typeof entry.payload?.email === "string"
            ? entry.payload.email
            : typeof entry.payload?.recipientEmail === "string"
              ? entry.payload.recipientEmail
              : undefined,
        redemptionCode:
          typeof entry.payload?.redemptionCode === "string"
            ? entry.payload.redemptionCode
            : undefined,
        summary:
          typeof entry.payload?.error === "string"
            ? entry.payload.error
            : typeof entry.payload?.status === "string"
              ? entry.payload.status
              : undefined,
      })),
  };
});

export async function drawForLead(input: DrawRequest, fallbackMerchant?: Merchant) {
  if (getDataBackend("la participation à un jeu") === "supabase") {
    const merchant =
      fallbackMerchant ?? (await resolveCampaignMerchantForSupabase(input.campaignId));
    return drawForLeadInSupabase(input, merchant);
  }

  return drawForLeadFromMemory(input);
}

export function toPublicDrawResult(result: DrawResultWithEmailContext): PublicDrawResult {
  const { rewardEmailAppointmentUrl, rewardEmailMerchantId, ...publicResult } = result;
  void rewardEmailAppointmentUrl;
  void rewardEmailMerchantId;
  return {
    ...publicResult,
    campaign: { actions: result.campaign.actions },
  };
}

export async function createDrawSession(
  input: CreateDrawSessionRequest,
  fallbackMerchant?: Merchant,
) {
  if (getDataBackend("la préparation d'une partie") === "supabase") {
    return createDrawSessionInSupabase(input, fallbackMerchant);
  }

  return createDrawSessionFromMemory(input);
}

export async function finalizeDrawSession(
  input: FinalizeDrawSessionRequest,
  fallbackMerchant?: Merchant,
) {
  if (getDataBackend("la finalisation d'une partie") === "supabase") {
    return finalizeDrawSessionInSupabase(input, fallbackMerchant);
  }

  return finalizeDrawSessionFromMemory(input);
}

export async function markActionConfirmed(leadId: string, campaignId?: string) {
  if (getDataBackend("la confirmation d'une action marketing") === "supabase") {
    return markActionConfirmedInSupabase(leadId, campaignId);
  }

  return markActionConfirmedInMemory(leadId, campaignId);
}

export async function redeemLeadPrize(input: {
  leadId: string;
  merchantId: string;
  operatorUserId: string;
  purchaseConfirmed: boolean;
}) {
  if (getDataBackend("le retrait d'un lot") === "supabase") {
    return mutateMerchantLeadPrizeInSupabase({ ...input, action: "redeem" });
  }

  const lead = findMerchantLeadInMemory(input.leadId, input.merchantId);
  return lead ? redeemLeadPrizeInMemory(lead, input) : null;
}

export async function findMerchantLeadByRedemptionCode(merchantId: string, code: string) {
  if (getDataBackend("la recherche caisse d'un code") === "supabase") {
    return (
      (await findSupabasePreviewRedemptionContextByCode(code, merchantId)) ??
      (await findSupabaseMerchantLeadByRedemptionCode(merchantId, code))
    );
  }

  const previewContext = await getPublicRedemptionContext(code);
  if (previewContext?.isPreview && previewContext.merchantId === merchantId) {
    return previewContext;
  }
  return findMerchantLeadByRedemptionCodeInMemory(merchantId, code);
}

export async function redeemMerchantLeadPrizeFromCashier(input: {
  leadId: string;
  merchantId: string;
  operatorUserId: string;
  purchaseConfirmed: boolean;
  idempotencyKey: string;
  forceRedemption?: boolean;
  forceReason?: string;
}) {
  if (input.forceRedemption && (input.forceReason?.trim().length ?? 0) < 8) {
    throw new Error("Un motif d'au moins 8 caractères est requis pour forcer un retrait hors période.");
  }
  if (getDataBackend("le retrait caisse d'un lot") === "supabase") {
    const previewContext = await findSupabasePreviewRedemptionContextByLeadId(
      input.leadId,
      input.merchantId,
    );
    if (previewContext?.isPreview) {
      const redeemed = await redeemSupabasePreviewParticipation({
          leadId: input.leadId,
        merchantId: input.merchantId,
        purchaseConfirmed: input.purchaseConfirmed,
        forceRedemption: input.forceRedemption,
        });
      if (!redeemed) throw new Error("Gain de prévisualisation introuvable");
      return redeemed;
    }
    return redeemSupabaseCashierLeadPrize(input);
  }

  const previewLead = store.previewLeads.find((item) => item.id === input.leadId);
  if (previewLead) {
    const redeemed = await redeemPreviewLeadInMemory({
      leadId: input.leadId,
      merchantId: input.merchantId,
      purchaseConfirmed: input.purchaseConfirmed,
      forceRedemption: input.forceRedemption,
    });
    if (!redeemed) throw new Error("Gain de prévisualisation introuvable");
    return redeemed;
  }
  return redeemMerchantLeadPrizeInMemory(input);
}

export async function resetLeadPrize(leadId: string, merchantId: string) {
  if (getDataBackend("la réinitialisation d'un lot") === "supabase") {
    return mutateMerchantLeadPrizeInSupabase({ leadId, merchantId, action: "reset" });
  }

  const lead = findMerchantLeadInMemory(leadId, merchantId);
  return lead ? resetLeadPrizeInMemory(lead) : null;
}

export async function updatePrizeStock(prizeId: string, remainingQuantity: number | null) {
  if (getDataBackend("la mise à jour du stock d'un lot") === "supabase") {
    return updatePrizeStockInSupabase(prizeId, remainingQuantity);
  }

  return updatePrizeStockInMemory(prizeId, remainingQuantity);
}

export async function resetPrizeStock(prizeId: string) {
  if (getDataBackend("la remise à zéro du stock d'un lot") === "supabase") {
    return resetPrizeStockInSupabase(prizeId);
  }

  return resetPrizeStockInMemory(prizeId);
}

export async function updateCampaignSetup(input: CampaignSetupInput) {
  assertCampaignCanPublish(input);

  if (getDataBackend("la mise à jour d'une campagne") === "supabase") {
    const campaignId = await updateCampaignSetupInSupabase(input);
    invalidateCampaignNavigationCache(input.merchantId, campaignId);
    return getCampaignPerformance(
      campaignId,
      await resolveMerchantForSupabase(input.merchantId),
    );
  }

  return updateCampaignSetupInMemory(input);
}

export async function saveCampaignSetup(input: CampaignSetupInput, defaultContestEmail?: string) {
  assertCampaignCanPublish(input);

  if (getDataBackend("la mise à jour d'une campagne") === "supabase") {
    const campaignId = await updateCampaignSetupInSupabase(input, defaultContestEmail);
    invalidateCampaignNavigationCache(input.merchantId, campaignId);
    return campaignId;
  }

  const previous = input.id ? getCampaign(input.id) : undefined;
  const required = input.googleClickRequired ?? previous?.googleClickRequired ?? false;
  const acceptance = input.googleClickAcceptanceId ?? previous?.googleClickAcceptanceId;
  if (required && !hasLocalGoogleClickAcceptance(acceptance, input.merchantId)) throw new Error("Acceptez l’avertissement Google avant d’activer cette option.");
  return updateCampaignSetupInMemory(input, defaultContestEmail).id;
}

export async function updateCampaignPosterSettings(
  campaignId: string,
  poster: CampaignPosterSettings,
  merchantId?: string,
  wheelSubtitle?: string,
) {
  if (getDataBackend("la mise à jour des réglages d'affiche") === "supabase") {
    if (!merchantId) {
      throw new Error("Marchand introuvable");
    }

    await updateCampaignPosterSettingsInSupabase(campaignId, merchantId, poster, wheelSubtitle);
    invalidateCampaignNavigationCache(merchantId, campaignId);
    return null;
  }

  const campaign = getCampaign(campaignId);
  if (!campaign || (merchantId && campaign.merchantId !== merchantId)) {
    throw new Error("Campagne introuvable");
  }

  campaign.presentation = {
    ...campaign.presentation,
    layout: wheelSubtitle === undefined
      ? campaign.presentation.layout
      : { ...campaign.presentation.layout, wheelSubtitle: wheelSubtitle.trim() },
    poster,
  };

  return clone(campaign);
}

export async function updateCampaignVisualSupportSettings(
  campaignId: string,
  format: VisualSupportFormat,
  settings: VisualSupportSettings,
  merchantId?: string,
) {
  if (getDataBackend("la mise à jour des supports visuels") === "supabase") {
    if (!merchantId) throw new Error("Marchand introuvable");
    await updateCampaignVisualSupportsInSupabase(campaignId, merchantId, format, settings);
    invalidateCampaignNavigationCache(merchantId, campaignId);
    return null;
  }

  const campaign = getCampaign(campaignId);
  if (!campaign || (merchantId && campaign.merchantId !== merchantId)) {
    throw new Error("Jeu introuvable");
  }

  const visualSupports: CampaignVisualSupports = {
    ...campaign.presentation.visualSupports,
    [format]: settings,
  };
  campaign.presentation = { ...campaign.presentation, visualSupports };
  return clone(campaign);
}

export async function toggleCampaign(id: string, isActive: boolean, merchantId?: string) {
  if (getDataBackend("la campagne") === "supabase") {
    if (merchantId) {
      await toggleCampaignForMerchantInSupabase(id, isActive, merchantId);
      invalidateCampaignNavigationCache(merchantId, id);
      return null;
    }

    await toggleCampaignInSupabase(id, isActive);
    invalidateCampaignNavigationCache(undefined, id);
    return null;
  }

  return toggleCampaignInMemory(id, isActive);
}

export async function deleteCampaign(id: string, merchantId?: string) {
  if (getDataBackend("la suppression d'une campagne") === "supabase") {
    if (merchantId) {
      await deleteCampaignForMerchantInSupabase(id, merchantId);
      invalidateCampaignNavigationCache(merchantId, id);
      return null;
    }

    await deleteCampaignInSupabase(id);
    invalidateCampaignNavigationCache(undefined, id);
    return null;
  }

  return deleteCampaignInMemory(id);
}

export async function duplicateCampaign(id: string, fallbackMerchant: Merchant) {
  if (getDataBackend("la duplication d'une campagne") === "supabase") {
    const campaignId = await duplicateCampaignInSupabase(id, fallbackMerchant);
    invalidateCampaignNavigationCache(fallbackMerchant.id, campaignId);
    return getCampaignPerformance(campaignId, fallbackMerchant);
  }

  return duplicateCampaignInMemory(id, fallbackMerchant.id);
}

export async function duplicateCampaignToLocations(
  id: string,
  userId: string,
  sourceMerchant: Merchant,
  targetLocationIds: string[],
) {
  const uniqueTargetIds = [...new Set(targetLocationIds)].filter((locationId) => locationId !== sourceMerchant.id);
  if (!uniqueTargetIds.length) throw new Error("Sélectionnez au moins un autre site.");

  const usesSupabase = getDataBackend("la duplication multi-site") === "supabase";
  const context = usesSupabase || sourceMerchant.workspaceId
    ? await getMerchantWorkspaceContext(userId, sourceMerchant)
    : { locations: [{ merchant: sourceMerchant, role: "owner" as const }] };
  const sourceAccess = context.locations.find(({ merchant }) => merchant.id === sourceMerchant.id);
  if (!sourceAccess || !["owner", "admin", "manager"].includes(sourceAccess.role)) throw new Error("Accès à la campagne source refusé.");
  const targetMerchants = context.locations
    .map(({ merchant }) => merchant)
    .filter((merchant) => uniqueTargetIds.includes(merchant.id));
  if (targetMerchants.length !== uniqueTargetIds.length) throw new Error("Un site sélectionné n'est pas accessible.");

  if (usesSupabase) {
    const duplicatedIds = [];
    for (const targetMerchant of targetMerchants) {
      duplicatedIds.push(await duplicateCampaignToMerchantInSupabase(id, sourceMerchant, targetMerchant));
    }
    return duplicatedIds;
  }

  const source = store.campaigns.find((campaign) => campaign.id === id && campaign.merchantId === sourceMerchant.id);
  if (!source) throw new Error("Campagne source introuvable.");
  return targetMerchants.map((targetMerchant) => {
    const duplicate = duplicateCampaignInMemory(id, sourceMerchant.id);
    const created = store.campaigns.find((campaign) => campaign.id === duplicate.id);
    if (created) {
      created.merchantId = targetMerchant.id;
      created.title = `${source.title} · ${targetMerchant.city ?? targetMerchant.companyName}`;
    }
    return duplicate.id;
  });
}
