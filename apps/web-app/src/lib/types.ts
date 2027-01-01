export type GoalType = "lead_capture" | "review_prompt" | "social_follow";
export type GameType = "wheel" | "scratch";
export type TextAlign = "left" | "center" | "right";
export type TextFont =
  | "roboto"
  | "geogrotesque"
  | "comfortaa"
  | "days-one"
  | "delius-unicase"
  | "lato"
  | "lobster"
  | "pacifico"
  | "syncopate"
  // Conservé pour lire les campagnes créées avant le nouveau catalogue.
  | "anton"
  | "display"
  | "serif"
  | "cormorant"
  | "playfair"
  | "dm-sans"
  | "poppins"
  | "bodoni"
  | "space-grotesk"
  | "fredoka"
  | "inter"
  | "bebas"
  // Conservé pour lire les campagnes créées avant la refonte des polices.
  | "sans";
export type LogoMode = "none" | "image" | "text";
export type ButtonSize = "sm" | "md" | "lg";
export type BackgroundMode = "color" | "image" | "gradient";
export type StaticBackgroundMode = "color" | "image";
export type BackgroundGradientDirection = "horizontal" | "vertical" | "diagonal-up" | "diagonal-down";
export type VisualSupportFormat = "portrait" | "square";
export type VisualSupportTemplateId = "plv-personnalisable" | "flyer-poke-graisse-700" | "flyer-poke-carre-v2" | "flyer-repas-okado-g700-assombri" | "affiche-cadeau-v9" | "affiche-botanique" | "affiche-elegance" | "affiche-jeu-ticket" | "affiche-basique";

export interface VisualSupportSettings {
  templateId: VisualSupportTemplateId;
  primaryColor: string;
  templateColors: Partial<Record<VisualSupportTemplateId, string>>;
  templateSecondaryColors?: Partial<Record<VisualSupportTemplateId, string>>;
  templateHeadlines: Partial<Record<VisualSupportTemplateId, string>>;
  templateImageUrls: Partial<Record<VisualSupportTemplateId, string>>;
  secondaryColor: string;
  backgroundImageUrl: string;
  headline: string;
  bubbleText?: string;
  leftLabel: string;
  rightLabel: string;
  bottomLabel: string;
}

export type CampaignVisualSupports = Partial<Record<VisualSupportFormat, VisualSupportSettings>>;
export type PosterBackgroundMotif = "plain" | "soft-gradient" | "terracotta";
export type PosterTemplateId =
  | "classic-wheel"
  | "soft-gradient-wheel"
  | "terracotta-wheel"
  | "premium-wheel"
  | "botanical-wheel"
  | "botanical-editorial-poster"
  | "pastel-editorial-wheel"
  | "ivory-editorial-wheel"
  | "christmas-rose-poster"
  | "christmas-sage-poster";
export type GamePageTemplateId =
  | "travel-sunset-drive"
  | "travel-elegant"
  | "travel-tropical"
  | "travel-roadtrip"
  | "travel-scratch-sunset-drive"
  | "travel-scratch-elegant"
  | "travel-scratch-tropical"
  | "travel-scratch-roadtrip"
  | "scratch-christmas-rose"
  | "scratch-halloween-gold"
  | "scratch-christmas-natural"
  | "scratch-christmas-traditional"
  | "scratch-christmas-evergreen"
  | "scratch-christmas-champagne"
  | "scratch-christmas-retro"
  | "scratch-christmas-noir-or"
  | "christmas-rose"
  | "christmas-natural"
  | "christmas-traditional"
  | "halloween-gold"
  | "classic"
  | "restaurant-pop"
  | "signature-glossy"
  | "cocorico-wheel"
  | "cocorico-duo-wheel"
  | "rose-institut"
  | "beauty-rose"
  | "beauty-nude"
  | "beauty-botanical"
  | "beauty-pop"
  | "beauty-editorial"
  | "beauty-tech"
  | "cosmic-orbit"
  | "sunburst-festival"
  | "scratch-vault"
  | "scratch-confetti"
  | "scratch-coral"
  | "scratch-lilac"
  | "scratch-sunburst"
  | "scratch-nude-classic"
  | "beauty-scratch-nude"
  | "beauty-scratch-botanical"
  | "beauty-scratch-noir-or"
  | "beauty-scratch-lilas"
  | "beauty-scratch-corail";
export type ActionKind =
  | "google"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "tripadvisor"
  | "crm"
  | "custom";

export type LeadStatus = "claimed" | "redeemed" | "expired" | "lost";
export type RewardEmailDeliveryStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "bounced"
  | "complained"
  | "suppressed"
  | "failed";

export type MerchantSubscriptionStatus =
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "unpaid"
  | "incomplete"
  | "incomplete_expired"
  | "paused";

export type MerchantLocationStatus = "active" | "archived";
export type MerchantWorkspaceRole = "owner" | "admin" | "manager" | "cashier" | "analyst";

export interface MerchantWorkspace {
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  stripeSubscriptionStatus?: MerchantSubscriptionStatus;
  subscriptionCancelAtPeriodEnd?: boolean;
  id: string;
  name: string;
  slug: string;
  defaultTimeZone: string;
  createdAt: string;
}

export type EventType =
  | "scan"
  | "form_started"
  | "form_validated"
  | "lead_created"
  | "review_clicked"
  | "review_confirmed"
  | "social_clicked"
  | "game_played"
  | "game_lost"
  | "prize_won"
  | "prize_redeemed"
  | "prize_expired"
  | "prize_reset";

export interface PrizeSuggestion {
  id: string;
  industry: string;
  industrySubsector?: string;
  label: string;
  description: string;
  probability: number;
  estimatedUnitCost: number;
  icon: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Merchant {
  id: string;
  workspaceId?: string;
  locationCode?: string;
  locationStatus?: MerchantLocationStatus;
  companyName: string;
  logoText: string;
  logoUrl?: string;
  industry?: string;
  industrySubsector?: string;
  restaurantType?: string;
  city?: string;
  address?: string;
  contactName?: string;
  phone?: string;
  restaurantEmail?: string;
  websiteUrl?: string;
  appointmentUrl?: string;
  onboardingCompleted?: boolean;
  preferredGoals?: string[];
  diffusionSupport?: string[];
  googleReviewUrl?: string;
  googlePlaceName?: string;
  googlePlaceAddress?: string;
  googlePlaceRating?: number;
  googlePlaceReviewCount?: number;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  tripadvisorUrl?: string;
  customLinkUrl?: string;
  timeZone?: string;
  defaultPrizeCost?: number;
  redemptionPinConfigured?: boolean;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  stripeSubscriptionStatus?: MerchantSubscriptionStatus;
  trialStartDate?: string;
  trialEndDate?: string;
  subscriptionCurrentPeriodEnd?: string;
  subscriptionCancelAtPeriodEnd?: boolean;
  stripeScheduledCancelAt?: string;
  stripeSyncedAt?: string;
  stripeCollectionPaused?: boolean;
  stripePaymentMethodPresent?: boolean;
  stripeLatestInvoiceStatus?: string;
  stripeLatestPaymentStatus?: string;
  stripeLatestInvoiceCurrency?: string;
  stripeLatestInvoiceExcludingTax?: number;
  stripeLatestInvoiceTax?: number;
  stripeLatestInvoiceTotal?: number;
  stripeLatestInvoicePaid?: number;
  stripeLastPaidInvoiceAt?: string;
  createdAt: string;
}

export interface MerchantRedemptionPinState {
  value: string | null;
  configured: boolean;
  recoverable: boolean;
}

export interface MerchantBillingSummary {
  trialStartDate?: string;
  trialEndDate?: string;
  subscriptionStatus?: MerchantSubscriptionStatus;
  subscriptionCurrentPeriodEnd?: string;
  subscriptionCancelAtPeriodEnd: boolean;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  hasPaymentMethodOnFile: boolean | undefined;
  stripeScheduledCancelAt?: string;
  stripeSyncedAt?: string;
  stripeCollectionPaused?: boolean;
  stripeLatestInvoiceStatus?: string;
  stripeLatestPaymentStatus?: string;
  stripeLatestInvoiceCurrency?: string;
  stripeLatestInvoiceExcludingTax?: number;
  stripeLatestInvoiceTax?: number;
  stripeLatestInvoiceTotal?: number;
  stripeLatestInvoicePaid?: number;
  stripeLastPaidInvoiceAt?: string;
  isTrialActive: boolean;
  isSubscribed: boolean;
  isPastDue: boolean;
  isBillingLocked: boolean;
  daysLeftInTrial: number;
  nextBillingDate?: string;
}

export type AffiliateAccountStatus = "active" | "disabled";
export type AffiliateReferralStatus = "registered" | "trialing" | "active" | "canceled";
export type AffiliateCommissionStatus = "pending" | "payable" | "paid" | "void";

export interface AffiliateAccount {
  id: string;
  merchantId: string;
  workspaceId: string;
  code: string;
  status: AffiliateAccountStatus;
  commissionRateBps: number;
  commissionDurationMonths: number;
  payoutDetails?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AffiliateReferralItem {
  amountsByCurrency?: import("@/lib/affiliate-money").AffiliateCurrencyAmounts[];
  id: string;
  affiliateMerchantId: string;
  referredMerchantId: string;
  referredMerchantName: string;
  referredMerchantEmail?: string;
  status: AffiliateReferralStatus;
  firstSubscriptionPaidAt?: string;
  commissionEligibleUntil?: string;
  createdAt: string;
  totalCommissionCents: number;
  paidCommissionCents: number;
  pendingCommissionCents: number;
}

export interface AffiliateSummary {
  account: AffiliateAccount;
  referralLinkPath: string;
  totals: {
    amountsByCurrency?: import("@/lib/affiliate-money").AffiliateCurrencyAmounts[];
    referrals: number;
    activeReferrals: number;
    pendingCommissionCents: number;
    paidCommissionCents: number;
    totalCommissionCents: number;
  };
  referrals: AffiliateReferralItem[];
}

export interface AffiliateAdminCommissionItem {
  id: string;
  affiliateMerchantId: string;
  affiliateMerchantName: string;
  referredMerchantId: string;
  referredMerchantName: string;
  stripeInvoiceId: string;
  stripeSubscriptionId?: string;
  invoicePaidAt: string;
  invoiceAmountCents: number;
  commissionAmountCents: number;
  currency: string;
  status: AffiliateCommissionStatus;
  createdAt: string;
}

export interface AffiliateAdminAccountItem {
  amountsByCurrency?: import("@/lib/affiliate-money").AffiliateCurrencyAmounts[];
  id: string;
  merchantId: string;
  workspaceId: string;
  workspaceName: string;
  locationCount: number;
  createdAt: string;
  merchantName: string;
  merchantEmail?: string;
  code: string;
  status: AffiliateAccountStatus;
  commissionRateBps: number;
  commissionDurationMonths: number;
  referralCount: number;
  pendingCommissionCents: number;
  paidCommissionCents: number;
}

export interface AffiliateAdminOverview {
  totals: {
    amountsByCurrency?: import("@/lib/affiliate-money").AffiliateCurrencyAmounts[];
    affiliates: number;
    activeAffiliates: number;
    referrals: number;
    pendingCommissionCents: number;
    payableCommissionCents: number;
    paidCommissionCents: number;
  };
  accounts: AffiliateAdminAccountItem[];
  commissions: AffiliateAdminCommissionItem[];
}

export interface MerchantUser {
  id: string;
  merchantId: string;
  workspaceId?: string;
  role?: MerchantWorkspaceRole;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  createdAt: string;
  /** Avatar supplied by the identity provider (currently Google). */
  avatarUrl?: string;
  authProvider?: "google" | "email";
}

export interface MerchantSignUpInput {
  companyName: string;
  city: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  password: string;
  referralCode?: string;
}

export interface MerchantSignInInput {
  email: string;
  password: string;
}

export interface MerchantOnboardingInput {
  companyName: string;
  industry: string;
  industrySubsector?: string;
  restaurantType: string;
  city: string;
  contactName: string;
  phone: string;
  restaurantEmail: string;
  websiteUrl: string;
  appointmentUrl: string;
  address: string;
  defaultPrizeCost: number;
  preferredGoals: string[];
  diffusionSupport: string[];
  googleReviewUrl: string;
  googlePlaceName?: string;
  googlePlaceAddress?: string;
  googlePlaceRating?: number;
  googlePlaceReviewCount?: number;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  tripadvisorUrl: string;
  customLinkUrl: string;
  redemptionPin?: string;
}

export interface MerchantLocationAccess {
  merchant: Merchant;
  role: MerchantWorkspaceRole;
}

export interface MerchantSessionContext {
  workspace?: MerchantWorkspace;
  locations: MerchantLocationAccess[];
  activeLocationId: string;
}

export interface MerchantAccountSettingsInput {
  companyName: string;
  industry: string;
  industrySubsector?: string;
  restaurantType: string;
  city: string;
  address: string;
  contactName: string;
  phone: string;
  restaurantEmail: string;
  websiteUrl: string;
  appointmentUrl: string;
  googleReviewUrl: string;
  googlePlaceName?: string;
  googlePlaceAddress?: string;
  googlePlaceRating?: number;
  googlePlaceReviewCount?: number;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  tripadvisorUrl: string;
  customLinkUrl: string;
  timeZone: string;
  defaultPrizeCost: number;
  redemptionPin?: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface CampaignAccent {
  ink: string;
  paper: string;
  signal: string;
}

export interface CampaignLogoSettings {
  sizePercent: number;
  marginBottomPx: number;
  align: TextAlign;
  textColor?: string;
}

export interface CampaignBackgroundSettings {
  mode: BackgroundMode;
  color: string;
  imageUrl?: string;
  darkenPercent?: number;
  gradient?: {
    primaryColor: string;
    secondaryColor: string;
    direction: BackgroundGradientDirection;
  };
}

export interface BackgroundLibraryAsset {
  id: string;
  label: string;
  category: string;
  imageUrl: string;
  thumbnailUrl: string;
  source: "built-in" | "uploaded";
  width?: number;
  height?: number;
  createdAt?: string;
}

export interface CampaignHeadingSettings {
  textColor: string;
  fontSizePx: number;
  fontFamily: TextFont;
  fontWeight?: number;
  align: TextAlign;
}

export interface CampaignButtonSettings {
  backgroundColor: string;
  textColor: string;
  borderColor: string;
  size: ButtonSize;
  textSizePx: number;
  isBold: boolean;
}

export interface CampaignLayoutSettings {
  blockSpacingPx: number;
  templateId?: GamePageTemplateId;
  wheelSubtitle?: string;
  scratchSubtitle?: string;
  subtitleSpacingPx?: number;
  wheelTemplateStyles?: Partial<Record<GamePageTemplateId, WheelTemplateStyle>>;
}

export interface WheelTemplateStyle {
  logoBottomSpacingPx?: number;
  wheel: CampaignWheelSettings;
  backgroundColor?: string;
  backgroundMode?: StaticBackgroundMode;
  backgroundImageUrl?: string;
  scratchSignal: string;
  scratchTextColor?: string;
  headingTextColor: string;
  logoTextColor: string;
  headingFontFamily: TextFont;
  headingAlign: TextAlign;
  logoAlign: TextAlign;
  buttonBackgroundColor: string;
  blockSpacingPx?: number;
  subtitleSpacingPx?: number;
}

export interface CampaignWheelSettings {
  rimColor: string;
  winColor: string;
  alternateWinColor: string;
  loseColor: string;
  alternateLoseColor: string;
}

export interface CampaignPosterSettings {
  templateStyles?: Partial<Record<PosterTemplateId, PosterTemplateStyle>>;
  backgroundMotifStyles?: Partial<Record<PosterBackgroundMotif, PosterTemplateStyle>>;
  templateId?: PosterTemplateId;
  wheelPrimaryColorSource?: "campaign" | "poster";
  logoSource?: "wizard" | "poster";
  logoMode?: LogoMode;
  logoText?: string;
  logoUrl?: string;
  logoSizePercent: number;
  logoBottomMarginPx: number;
  posterSubtitleEnabled?: boolean;
  backgroundMode?: StaticBackgroundMode;
  backgroundMotif?: PosterBackgroundMotif;
  backgroundColor?: string;
  backgroundImageUrl?: string;
  headline: string;
  headlineTextColor: string;
  headlineFontSizePx: number;
  headlineFontFamily: TextFont;
  wheel: CampaignWheelSettings;
  footerBackgroundColor: string;
}

export type PosterTemplateStyle = Pick<CampaignPosterSettings,
  "backgroundMode" | "backgroundColor" | "backgroundImageUrl" |
  "headlineTextColor" | "headlineFontSizePx" | "headlineFontFamily" | "wheel" | "wheelPrimaryColorSource"
>;

export interface CampaignEmailSettings {
  senderName: string;
  replyTo: string;
  subject: string;
  preheader: string;
  headline: string;
  body: string;
  buttonLabel: string;
  footerNote: string;
  accentColor: string;
}

export interface CampaignPresentation {
  logo: CampaignLogoSettings;
  background: CampaignBackgroundSettings;
  heading: CampaignHeadingSettings;
  button: CampaignButtonSettings;
  layout: CampaignLayoutSettings;
  wheel: CampaignWheelSettings;
  poster: CampaignPosterSettings;
  visualSupports?: CampaignVisualSupports;
  email: CampaignEmailSettings;
}

export interface CampaignAction {
  id: string;
  kind: ActionKind;
  label: string;
  url: string;
}

export interface CampaignRewardRules {
  rewardExpiryMinutes: number;
  /** @deprecated Purchase requirements are configured on each Prize. */
  purchaseRequired: boolean;
  availableAfterHours: number;
  availabilityDurationDays: number;
  participationIntervalDays: number;
  isWinningEveryTime: boolean;
}

export interface CanadianContestSettings {
  contactEmail: string;
  timeZone?: string;
  publishedAt?: string;
}

export interface Campaign {
  canadianContest?: CanadianContestSettings | null;
  publishedAt?: string;
  googleClickRequired?: boolean;
  googleClickAcceptanceId?: string;
  id: string;
  merchantId: string;
  title: string;
  subtitle: string;
  goalType: GoalType | null;
  /** Collecte l’e-mail et le consentement avant l’accès au jeu. */
  emailCaptureEnabled: boolean;
  ctaLabel: string;
  successMetric: string;
  targetUrl?: string;
  isActive: boolean;
  createdAt: string;
  accent: CampaignAccent;
  gameType: GameType;
  logoMode?: LogoMode;
  logoText?: string;
  logoUrl?: string;
  presentation: CampaignPresentation;
  actions: CampaignAction[];
  rewardRules: CampaignRewardRules;
}

export interface Prize {
  canadianRetailValueCents?: number | null;
  id: string;
  campaignId: string;
  label: string;
  totalQuantity: null | number;
  remainingQuantity: null | number;
  probability: number;
  estimatedUnitCost: number;
  /** False distinguishes an unspecified cost from an explicitly entered zero. */
  estimatedUnitCostKnown?: boolean;
  purchaseRequired: boolean;
  usageConditions?: string;
}

export interface Lead {
  contactPending?: boolean;
  id: string;
  campaignId: string;
  firstName: string;
  email: string;
  phone?: string;
  marketingConsent: boolean;
  consentTimestamp?: string;
  consentPolicyVersion?: string;
  consentSource?: string;
  campaignConfigurationVersion?: string;
  redeemedAt?: string;
  redeemedByUserId?: string;
  purchaseVerified?: boolean;
  prizeId?: string;
  status: LeadStatus | null;
  createdAt: string;
  actionConfirmed: boolean;
  redemptionCode?: string;
  rewardAvailableAt?: string;
  rewardExpiresAt?: string;
  prizeUsageConditions?: string;
  prizeLabelSnapshot?: string;
  isPreview?: boolean;
}

export interface CampaignEvent {
  id: string;
  campaignId: string;
  leadId?: string;
  eventType: EventType;
  metadata?: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface RewardEmailDelivery {
  id: string;
  leadId: string;
  campaignId: string;
  resendEmailId?: string;
  recipientEmail: string;
  senderEmail?: string;
  replyToEmail?: string;
  subject: string;
  status: RewardEmailDeliveryStatus;
  errorMessage?: string;
  bounceType?: string;
  sentAt?: string;
  deliveredAt?: string;
  bouncedAt?: string;
  complainedAt?: string;
  lastEventAt?: string;
  metadata?: Record<string, string | number | boolean | null>;
  createdAt: string;
  updatedAt: string;
}

export interface RewardEmailEvent {
  id: string;
  rewardEmailDeliveryId?: string;
  resendEmailId?: string;
  eventType: string;
  payload?: Record<string, unknown>;
  createdAt: string;
}

export interface MerchantFailedEmailItem {
  deliveryId: string;
  campaignId: string;
  campaignTitle: string;
  leadId: string;
  leadFirstName: string;
  recipientEmail: string;
  status: RewardEmailDeliveryStatus;
  errorMessage?: string;
  lastEventAt: string;
  eventAt: string | null;
  handledAt?: string;
}

export interface MerchantWebhookItem {
  id: string;
  createdAt: string;
  eventType: string;
  resendEmailId?: string;
  campaignTitle?: string;
  recipientEmail?: string;
  deliveryStatus?: RewardEmailDeliveryStatus;
  summary?: string;
}

export interface MerchantPendingClaimItem {
  leadId: string;
  campaignId: string;
  campaignTitle: string;
  firstName: string;
  email: string;
  prizeLabel: string;
  redemptionCode: string;
  status: LeadStatus;
  availableAt?: string;
  expiresAt?: string;
}

export interface MerchantBusinessLogItem {
  id: string;
  createdAt: string;
  level: "info" | "warn" | "error";
  event: string;
  merchantId?: string;
  campaignId?: string;
  leadId?: string;
  email?: string;
  redemptionCode?: string;
  summary?: string;
}

export interface MerchantSupportOverview {
  failedEmails: MerchantFailedEmailItem[];
  handledEmails: MerchantFailedEmailItem[];
  activeEmailCount: number;
  webhooks: MerchantWebhookItem[];
  pendingClaims: MerchantPendingClaimItem[];
  businessLogs: MerchantBusinessLogItem[];
}

export interface PublicCampaignPrize {
  canadianRetailValueCents?: number | null;
  id: string;
  label: string;
  totalQuantity: null | number;
  remainingQuantity: null | number;
  probability: number;
  purchaseRequired: boolean;
}

export type PublicCampaignPresentation = Omit<CampaignPresentation, "poster" | "visualSupports">;

export interface PublicCampaign {
  canadianContest?: (CanadianContestSettings & {
    city?: string;
  }) | null;
  googleClickRequired?: boolean;
  id: string;
  title: string;
  subtitle: string;
  goalType: GoalType | null;
  emailCaptureEnabled: boolean;
  gameType: GameType;
  ctaLabel: string;
  targetUrl?: string;
  merchantName: string;
  merchantLogoText: string;
  logoMode?: LogoMode;
  logoText?: string;
  logoUrl?: string;
  accent: CampaignAccent;
  prizes: PublicCampaignPrize[];
  presentation: PublicCampaignPresentation;
  actions: CampaignAction[];
  rewardRules: CampaignRewardRules;
}

export interface DrawRequest {
  campaignId: string;
  firstName: string;
  email: string;
  marketingConsent?: boolean;
}

export interface DrawSession {
  id: string;
  campaignId: string;
  prizeId?: string;
  status: "pending" | "completed" | "expired";
  createdAt: string;
  expiresAt: string;
  configurationVersion?: string;
  configurationSnapshot?: Record<string, unknown>;
  isPreview?: boolean;
  previewSessionToken?: string;
  /** Short-lived server capability; previews never receive one. */
  participationToken?: string;
}

export interface CreateDrawSessionRequest {
  campaignId: string;
  previewToken?: string;
  marketingClickToken?: string;
  /** Server-only event resolved from the signed click receipt. */
  marketingClickEventId?: string;
  proposedActionId?: string;
  /** Server-side visit read from the campaign cookie. */
  visitId?: string;
}

export interface CreateDrawSessionResult {
  session: DrawSession;
  prize: Prize | null;
  campaign: PublicCampaign;
  previewSessionToken?: string;
}

export interface FinalizeDrawSessionRequest {
  sessionId: string;
  firstName: string;
  email: string;
  marketingConsent?: boolean;
  marketingNoticeVersion?: string;
  previewSessionToken?: string;
}

export interface DrawResult {
  lead: Lead;
  prize: Prize | null;
  campaign: PublicCampaign;
}

/** Compact campaign update sent to public clients after a participation. */
export interface PublicDrawResult extends Omit<DrawResult, "campaign"> {
  campaign: Pick<PublicCampaign, "actions">;
}

/** Server-only draw metadata used for transactional email delivery. */
export interface DrawResultWithEmailContext extends DrawResult {
  rewardEmailAppointmentUrl?: string;
  /** Private merchant ownership context used to validate inline reward-email logos. */
  rewardEmailMerchantId?: string;
}

export interface CampaignKpi {
  scans: number;
  /** Total contacts captured after a participation (wins and losses). */
  contacts: number;
  /** Contacts that explicitly opted in to marketing communications. */
  optIns: number;
  /** @deprecated Use contacts; kept for backwards compatibility with existing dashboards. */
  leads: number;
  actions: number;
  games: number;
  wins: number;
  redeemed: number;
  conversionRate: number;
  /** Deprecated: clicks/contacts was not a marketing completion rate. */
  actionRate?: number;
  redemptionRate: number;
  estimatedSpend: number;
  costPerLead: number;
  costPerRedeemed: number;
}

export interface CampaignPerformance {
  assignedPrizeIds?: string[];
  campaign: Campaign;
  merchant: Merchant;
  prizes: Prize[];
  kpis: CampaignKpi;
}

export interface DashboardPrizeInventoryItem {
  prizeId: string;
  campaignId: string;
  campaignTitle: string;
  prizeLabel: string;
  pendingRedemptions: number;
  remainingQuantity: number | null;
  totalQuantity: number | null;
}

export type CampaignListItem = Pick<Campaign, "id" | "title" | "subtitle" | "gameType" | "isActive"> &
  Pick<CampaignKpi, "games" | "wins" | "redeemed">;

export interface CampaignLibraryItem {
  id: string;
  title: string;
  gameType: GameType;
  isActive: boolean;
  createdAt: string;
  scans: number;
  participations?: number;
}

export interface MerchantDashboardData {
  merchant: Merchant;
  campaigns: CampaignPerformance[];
  prizeInventory: DashboardPrizeInventoryItem[];
  totalLeads: number;
  totalRedeemed: number;
  averageConversion: number;
  activityPoints: Array<{
    label: string;
    scans: number;
    participations: number;
  }>;
}

export interface MerchantLeadRow extends Lead {
  campaignTitle: string;
  goalType: GoalType | null;
  prizeLabel: string;
  prizeUsageConditions?: string;
  emailDeliveryStatus?: RewardEmailDeliveryStatus;
  emailSentAt?: string;
  emailDeliveredAt?: string;
  emailErrorMessage?: string;
  emailPermanentBounce?: boolean;
}

export type MerchantRecentContact = Pick<
  MerchantLeadRow,
  "id" | "campaignId" | "campaignTitle" | "firstName" | "email" | "prizeLabel" | "status" | "createdAt" | "contactPending"
>;

export type CashierRedemptionStatus =
  | "available"
  | "redeemed"
  | "expired"
  | "not_available"
  | "invalid";

export interface CashierRedemptionContext {
  status: CashierRedemptionStatus;
  isPreview?: boolean;
  leadId?: string;
  campaignId?: string;
  campaignTitle?: string;
  firstName?: string;
  maskedEmail?: string;
  prizeLabel?: string;
  prizeUsageConditions?: string;
  redemptionCode?: string;
  rewardAvailableAt?: string;
  rewardExpiresAt?: string;
  purchaseRequired?: boolean;
  redeemedAt?: string;
  purchaseVerified?: boolean;
}

export interface PublicRedemptionContext extends CashierRedemptionContext {
  merchantId: string;
  merchantName: string;
  merchantCity?: string;
  email?: string;
  isPreview?: boolean;
}

export interface CampaignDataView {
  performance: CampaignPerformance;
  leads: MerchantLeadRow[];
  events: CampaignEvent[];
  leadTotal: number;
  leadOffset: number;
  leadLimit: number;
  dailyStats: Array<{
    label: string;
    participations: number;
    redeemed: number;
  }>;
  actionVolumes: Array<{
    actionIndex: number;
    actionId?: string | null;
    value: number;
  }>;
  undatedRedemptions?: number;
}

export type CampaignResultContacts = Pick<CampaignDataView, "leads" | "leadTotal" | "leadOffset" | "leadLimit">;

export type CampaignResults = Omit<CampaignDataView, keyof CampaignResultContacts> & {
  contacts: Promise<CampaignResultContacts>;
};

export interface CampaignSetupInput {
  canadianContest?: Omit<CanadianContestSettings, "publishedAt"> | null;
  googleClickRequired?: boolean;
  googleClickAcceptanceId?: string;
  id?: string;
  merchantId: string;
  /** Server-only attribution set by the platform-admin campaign endpoint. */
  adminCreationAudit?: {
    adminUserId: string;
    accountMerchantId: string;
  };
  creationMode?: "editor" | "wizard";
  title: string;
  subtitle: string;
  goalType: GoalType | null;
  emailCaptureEnabled: boolean;
  ctaLabel: string;
  successMetric: string;
  targetUrl?: string;
  isActive: boolean;
  accent: CampaignAccent;
  gameType: GameType;
  logoMode?: LogoMode;
  logoText?: string;
  logoUrl?: string;
  presentation: CampaignPresentation;
  actions: CampaignAction[];
  rewardRules: CampaignRewardRules;
  prizes: Array<{
    canadianRetailValueCents?: number | null;
    id?: string;
    label: string;
    totalQuantity: null | number;
    /** Current stock available for distribution. Omitted during campaign creation. */
    remainingQuantity?: null | number;
    expectedRemainingQuantity?: null | number;
    probability: number;
    estimatedUnitCost: number;
    estimatedUnitCostKnown?: boolean;
    purchaseRequired?: boolean;
    usageConditions?: string;
    /** Source selected in Mes lots; its reuse date is assigned by the server on save. */
    reusedFromPrizeId?: string;
  }>;
}
