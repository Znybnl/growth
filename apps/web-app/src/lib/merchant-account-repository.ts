import { hashPassword, verifyPassword } from "@/lib/passwords";
import { decryptRedemptionPin, encryptRedemptionPin } from "@/lib/redemption-pin-crypto";
import { getStripeClient } from "@/lib/stripe";
import { measureServerStage } from "@/lib/server-performance";
import { readAllRows } from "@/lib/paginated-read";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { assignEstablishmentBillingUser, getBillingDatesForEstablishment, saveBillingDatesForUser } from "@/lib/merchant-user-billing";
import { syncStripeSubscription } from "@/lib/stripe-billing";
import { syncCampaignDefaultEmailSenderNames } from "@/lib/campaign-local-settings";
import {
  Merchant,
  MerchantAccountSettingsInput,
  MerchantBillingSummary,
  MerchantWorkspace,
  MerchantWorkspaceRole,
  MerchantOnboardingInput,
  MerchantSignInInput,
  MerchantSignUpInput,
  MerchantSubscriptionStatus,
  MerchantUser,
} from "@/lib/types";
import { getMerchantBillingSummary } from "@/lib/billing";
import { getVerifiedTeamMerchantUserId } from "@/lib/team-identity-server";
import type { User as SupabaseAuthUser } from "@supabase/supabase-js";
import Stripe from "stripe";
import { defaultMerchantLogoText, resolveMerchantLogoText } from "@/lib/merchant-logo-text";
import { normalizeInstagramAccountInput } from "@/lib/marketing-action-library";
import { normalizeMerchantSignupNames } from "@/lib/merchant-signup-contract";

type MerchantRow = {
  id: string;
  workspace_id?: string | null;
  location_code?: string | null;
  location_status?: "active" | "archived" | null;
  time_zone?: string | null;
  company_name: string;
  logo_text: string;
  logo_url: string | null;
  industry: string | null;
  industry_subsector?: string | null;
  restaurant_type: string | null;
  city: string | null;
  address: string | null;
  contact_name: string | null;
  phone: string | null;
  restaurant_email: string | null;
  website_url: string | null;
  appointment_url: string | null;
  onboarding_completed: boolean | null;
  preferred_goals: string[] | null;
  diffusion_support: string[] | null;
  google_review_url: string | null;
  google_place_name: string | null;
  google_place_address: string | null;
  google_place_rating: number | null;
  google_place_review_count: number | null;
  instagram_url: string | null;
  facebook_url: string | null;
  tiktok_url: string | null;
  tripadvisor_url: string | null;
  custom_link_url: string | null;
  default_prize_cost: number | null;
  redemption_pin_hash?: string | null;
  redemption_pin_encrypted?: string | null;
  stripe_synced_at?: string | null;
  stripe_cancel_at?: string | null;
  stripe_collection_paused?: boolean | null;
  stripe_payment_method_present?: boolean | null;
  stripe_latest_invoice_status?: string | null;
  stripe_latest_payment_status?: string | null;
  stripe_latest_invoice_currency?: string | null;
  stripe_latest_invoice_excluding_tax?: number | null;
  stripe_latest_invoice_tax?: number | null;
  stripe_latest_invoice_total?: number | null;
  stripe_latest_invoice_paid?: number | null;
  stripe_last_paid_invoice_at?: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  stripe_subscription_status: MerchantSubscriptionStatus | null;
  subscription_cancel_at_period_end: boolean | null;
  created_at: string;
};

type MerchantUserRow = {
  id: string;
  merchant_id: string;
  workspace_id?: string | null;
  role?: MerchantWorkspaceRole | null;
  first_name: string;
  last_name: string;
  email: string;
  password_hash: string;
  created_at: string;
};

type GoogleMerchantProfile = {
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl?: string;
  authUserId?: string;
};

type AuthSyncInput = {
  email: string;
  password?: string;
  firstName: string;
  lastName: string;
  merchantId: string;
  merchantUserId: string;
  authProvider?: "google" | "email";
  avatarUrl?: string;
  /** When the caller already has the Supabase Auth id, avoid scanning all Auth users. */
  existingAuthUserId?: string;
};

type AuthIdentityInput = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
};

const DEMO_MERCHANT_LOGIN = {
  email: "camille@maisonsora.fr",
  password: "demo1234",
} as const;

const DEMO_MERCHANT_PROFILE = {
  merchantId: "merchant-maison-sora",
  merchantUserId: "user-maison-sora-admin",
  companyName: "Maison Sora",
  logoText: "Maison Sora",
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
  firstName: "Pierre-Henri",
  lastName: "Brunelle",
  createdAt: "2026-06-01T08:00:00.000Z",
} as const;

function generateId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

async function ensureMerchantWorkspaceRecord(input: {
  workspaceId: string;
  name: string;
  createdAt: string;
  timeZone?: string;
}) {
  const result = await getSupabaseAdmin().from("merchant_workspaces").upsert({
    id: input.workspaceId,
    name: input.name,
    slug: input.workspaceId,
    default_time_zone: input.timeZone ?? "Europe/Paris",
    created_at: input.createdAt,
  });

  if (result.error) {
    throw new Error(`Création de l’espace marchand impossible: ${result.error.message}`);
  }

  return true;
}

function isDuplicateAuthUserError(message: string) {
  const normalized = message.toLowerCase();
  return normalized.includes("already been registered") || normalized.includes("already exists");
}

async function findSupabaseAuthUserByEmailOrMerchantUserId(
  email: string,
  merchantUserId: string,
) {
  const supabase = getSupabaseAdmin();
  let page = 1;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });

    if (error) {
      throw new Error("Lecture des utilisateurs Supabase Auth impossible.");
    }

    const users = data.users ?? [];
    const match =
      users.find(
        (user) =>
          user.email?.toLowerCase() === email ||
          user.app_metadata?.merchant_user_id === merchantUserId,
      ) ?? null;

    if (match) {
      return match;
    }

    if (users.length < 200) {
      return null;
    }

    page += 1;
  }
}

async function ensureSupabaseAuthUser(input: AuthSyncInput) {
  const supabase = getSupabaseAdmin();
  const email = input.email.trim().toLowerCase();
  const existingUser = input.existingAuthUserId
    ? null
    : await findSupabaseAuthUserByEmailOrMerchantUserId(email, input.merchantUserId);
  const existingAuthUserId = input.existingAuthUserId ?? existingUser?.id;

  const existingProvider =
    existingUser?.app_metadata?.auth_provider ?? existingUser?.app_metadata?.provider;
  const appMetadata = {
    merchant_id: input.merchantId,
    merchant_user_id: input.merchantUserId,
    source: "okado-merchant",
    auth_provider: input.authProvider ?? existingProvider ?? "email",
  };
  const userMetadata = {
    first_name: input.firstName,
    last_name: input.lastName,
    full_name: `${input.firstName} ${input.lastName}`.trim(),
    ...(input.avatarUrl
      ? { avatar_url: input.avatarUrl }
      : typeof existingUser?.user_metadata?.avatar_url === "string"
        ? { avatar_url: existingUser.user_metadata.avatar_url }
        : {}),
  };

  if (existingAuthUserId) {
    const updatePayload: {
      app_metadata: typeof appMetadata;
      email?: string;
      password?: string;
      user_metadata: typeof userMetadata;
    } = {
      app_metadata: appMetadata,
      user_metadata: userMetadata,
    };

    if (existingUser && existingUser.email?.toLowerCase() !== email) {
      updatePayload.email = email;
    }

    if (input.password) {
      updatePayload.password = input.password;
    }

    const { error } = await supabase.auth.admin.updateUserById(existingAuthUserId, updatePayload);

    if (error) {
      throw new Error("Mise a jour de l'utilisateur Supabase Auth impossible.");
    }

    return existingAuthUserId;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: input.password ?? crypto.randomUUID(),
    email_confirm: true,
    app_metadata: appMetadata,
    user_metadata: userMetadata,
  });

  if (error) {
    if (isDuplicateAuthUserError(error.message)) {
      const duplicateUser = await findSupabaseAuthUserByEmailOrMerchantUserId(
        email,
        input.merchantUserId,
      );

      if (duplicateUser) {
        return duplicateUser.id;
      }
    }

    throw new Error("Création de l'utilisateur Supabase Auth impossible.");
  }

  return data.user.id;
}

async function createSupabaseAuthIdentity(input: AuthIdentityInput) {
  const supabase = getSupabaseAdmin();
  const email = input.email.trim().toLowerCase();

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    app_metadata: {
      source: "okado-merchant",
    },
    user_metadata: {
      first_name: input.firstName,
      last_name: input.lastName,
      full_name: `${input.firstName} ${input.lastName}`.trim(),
    },
  });

  if (error || !data.user) {
    if (error && isDuplicateAuthUserError(error.message)) {
      throw new Error("Un compte existe déjà avec cette adresse e-mail.");
    }

    throw new Error("Création de l'utilisateur Supabase Auth impossible.");
  }

  return data.user.id;
}

async function deleteSupabaseAuthUserById(authUserId: string) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.auth.admin.deleteUser(authUserId);

  if (error) {
    throw new Error("Suppression de l'utilisateur Supabase Auth impossible.");
  }
}

function toMerchant(row: MerchantRow): Merchant {
  return {
    id: row.id,
    workspaceId: row.workspace_id ?? undefined,
    locationCode: row.location_code ?? undefined,
    locationStatus: row.location_status ?? "active",
    companyName: row.company_name,
    logoText: resolveMerchantLogoText(row.company_name, row.logo_text),
    logoUrl: row.logo_url ?? undefined,
    industry: row.industry ?? undefined,
    industrySubsector: row.industry_subsector ?? undefined,
    restaurantType: row.restaurant_type ?? undefined,
    city: row.city ?? undefined,
    address: row.address ?? undefined,
    contactName: row.contact_name ?? undefined,
    phone: row.phone ?? undefined,
    restaurantEmail: row.restaurant_email ?? undefined,
    websiteUrl: row.website_url ?? undefined,
    appointmentUrl: row.appointment_url ?? undefined,
    onboardingCompleted: row.onboarding_completed ?? false,
    preferredGoals: row.preferred_goals ?? [],
    diffusionSupport: row.diffusion_support ?? [],
    googleReviewUrl: row.google_review_url ?? undefined,
    googlePlaceName: row.google_place_name ?? undefined,
    googlePlaceAddress: row.google_place_address ?? undefined,
    googlePlaceRating: row.google_place_rating ?? undefined,
    googlePlaceReviewCount: row.google_place_review_count ?? undefined,
    instagramUrl: row.instagram_url ? normalizeInstagramAccountInput(row.instagram_url) : undefined,
    facebookUrl: row.facebook_url ?? undefined,
    tiktokUrl: row.tiktok_url ?? undefined,
    tripadvisorUrl: row.tripadvisor_url ?? undefined,
    customLinkUrl: row.custom_link_url ?? undefined,
    timeZone: row.time_zone ?? undefined,
    defaultPrizeCost: row.default_prize_cost ?? undefined,
    redemptionPinConfigured: Boolean(row.redemption_pin_hash || row.redemption_pin_encrypted),
    stripeSyncedAt: row.stripe_synced_at ?? undefined,
    stripeScheduledCancelAt: row.stripe_cancel_at ?? undefined,
    stripeCollectionPaused: row.stripe_collection_paused ?? undefined,
    stripePaymentMethodPresent: row.stripe_payment_method_present ?? undefined,
    stripeLatestInvoiceStatus: row.stripe_latest_invoice_status ?? undefined,
    stripeLatestPaymentStatus: row.stripe_latest_payment_status ?? undefined,
    stripeLatestInvoiceCurrency: row.stripe_latest_invoice_currency ?? undefined,
    stripeLatestInvoiceExcludingTax: row.stripe_latest_invoice_excluding_tax ?? undefined,
    stripeLatestInvoiceTax: row.stripe_latest_invoice_tax ?? undefined,
    stripeLatestInvoiceTotal: row.stripe_latest_invoice_total ?? undefined,
    stripeLatestInvoicePaid: row.stripe_latest_invoice_paid ?? undefined,
    stripeLastPaidInvoiceAt: row.stripe_last_paid_invoice_at ?? undefined,
    stripeCustomerId: row.stripe_customer_id ?? undefined,
    stripeSubscriptionId: row.stripe_subscription_id ?? undefined,
    stripeSubscriptionStatus: row.stripe_subscription_status ?? undefined,
    subscriptionCancelAtPeriodEnd: row.subscription_cancel_at_period_end ?? false,
    createdAt: row.created_at,
  };
}

function toRedemptionPinState(row: Pick<MerchantRow, "redemption_pin_hash" | "redemption_pin_encrypted">) {
  const hash = row.redemption_pin_hash?.trim() ?? "";
  const encryptedPin = decryptRedemptionPin(row.redemption_pin_encrypted);

  if (encryptedPin) {
    return { value: encryptedPin, configured: true, recoverable: true } as const;
  }

  // Existing rows only had a hash. A hash that verifies against the default
  // PIN can be displayed safely and will be encrypted on the next save.
  if (hash && verifyPassword("0000", hash)) {
    return { value: "0000", configured: true, recoverable: true } as const;
  }

  return { value: null, configured: Boolean(hash), recoverable: false } as const;
}

function toMerchantUser(row: MerchantUserRow): MerchantUser {
  return {
    id: row.id,
    merchantId: row.merchant_id,
    workspaceId: row.workspace_id ?? undefined,
    role: row.role ?? undefined,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    password: "",
    createdAt: row.created_at,
  };
}

export async function getSupabaseMerchantProfile(merchantId: string) {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("merchants")
    .select("*")
    .eq("id", merchantId)
    .single<MerchantRow>();

  if (error || !data) {
    return null;
  }

  const merchant = toMerchant(data);
  const billingDates = await getBillingDatesForEstablishment(merchantId);
  return {
    ...merchant,
    trialStartDate: billingDates?.trial_start_date ?? undefined,
    trialEndDate: billingDates?.trial_end_date ?? undefined,
    subscriptionCurrentPeriodEnd: billingDates?.subscription_current_period_end ?? undefined,
  };
}

export async function getSupabaseMerchantRedemptionPinStates(merchantIds: string[]) {
  if (!merchantIds.length) return {};

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("merchants")
    .select("id, redemption_pin_hash, redemption_pin_encrypted")
    .in("id", merchantIds);

  if (error) {
    throw new Error("Lecture des PIN de retrait impossible.");
  }

  return Object.fromEntries(
    (data ?? []).map((row) => [row.id, toRedemptionPinState(row)]),
  );
}

export async function verifySupabaseMerchantRedemptionPin(merchantId: string, pin: string) {
  if (!/^\d{4}$/.test(pin)) return false;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("merchants")
    .select("redemption_pin_hash")
    .eq("id", merchantId)
    .maybeSingle<{ redemption_pin_hash: string | null }>();

  if (error || !data?.redemption_pin_hash) return false;
  return verifyPassword(pin, data.redemption_pin_hash);
}

export async function getSupabaseMerchantUser(userId: string) {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("merchant_users")
    .select("*")
    .eq("id", userId)
    .single<MerchantUserRow>();

  if (error || !data) {
    return null;
  }

  return toMerchantUser(data);
}

export async function getSupabaseMerchantUserByEmail(email: string) {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  const normalizedEmail = email.trim().toLowerCase();
  const { data, error } = await supabase
    .from("merchant_users")
    .select("*")
    .eq("email", normalizedEmail)
    .maybeSingle<MerchantUserRow>();

  if (error || !data) {
    return null;
  }

  return toMerchantUser(data);
}

// Read only the authenticated user's linked account; no shared session cache.
async function readSessionUser(field: "id" | "email", value: string) {
  const { data, error } = await getSupabaseAdmin().from("merchant_users")
    .select("*, merchant:merchants!merchant_users_merchant_id_fkey(*)")
    .eq(field, value).maybeSingle<MerchantUserRow & { merchant: MerchantRow | null }>();
  if (error) throw new MerchantAccessError("unavailable");
  return data ?? null;
}

// Replay policy is account-scoped and needs neither a site selection nor workspace roles.
export async function readMerchantReplayIdentity(merchantUserId: string) {
  const { data, error } = await getSupabaseAdmin().from("merchant_users")
    .select("id, merchant:merchants!merchant_users_merchant_id_fkey!inner(id)")
    .eq("id", merchantUserId)
    .maybeSingle<{ id: string; merchant: { id: string } }>();

  return error || !data?.merchant ? null : { id: data.id, merchantId: data.merchant.id };
}

export async function resolveMerchantSessionFromAuthUser(
  authUser: Pick<SupabaseAuthUser, "id" | "email" | "app_metadata" | "user_metadata">,
  activeLocationId?: string,
) {
  const merchantUserId = typeof authUser.app_metadata?.merchant_user_id === "string"
    ? authUser.app_metadata.merchant_user_id
    : process.env.OKADO_TEAMS_ENABLED === "true" ? await getVerifiedTeamMerchantUserId(authUser).catch(() => null) : null;
  // These reads share only a verified Auth metadata ID and are independent.
  const [initialUser, initialMembership] = await Promise.all([
    merchantUserId ? readSessionUser("id", merchantUserId) : null,
    merchantUserId ? readWorkspaceMembership(merchantUserId) : null,
  ]);
  const userRow = initialUser ?? (authUser.email
    ? await readSessionUser("email", authUser.email.trim().toLowerCase()) : null);
  const merchantUser = userRow ? toMerchantUser(userRow) : null;

  if (!merchantUser) {
    throw new Error("Compte marchand introuvable.");
  }

  const merchant = userRow?.merchant ? toMerchant(userRow.merchant) : null;
  // An email fallback may resolve a different ID; never reuse its predecessor's rights.
  const membershipQuery = initialUser && initialMembership
    ? initialMembership : await readWorkspaceMembership(merchantUser.id);

  if (!merchant) {
    throw new Error("Marchand introuvable.");
  }

  const workspaceContext = await getSupabaseMerchantWorkspaceContext(merchantUser.id, merchant, membershipQuery, activeLocationId, true);
  const activeLocation =
    workspaceContext.locations.find(({ merchant: location }) => location.id === activeLocationId)?.merchant ??
    workspaceContext.locations.find(({ merchant: location }) => location.id === merchant.id)?.merchant ??
    workspaceContext.locations[0]?.merchant;
  if (!activeLocation) {
    throw new Error("Votre accès nécessite une vérification. Contactez l’assistance.");
  }
  const billingDates = await getBillingDatesForEstablishment(activeLocation.id);
  const activeMerchant: Merchant = {
    ...activeLocation,
    stripeCustomerId: workspaceContext.workspace?.stripeCustomerId ?? activeLocation.stripeCustomerId,
    stripeSubscriptionId: workspaceContext.workspace?.stripeSubscriptionId ?? activeLocation.stripeSubscriptionId,
    stripeSubscriptionStatus:
      workspaceContext.workspace?.stripeSubscriptionStatus ?? activeLocation.stripeSubscriptionStatus,
    trialStartDate: billingDates?.trial_start_date ?? undefined,
    trialEndDate: billingDates?.trial_end_date ?? undefined,
    subscriptionCurrentPeriodEnd:
      billingDates?.subscription_current_period_end ?? undefined,
    subscriptionCancelAtPeriodEnd:
      workspaceContext.workspace?.subscriptionCancelAtPeriodEnd ?? activeLocation.subscriptionCancelAtPeriodEnd,
  };
  const activeRole = workspaceContext.locations.find(({ merchant: location }) => location.id === activeLocation.id)?.role;
  if (!activeRole) {
    throw new Error("Votre accès nécessite une vérification. Contactez l’assistance.");
  }

  const authProvider: MerchantUser["authProvider"] =
    authUser.app_metadata?.auth_provider === "google" ||
    authUser.app_metadata?.provider === "google"
      ? "google"
      : "email";
  const avatarUrl =
    authProvider === "google"
      ? (typeof authUser.user_metadata?.avatar_url === "string"
          ? authUser.user_metadata.avatar_url
          : typeof authUser.user_metadata?.picture === "string"
            ? authUser.user_metadata.picture
            : undefined)
      : undefined;

  return {
    user: {
      ...merchantUser,
      workspaceId: workspaceContext.workspace?.id,
      role: activeRole,
      authProvider,
      avatarUrl,
    },
    merchant: activeMerchant,
    workspace: workspaceContext.workspace,
    locations: workspaceContext.locations,
    switchableLocations: workspaceContext.switchableLocations,
    activeLocationId: activeMerchant.id,
  };
}

export async function ensureDemoMerchantInSupabase() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  const createdAt = DEMO_MERCHANT_PROFILE.createdAt;
  const demoTrialEndDate = new Date(Date.parse(createdAt) + 30 * 24 * 60 * 60 * 1000).toISOString();
  const workspaceId = `workspace-${DEMO_MERCHANT_PROFILE.merchantId}`;
  const workspaceAvailable = await ensureMerchantWorkspaceRecord({
    workspaceId,
    name: DEMO_MERCHANT_PROFILE.companyName,
    createdAt,
  });
  const merchantUpsert = await supabase.from("merchants").upsert({
    id: DEMO_MERCHANT_PROFILE.merchantId,
    ...(workspaceAvailable
      ? {
          workspace_id: workspaceId,
          location_code: "SORA-PAR",
          location_status: "active",
          time_zone: "Europe/Paris",
        }
      : {}),
    company_name: DEMO_MERCHANT_PROFILE.companyName,
    logo_text: DEMO_MERCHANT_PROFILE.logoText,
    logo_url: null,
    industry: DEMO_MERCHANT_PROFILE.industry,
    restaurant_type: DEMO_MERCHANT_PROFILE.restaurantType,
    city: DEMO_MERCHANT_PROFILE.city,
    address: DEMO_MERCHANT_PROFILE.address,
    contact_name: DEMO_MERCHANT_PROFILE.contactName,
    phone: DEMO_MERCHANT_PROFILE.phone,
    restaurant_email: DEMO_MERCHANT_PROFILE.restaurantEmail,
    website_url: DEMO_MERCHANT_PROFILE.websiteUrl,
    appointment_url: DEMO_MERCHANT_PROFILE.appointmentUrl,
    onboarding_completed: DEMO_MERCHANT_PROFILE.onboardingCompleted,
    preferred_goals: [...DEMO_MERCHANT_PROFILE.preferredGoals],
    diffusion_support: [...DEMO_MERCHANT_PROFILE.diffusionSupport],
    google_review_url: DEMO_MERCHANT_PROFILE.googleReviewUrl,
    instagram_url: DEMO_MERCHANT_PROFILE.instagramUrl,
    facebook_url: DEMO_MERCHANT_PROFILE.facebookUrl,
    tiktok_url: DEMO_MERCHANT_PROFILE.tiktokUrl,
    tripadvisor_url: DEMO_MERCHANT_PROFILE.tripadvisorUrl,
    custom_link_url: DEMO_MERCHANT_PROFILE.customLinkUrl,
    default_prize_cost: DEMO_MERCHANT_PROFILE.defaultPrizeCost,
    redemption_pin_hash: hashPassword("0000"),
    redemption_pin_encrypted: encryptRedemptionPin("0000"),
    created_at: createdAt,
  });

  if (merchantUpsert.error) {
    throw new Error(`Synchronisation du marchand démo impossible: ${merchantUpsert.error.message}`);
  }

  const existingMerchantUserQuery = await supabase
    .from("merchant_users")
    .select("id")
    .eq("email", DEMO_MERCHANT_LOGIN.email)
    .maybeSingle();

  if (existingMerchantUserQuery.error) {
    throw new Error(
      `Lecture de l'utilisateur démo impossible: ${existingMerchantUserQuery.error.message}`,
    );
  }

  const resolvedMerchantUserId =
    existingMerchantUserQuery.data?.id ?? DEMO_MERCHANT_PROFILE.merchantUserId;
  const merchantUserPayload = {
    merchant_id: DEMO_MERCHANT_PROFILE.merchantId,
    first_name: DEMO_MERCHANT_PROFILE.firstName,
    last_name: DEMO_MERCHANT_PROFILE.lastName,
    email: DEMO_MERCHANT_LOGIN.email,
    password_hash: hashPassword(DEMO_MERCHANT_LOGIN.password),
    created_at: createdAt,
  };
  const merchantUserResult = existingMerchantUserQuery.data
    ? await supabase
        .from("merchant_users")
        .update(merchantUserPayload)
        .eq("id", resolvedMerchantUserId)
    : await supabase.from("merchant_users").insert({
        id: resolvedMerchantUserId,
        ...merchantUserPayload,
      });

  if (merchantUserResult.error) {
    throw new Error(
      `Synchronisation de l'utilisateur démo impossible: ${merchantUserResult.error.message}`,
    );
  }

  await saveBillingDatesForUser(resolvedMerchantUserId, {
    trial_start_date: createdAt,
    trial_end_date: demoTrialEndDate,
    subscription_current_period_end: null,
  });
  await assignEstablishmentBillingUser(DEMO_MERCHANT_PROFILE.merchantId, resolvedMerchantUserId);

  await ensureSupabaseAuthUser({
    email: DEMO_MERCHANT_LOGIN.email,
    password: DEMO_MERCHANT_LOGIN.password,
    firstName: DEMO_MERCHANT_PROFILE.firstName,
    lastName: DEMO_MERCHANT_PROFILE.lastName,
    merchantId: DEMO_MERCHANT_PROFILE.merchantId,
    merchantUserId: resolvedMerchantUserId,
  });

  if (workspaceAvailable) {
    const membership = await supabase.from("merchant_workspace_memberships").upsert(
      {
        id: `membership-${resolvedMerchantUserId}`,
        workspace_id: workspaceId,
        merchant_user_id: resolvedMerchantUserId,
        role: "owner",
        status: "active",
        created_at: createdAt,
      },
      { onConflict: "workspace_id,merchant_user_id" },
    );
    if (!membership.error) {
      await supabase.from("merchant_membership_locations").upsert(
        { membership_id: `membership-${resolvedMerchantUserId}`, merchant_id: DEMO_MERCHANT_PROFILE.merchantId },
        { onConflict: "membership_id,merchant_id" },
      );
    }
  }

  return {
    merchantId: DEMO_MERCHANT_PROFILE.merchantId,
    merchantUserId: resolvedMerchantUserId,
  };
}

export async function createMerchantAccountInSupabase(input: MerchantSignUpInput) {
  const supabase = getSupabaseAdmin();
  const email = input.email.trim().toLowerCase();

  const existing = await supabase
    .from("merchant_users")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (existing.data) {
    throw new Error("Un compte existe déjà avec cette adresse e-mail.");
  }

  const merchantId = generateId("merchant");
  const userId = generateId("user");
  const { firstName, lastName } = normalizeMerchantSignupNames(input);
  const companyName = input.companyName.trim();
  const city = input.city.trim();
  const phone = (input.phone ?? "").trim();
  const createdAt = new Date().toISOString();
  const trialEndDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const workspaceId = `workspace-${merchantId}`;
  const authUserId = await createSupabaseAuthIdentity({
    email,
    password: input.password,
    firstName,
    lastName,
  });

  try {
    const workspaceAvailable = await ensureMerchantWorkspaceRecord({
      workspaceId,
      name: companyName,
      createdAt,
    });
    const merchantInsert = await supabase.from("merchants").insert({
      id: merchantId,
      ...(workspaceAvailable
        ? {
            workspace_id: workspaceId,
            location_code: `${city.slice(0, 3)}-${merchantId.slice(-4)}`.toUpperCase(),
            location_status: "active",
            time_zone: "Europe/Paris",
          }
        : {}),
      company_name: companyName,
      logo_text: defaultMerchantLogoText(companyName),
      logo_url: null,
      industry: "",
      restaurant_type: "Brasserie",
      city,
      address: "",
      contact_name: `${firstName} ${lastName}`.trim(),
      phone,
      restaurant_email: "",
      website_url: "",
      appointment_url: "",
      onboarding_completed: false,
      preferred_goals: [],
      diffusion_support: [],
      google_review_url: "",
      instagram_url: "",
      facebook_url: "",
      tiktok_url: "",
      tripadvisor_url: "",
      custom_link_url: "",
      default_prize_cost: 3,
      redemption_pin_hash: hashPassword("0000"),
      redemption_pin_encrypted: encryptRedemptionPin("0000"),
      created_at: createdAt,
    });

    if (merchantInsert.error) {
      throw new Error("Création du marchand impossible.");
    }

    const userInsert = await supabase.from("merchant_users").insert({
      id: userId,
      merchant_id: merchantId,
      first_name: firstName,
      last_name: lastName,
      email,
      password_hash: hashPassword(input.password),
      created_at: createdAt,
    });

    if (userInsert.error) {
      await supabase.from("merchants").delete().eq("id", merchantId);
      throw new Error("Création du compte impossible.");
    }

    await saveBillingDatesForUser(userId, {
      trial_start_date: createdAt,
      trial_end_date: trialEndDate,
      subscription_current_period_end: null,
    });
    await assignEstablishmentBillingUser(merchantId, userId);

    if (workspaceAvailable) {
      const membershipId = `membership-${userId}`;
      await supabase.from("merchant_workspace_memberships").insert({
        id: membershipId,
        workspace_id: workspaceId,
        merchant_user_id: userId,
        role: "owner",
        status: "active",
        created_at: createdAt,
      });
      await supabase.from("merchant_membership_locations").insert({
        membership_id: membershipId,
        merchant_id: merchantId,
      });
    }

    await ensureSupabaseAuthUser({
      email,
      password: input.password,
      firstName,
      lastName,
      merchantId,
      merchantUserId: userId,
      existingAuthUserId: authUserId,
    });
  } catch (error) {
    await supabase.from("merchant_users").delete().eq("id", userId);
    await supabase.from("merchants").delete().eq("id", merchantId);
    await supabase.from("merchant_workspaces").delete().eq("id", workspaceId);
    await deleteSupabaseAuthUserById(authUserId);
    throw error;
  }

  return {
    user: {
      id: userId,
      merchantId,
      firstName,
      lastName,
      email,
      password: "",
      createdAt,
    },
    merchant: {
      id: merchantId,
      companyName,
      logoText: defaultMerchantLogoText(companyName),
      logoUrl: undefined,
      industry: undefined,
      restaurantType: "Brasserie",
      city,
      address: undefined,
      contactName: `${firstName} ${lastName}`.trim(),
      phone,
      restaurantEmail: undefined,
      websiteUrl: undefined,
      onboardingCompleted: false,
      preferredGoals: [],
      diffusionSupport: [],
      googleReviewUrl: "",
      instagramUrl: "",
      facebookUrl: "",
      tiktokUrl: "",
      tripadvisorUrl: "",
      defaultPrizeCost: 3,
      trialStartDate: createdAt,
      trialEndDate,
      subscriptionCancelAtPeriodEnd: false,
      createdAt,
    },
  };
}

export async function authenticateMerchantInSupabase(input: MerchantSignInInput) {
  const supabase = getSupabaseAdmin();
  const email = input.email.trim().toLowerCase();
  const { data, error } = await supabase
    .from("merchant_users")
    .select("*")
    .eq("email", email)
    .single<MerchantUserRow>();

  const isDemoLogin =
    email === DEMO_MERCHANT_LOGIN.email && input.password === DEMO_MERCHANT_LOGIN.password;

  if (error || !data) {
    throw new Error("Identifiants invalides.");
  }

  let isValidPassword = verifyPassword(input.password, data.password_hash);

  if (!isValidPassword && isDemoLogin) {
    const nextHash = hashPassword(DEMO_MERCHANT_LOGIN.password);
    const { error: updateError } = await supabase
      .from("merchant_users")
      .update({ password_hash: nextHash })
      .eq("id", data.id);

    if (!updateError) {
      data.password_hash = nextHash;
      isValidPassword = true;
    }
  }

  if (!isValidPassword) {
    throw new Error("Identifiants invalides.");
  }

  await ensureSupabaseAuthUser({
    email,
    password: input.password,
    firstName: data.first_name,
    lastName: data.last_name,
    merchantId: data.merchant_id,
    merchantUserId: data.id,
  });

  const merchant = await getSupabaseMerchantProfile(data.merchant_id);

  if (!merchant) {
    throw new Error("Marchand introuvable.");
  }

  return {
    user: toMerchantUser(data),
    merchant,
  };
}

function deriveCompanyName(profile: GoogleMerchantProfile) {
  const trimmedName = profile.fullName.trim();

  if (trimmedName) {
    return trimmedName;
  }

  const localPart = profile.email.split("@")[0]?.trim();
  return localPart ? localPart.slice(0, 48) : "Mon commerce";
}

export async function authenticateOrProvisionMerchantWithGoogle(
  profile: GoogleMerchantProfile,
) {
  const supabase = getSupabaseAdmin();
  const email = profile.email.trim().toLowerCase();
  const existingUser = await supabase
    .from("merchant_users")
    .select("*")
    .eq("email", email)
    .maybeSingle<MerchantUserRow>();

  if (existingUser.error) {
    throw new Error(`Connexion Google impossible: ${existingUser.error.message}`);
  }

  if (existingUser.data) {
    await ensureSupabaseAuthUser({
      email,
      firstName: existingUser.data.first_name,
      lastName: existingUser.data.last_name,
      merchantId: existingUser.data.merchant_id,
      merchantUserId: existingUser.data.id,
      authProvider: "google" as const,
      avatarUrl: profile.avatarUrl,
      existingAuthUserId: profile.authUserId,
    });

    const merchant = await getSupabaseMerchantProfile(existingUser.data.merchant_id);

    if (!merchant) {
      throw new Error("Marchand introuvable.");
    }

    return {
      user: toMerchantUser(existingUser.data),
      merchant,
      isNew: false,
    };
  }

  const merchantId = generateId("merchant");
  const userId = generateId("user");
  const firstName = profile.firstName.trim();
  const lastName = profile.lastName.trim();
  const fullName = profile.fullName.trim();
  const companyName = deriveCompanyName(profile);
  const contactName = fullName || `${firstName} ${lastName}`.trim();
  const createdAt = new Date().toISOString();
  const trialEndDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const workspaceId = `workspace-${merchantId}`;
  const locationCode = `SITE-${merchantId.slice(-4)}`.toUpperCase();

  await ensureMerchantWorkspaceRecord({
    workspaceId,
    name: companyName,
    createdAt,
  });

  const merchantInsert = await supabase.from("merchants").insert({
    id: merchantId,
    workspace_id: workspaceId,
    location_code: locationCode,
    location_status: "active",
    time_zone: "Europe/Paris",
    company_name: companyName,
    logo_text: defaultMerchantLogoText(companyName),
    logo_url: null,
    industry: "",
    restaurant_type: "Brasserie",
    city: "",
    address: "",
    contact_name: contactName,
    phone: "",
    restaurant_email: "",
    website_url: "",
    appointment_url: "",
    onboarding_completed: false,
    preferred_goals: [],
    diffusion_support: [],
    google_review_url: "",
    instagram_url: "",
    facebook_url: "",
    tiktok_url: "",
    tripadvisor_url: "",
    custom_link_url: "",
    default_prize_cost: 3,
    redemption_pin_hash: hashPassword("0000"),
    redemption_pin_encrypted: encryptRedemptionPin("0000"),
    created_at: createdAt,
  });

  if (merchantInsert.error) {
    await supabase.from("merchant_workspaces").delete().eq("id", workspaceId);
    throw new Error(`Création du marchand impossible: ${merchantInsert.error.message}`);
  }

  const userInsert = await supabase.from("merchant_users").insert({
    id: userId,
    merchant_id: merchantId,
    first_name: firstName || fullName || "Compte",
    last_name: lastName,
    email,
    password_hash: hashPassword(crypto.randomUUID()),
    created_at: createdAt,
  });

  if (userInsert.error) {
    await supabase.from("merchants").delete().eq("id", merchantId);
    throw new Error(`Création du compte Google impossible: ${userInsert.error.message}`);
  }

  const membershipId = `membership-${userId}`;
  const membershipInsert = await supabase.from("merchant_workspace_memberships").insert({
    id: membershipId,
    workspace_id: workspaceId,
    merchant_user_id: userId,
    role: "owner",
    status: "active",
    created_at: createdAt,
  });

  if (membershipInsert.error) {
    await supabase.from("merchant_users").delete().eq("id", userId);
    await supabase.from("merchants").delete().eq("id", merchantId);
    await supabase.from("merchant_workspaces").delete().eq("id", workspaceId);
    throw new Error(`Création de l’accès marchand impossible: ${membershipInsert.error.message}`);
  }

  const locationMembershipInsert = await supabase.from("merchant_membership_locations").insert({
    membership_id: membershipId,
    merchant_id: merchantId,
  });

  if (locationMembershipInsert.error) {
    await supabase.from("merchant_workspace_memberships").delete().eq("id", membershipId);
    await supabase.from("merchant_users").delete().eq("id", userId);
    await supabase.from("merchants").delete().eq("id", merchantId);
    await supabase.from("merchant_workspaces").delete().eq("id", workspaceId);
    throw new Error(`Création de l’accès au site impossible: ${locationMembershipInsert.error.message}`);
  }

  await saveBillingDatesForUser(userId, {
    trial_start_date: createdAt,
    trial_end_date: trialEndDate,
    subscription_current_period_end: null,
  });
  await assignEstablishmentBillingUser(merchantId, userId);

  await ensureSupabaseAuthUser({
    email,
    firstName: firstName || fullName || "Compte",
    lastName,
    merchantId,
    merchantUserId: userId,
    authProvider: "google" as const,
    avatarUrl: profile.avatarUrl,
    existingAuthUserId: profile.authUserId,
  });

  return {
    user: {
      id: userId,
      merchantId,
      workspaceId,
      role: "owner" as const,
      firstName: firstName || fullName || "Compte",
      lastName,
      email,
      password: "",
      createdAt,
      authProvider: "google" as const,
      avatarUrl: profile.avatarUrl,
    },
    merchant: {
      id: merchantId,
      workspaceId,
      locationCode,
      locationStatus: "active" as const,
      companyName,
      logoText: defaultMerchantLogoText(companyName),
      logoUrl: undefined,
      industry: undefined,
      restaurantType: "Brasserie",
      city: undefined,
      address: undefined,
      contactName: contactName || undefined,
      phone: undefined,
      restaurantEmail: undefined,
      websiteUrl: undefined,
      onboardingCompleted: false,
      preferredGoals: [],
      diffusionSupport: [],
      googleReviewUrl: "",
      instagramUrl: "",
      facebookUrl: "",
      tiktokUrl: "",
      tripadvisorUrl: "",
      defaultPrizeCost: 3,
      timeZone: "Europe/Paris",
      trialStartDate: createdAt,
      trialEndDate,
      subscriptionCancelAtPeriodEnd: false,
      createdAt,
    },
    isNew: true,
  };
}

type MerchantWorkspaceRow = {
  id: string;
  name: string;
  slug: string;
  default_time_zone: string;
  created_at: string;
  stripe_customer_id?: string|null;
  stripe_subscription_id?: string|null;
  stripe_subscription_status?: MerchantSubscriptionStatus|null;
  subscription_cancel_at_period_end?: boolean|null;
};

function toMerchantWorkspace(row: MerchantWorkspaceRow): MerchantWorkspace {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    defaultTimeZone: row.default_time_zone,
    createdAt: row.created_at,
    stripeCustomerId: row.stripe_customer_id ?? undefined,
    stripeSubscriptionId: row.stripe_subscription_id ?? undefined,
    stripeSubscriptionStatus: row.stripe_subscription_status ?? undefined,
    subscriptionCancelAtPeriodEnd: row.subscription_cancel_at_period_end ?? undefined,
  };
}

type MembershipLocationRow = {
  merchant_id: string;
  merchant: MerchantRow | null;
};

type WorkspaceMembershipRow = {
  id: string;
  workspace_id: string;
  status: "active" | "suspended";
  role: MerchantWorkspaceRole;
  workspace: MerchantWorkspaceRow | null;
  locations: MembershipLocationRow[];
  location_count: { count: number }[];
};

const EMBEDDED_MEMBERSHIP_LOCATIONS_LIMIT = 50;
const membershipLocationColumns =
  "merchant_id, merchant:merchants!merchant_membership_locations_merchant_id_fkey(*)";

async function readWorkspaceMembership(merchantUserId: string) {
  let total: number | null | undefined;
  const result = await readAllRows(async (start, end) => {
    const page = await getSupabaseAdmin().from("merchant_workspace_memberships")
    .select(`
      id, role, status, workspace_id,
      workspace:merchant_workspaces(id, name, slug, default_time_zone, created_at, stripe_customer_id, stripe_subscription_id, stripe_subscription_status, subscription_cancel_at_period_end),
      locations:merchant_membership_locations(${membershipLocationColumns}),
      location_count:merchant_membership_locations(count)
    `, { count: "exact" })
    .eq("merchant_user_id", merchantUserId)
    .order("created_at", { ascending: true }).order("id").range(start, end)
    .order("merchant_id", { referencedTable: "locations" })
    .limit(EMBEDDED_MEMBERSHIP_LOCATIONS_LIMIT, { referencedTable: "locations" })
    .overrideTypes<WorkspaceMembershipRow[], { merge: false }>();
    if (total != null && page.count !== total) return { data: null, error: { message: "membership count changed" } };
    total = page.count;
    return page;
  });
  if (!result.error && (total == null || result.data?.length !== total)) return { data: null, error: { message: "incomplete memberships" } };
  return result;
}

export async function getSupabaseMerchantWorkspaceContext(
  merchantUserId: string,
  fallbackMerchant: Merchant,
  existingMembership?: Awaited<ReturnType<typeof readWorkspaceMembership>>,
  activeLocationId?: string,
  allowOtherWorkspace = false,
) {
  return measureServerStage("auth.workspace", () =>
    resolveMerchantWorkspaceContext(merchantUserId, fallbackMerchant, existingMembership, activeLocationId, allowOtherWorkspace));
}

type MerchantAccessFailure = "suspended" | "absent" | "inconsistent" | "unavailable";
export class MerchantAccessError extends Error {
  readonly status: number;
  constructor(readonly reason: MerchantAccessFailure) {
    super(reason === "unavailable"
      ? "Accès temporairement indisponible. Réessayez plus tard."
      : "Votre accès nécessite une vérification. Contactez l’assistance.");
    this.name = "MerchantAccessError";
    this.status = reason === "unavailable" ? 503 : 403;
  }
}

async function resolveMerchantWorkspaceContext(
  merchantUserId: string,
  fallbackMerchant: Merchant,
  existingMembership?: Awaited<ReturnType<typeof readWorkspaceMembership>>,
  activeLocationId?: string,
  allowOtherWorkspace = false,
) {
  if (!isSupabaseConfigured()) throw new MerchantAccessError("unavailable");

  try {
    const supabase = getSupabaseAdmin();
    const membershipQuery = existingMembership ?? await readWorkspaceMembership(merchantUserId);

    if (membershipQuery.error || !membershipQuery.data) throw new MerchantAccessError("unavailable");
    const memberships = membershipQuery.data;
    if (memberships.some(m => m.status !== "active" && m.status !== "suspended")) throw new MerchantAccessError("inconsistent");
    const active = memberships.filter(m => m.status === "active");
    if (!active.length) throw new MerchantAccessError(memberships.some(m => m.status === "suspended") ? "suspended" : "absent");
    const contexts = [];
    for (const membership of active) {
      if (!membership.workspace || membership.workspace.id !== membership.workspace_id || !["owner", "admin", "manager", "cashier", "analyst"].includes(membership.role)) {
        throw new MerchantAccessError("inconsistent");
      }
      // Compare with the exact count so a PostgREST row cap cannot hide an authorized site.
      const complete = membership.locations.length === membership.location_count[0]?.count;
      const allLocations = complete ? null : await readAllRows((start, end) =>
        supabase.from("merchant_membership_locations")
          .select(membershipLocationColumns, { count: "exact" })
          .eq("membership_id", membership.id).order("merchant_id").range(start, end)
          .overrideTypes<MembershipLocationRow[], { merge: false }>());
      if (allLocations?.error || (allLocations && !allLocations.data)) throw new MerchantAccessError("unavailable");
      const locationRows = complete ? membership.locations : allLocations?.data;
      if (!locationRows || locationRows.length !== membership.location_count[0]?.count) throw new MerchantAccessError("inconsistent");

      // PostgREST joins only profiles explicitly associated with this membership.
      const profiles = (locationRows ?? []).map(row => row.merchant && row.merchant.id === row.merchant_id && row.merchant.workspace_id === membership.workspace?.id && ["active", "archived"].includes(row.merchant.location_status ?? "")
        ? toMerchant(row.merchant) : undefined);
      const locations = profiles
        .filter((merchant): merchant is Merchant => Boolean(merchant))
        .filter((merchant) => merchant.locationStatus !== "archived")
        .map((merchant) => ({ merchant, role: membership.role }));

      if (profiles.some(profile => !profile)) throw new MerchantAccessError("inconsistent");
      contexts.push({ workspace: toMerchantWorkspace(membership.workspace), locations });
    }
    const requested = activeLocationId && contexts.find(context => context.locations.some(location => location.merchant.id === activeLocationId));
    if (!requested && activeLocationId && memberships.some(m => m.status === "suspended" && m.locations.some(l => l.merchant_id === activeLocationId))) throw new MerchantAccessError("suspended");
    const preferred = fallbackMerchant.workspaceId ? contexts.find(context => context.workspace.id === fallbackMerchant.workspaceId) : contexts.find(context => context.locations.some(location => location.merchant.id === fallbackMerchant.id));
    const selected = requested || (preferred?.locations.length ? preferred : undefined) ||
      (allowOtherWorkspace && contexts.find(context => context.locations.length));
    if (!selected) throw new MerchantAccessError(memberships.some(m => m.workspace_id === fallbackMerchant.workspaceId && m.status === "suspended") ? "suspended" : "absent");
    if (!selected.locations.length) throw new MerchantAccessError("absent");
    return { ...selected, switchableLocations: contexts.flatMap(context => context.locations) };
  } catch (error) {
    if (error instanceof MerchantAccessError) throw error;
    throw new MerchantAccessError("unavailable");
  }
}

export async function createSupabaseMerchantLocation(input: {
  workspaceId: string;
  merchantUserId: string;
  companyName: string;
  city: string;
  address?: string;
  timeZone?: string;
}) {
  const supabase = getSupabaseAdmin();
  const membership = await supabase
    .from("merchant_workspace_memberships")
    .select("id, role")
    .eq("workspace_id", input.workspaceId)
    .eq("merchant_user_id", input.merchantUserId)
    .eq("status", "active")
    .maybeSingle<{ id: string; role: MerchantWorkspaceRole }>();

  if (membership.error || !membership.data || !["owner", "admin"].includes(membership.data.role)) {
    throw new Error("Vous n'avez pas les droits pour ajouter un site.");
  }

  const companyName = input.companyName.trim();
  const city = input.city.trim();
  if (!companyName) throw new Error("Le nom du site est requis.");

  const merchantId = generateId("merchant");
  const locationCodeSource = city
    ? `${companyName.slice(0, 3)}-${city.slice(0, 3)}`
    : `${companyName.slice(0, 3)}-${merchantId.slice(-4)}`;
  const locationCode = locationCodeSource
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase()
    .slice(0, 8);
  const createdAt = new Date().toISOString();
  const insert = await supabase
    .from("merchants")
    .insert({
      id: merchantId,
      workspace_id: input.workspaceId,
      location_code: locationCode || merchantId.slice(-6).toUpperCase(),
      location_status: "active",
      company_name: companyName,
      logo_text: defaultMerchantLogoText(companyName),
      logo_url: null,
      industry: "",
      restaurant_type: "Brasserie",
      city,
      address: input.address?.trim() ?? "",
      contact_name: "",
      phone: "",
      restaurant_email: "",
      website_url: "",
      appointment_url: "",
      onboarding_completed: true,
      preferred_goals: [],
      diffusion_support: [],
      google_review_url: "",
      instagram_url: "",
      facebook_url: "",
      tiktok_url: "",
      tripadvisor_url: "",
      custom_link_url: "",
      default_prize_cost: 3,
      redemption_pin_hash: hashPassword("0000"),
      redemption_pin_encrypted: encryptRedemptionPin("0000"),
      time_zone: input.timeZone ?? "Europe/Paris",
      created_at: createdAt,
    })
    .select("*")
    .single<MerchantRow>();

  if (insert.error || !insert.data) throw new Error("Le site n'a pas pu être créé.");

  const existingBillingLinks = await supabase.from("merchants")
    .select("billing_user_id")
    .eq("workspace_id", input.workspaceId)
    .not("billing_user_id", "is", null);
  const billingUserIds = [...new Set((existingBillingLinks.data ?? [])
    .map((row) => row.billing_user_id as string))];
  if (existingBillingLinks.error || billingUserIds.length !== 1) {
    await supabase.from("merchants").delete().eq("id", merchantId);
    throw new Error("Titulaire de facturation introuvable pour ce compte.");
  }
  await assignEstablishmentBillingUser(merchantId, billingUserIds[0]);

  const memberships = await supabase
    .from("merchant_workspace_memberships")
    .select("id, role")
    .eq("workspace_id", input.workspaceId)
    .in("role", ["owner", "admin"]);
  if (memberships.data?.length) {
    await supabase.from("merchant_membership_locations").insert(
      memberships.data.map((item) => ({ membership_id: item.id, merchant_id: merchantId })),
    );
  }

  return toMerchant(insert.data);
}

export async function archiveSupabaseMerchantLocation(input: {
  workspaceId: string;
  merchantUserId: string;
  merchantId: string;
}) {
  const supabase = getSupabaseAdmin();
  const membership = await supabase
    .from("merchant_workspace_memberships")
    .select("id, role")
    .eq("workspace_id", input.workspaceId)
    .eq("merchant_user_id", input.merchantUserId)
    .eq("status", "active")
    .maybeSingle<{ id: string; role: MerchantWorkspaceRole }>();
  if (membership.error || !membership.data || !["owner", "admin"].includes(membership.data.role)) {
    throw new Error("Vous n'avez pas les droits pour archiver un site.");
  }
  const association = await supabase.from("merchant_membership_locations")
    .select("merchant_id").eq("membership_id", membership.data.id)
    .eq("merchant_id", input.merchantId).maybeSingle();
  if (association.error || !association.data) throw new Error("Accès à ce site refusé.");

  const activeCount = await supabase
    .from("merchants")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", input.workspaceId)
    .eq("location_status", "active");
  if ((activeCount.count ?? 0) <= 1) throw new Error("Conservez au moins un site actif.");

  const updated = await supabase
    .from("merchants")
    .update({ location_status: "archived" })
    .eq("id", input.merchantId)
    .eq("workspace_id", input.workspaceId)
    .select("*")
    .maybeSingle<MerchantRow>();
  if (updated.error || !updated.data) throw new Error("Le site n'a pas pu être archivé.");
  return toMerchant(updated.data);
}

export async function setMerchantStripeCustomerIdInSupabase(
  merchantId: string,
  stripeCustomerId: string,
) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("merchants")
    .update({ stripe_customer_id: stripeCustomerId })
    .eq("id", merchantId);

  if (error) {
    throw new Error(`Enregistrement du client Stripe impossible: ${error.message}`);
  }
}

export async function findMerchantByStripeCustomerIdInSupabase(stripeCustomerId: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("merchants")
    .select("*")
    .eq("stripe_customer_id", stripeCustomerId)
    .maybeSingle<MerchantRow>();

  if (error || !data) {
    return null;
  }

  return toMerchant(data);
}

export async function syncMerchantBillingFromStripeCustomerIdInSupabase(
  stripeCustomerId: string,
) {
  const merchant = await findMerchantByStripeCustomerIdInSupabase(stripeCustomerId);

  if (!merchant) {
    throw new Error("Marchand Stripe introuvable.");
  }

  const stripe = getStripeClient();
  const subscriptions = await stripe.subscriptions.list({
    customer: stripeCustomerId,
    status: "all",
    limit: 20,
  });

  const subscription =
    subscriptions.data.find((item) =>
      ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"].includes(item.status),
    ) ?? subscriptions.data[0];

  if (!subscription) {
    return merchant;
  }

  await updateMerchantBillingFromStripeSubscriptionInSupabase(merchant.id, subscription);
  return getSupabaseMerchantProfile(merchant.id);
}

export async function updateMerchantBillingFromStripeSubscriptionInSupabase(merchantId: string, subscription: Stripe.Subscription) {
  await syncStripeSubscription(subscription.id, merchantId, typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id);
}

export function getMerchantBillingForAccount(merchant: Merchant): MerchantBillingSummary {
  return getMerchantBillingSummary(merchant);
}

export async function updateMerchantOnboardingInSupabase(
  userId: string,
  input: MerchantOnboardingInput,
) {
  const supabase = getSupabaseAdmin();
  const userQuery = await supabase
    .from("merchant_users")
    .select("merchant_id")
    .eq("id", userId)
    .single<{ merchant_id: string }>();

  if (userQuery.error || !userQuery.data) {
    throw new Error("Utilisateur introuvable.");
  }

  const companyName = input.companyName.trim();
  const update = await supabase
    .from("merchants")
    .update({
      company_name: companyName,
      logo_text: defaultMerchantLogoText(companyName),
      industry: input.industry.trim(),
      industry_subsector: input.industrySubsector?.trim() || null,
      restaurant_type: input.restaurantType.trim(),
      city: input.city.trim(),
      address: input.address.trim(),
      contact_name: input.contactName.trim(),
      phone: input.phone.trim(),
      restaurant_email: input.restaurantEmail.trim().toLowerCase(),
      website_url: input.websiteUrl.trim(),
      appointment_url: input.appointmentUrl.trim(),
      default_prize_cost: input.defaultPrizeCost,
      preferred_goals: input.preferredGoals,
      diffusion_support: input.diffusionSupport,
      google_review_url: input.googleReviewUrl.trim(),
      google_place_name: input.googlePlaceName?.trim() ?? null,
      google_place_address: input.googlePlaceAddress?.trim() ?? null,
      google_place_rating: input.googlePlaceRating ?? null,
      google_place_review_count: input.googlePlaceReviewCount ?? null,
      instagram_url: input.instagramUrl.trim(),
      facebook_url: input.facebookUrl.trim(),
      tiktok_url: input.tiktokUrl.trim(),
      tripadvisor_url: input.tripadvisorUrl.trim(),
      custom_link_url: input.customLinkUrl.trim(),
      redemption_pin_hash: hashPassword(input.redemptionPin?.trim() || "0000"),
      redemption_pin_encrypted: encryptRedemptionPin(input.redemptionPin?.trim() || "0000"),
      onboarding_completed: true,
    })
    .eq("id", userQuery.data.merchant_id);

  if (update.error) {
    throw new Error("Onboarding impossible.");
  }

  const merchantWorkspace = await supabase
    .from("merchants")
    .select("workspace_id")
    .eq("id", userQuery.data.merchant_id)
    .maybeSingle<{ workspace_id: string | null }>();
  if (merchantWorkspace.data?.workspace_id) {
    await supabase
      .from("merchant_workspaces")
      .update({ name: companyName })
      .eq("id", merchantWorkspace.data.workspace_id);
  }

  const merchant = await getSupabaseMerchantProfile(userQuery.data.merchant_id);

  if (!merchant) {
    throw new Error("Marchand introuvable.");
  }

  return merchant;
}

export async function updateMerchantAccountInSupabase(
  userId: string,
  input: MerchantAccountSettingsInput,
  merchantId?: string,
) {
  const supabase = getSupabaseAdmin();
  const userQuery = await supabase
    .from("merchant_users")
    .select("id, merchant_id")
    .eq("id", userId)
    .single<{ id: string; merchant_id: string }>();

  if (userQuery.error || !userQuery.data) {
    throw new Error("Utilisateur introuvable.");
  }

  const targetMerchantId = merchantId ?? userQuery.data.merchant_id;

  const previousMerchantQuery = await supabase
    .from("merchants")
    .select("company_name")
    .eq("id", targetMerchantId)
    .maybeSingle<{ company_name: string }>();

  if (previousMerchantQuery.error || !previousMerchantQuery.data) {
    throw new Error("Etablissement introuvable.");
  }

  const email = input.email.trim().toLowerCase();
  const existingUser = await supabase
    .from("merchant_users")
    .select("id")
    .eq("email", email)
    .neq("id", userId)
    .maybeSingle<{ id: string }>();

  if (existingUser.error) {
    throw new Error("Vérification de l'adresse e-mail impossible.");
  }

  if (existingUser.data) {
    throw new Error("Cette adresse e-mail est déjà utilisée.");
  }

  const companyName = input.companyName.trim();
  const merchantUpdate = await supabase
    .from("merchants")
    .update({
      company_name: companyName,
      logo_text: defaultMerchantLogoText(companyName),
      industry: input.industry.trim(),
      industry_subsector: input.industrySubsector?.trim() || null,
      restaurant_type: input.restaurantType.trim(),
      city: input.city.trim(),
      address: input.address.trim(),
      contact_name: input.contactName.trim(),
      phone: input.phone.trim(),
      restaurant_email: input.restaurantEmail.trim().toLowerCase(),
      website_url: input.websiteUrl.trim(),
      appointment_url: input.appointmentUrl.trim(),
      google_review_url: input.googleReviewUrl.trim(),
      google_place_name: input.googlePlaceName?.trim() ?? null,
      google_place_address: input.googlePlaceAddress?.trim() ?? null,
      google_place_rating: input.googlePlaceRating ?? null,
      google_place_review_count: input.googlePlaceReviewCount ?? null,
      instagram_url: input.instagramUrl.trim(),
      facebook_url: input.facebookUrl.trim(),
      tiktok_url: input.tiktokUrl.trim(),
      tripadvisor_url: input.tripadvisorUrl.trim(),
      custom_link_url: input.customLinkUrl.trim(),
      time_zone: input.timeZone.trim() || "Europe/Paris",
      default_prize_cost: input.defaultPrizeCost,
      ...(input.redemptionPin
        ? {
            redemption_pin_hash: hashPassword(input.redemptionPin),
            redemption_pin_encrypted: encryptRedemptionPin(input.redemptionPin),
          }
        : {}),
    })
    .eq("id", targetMerchantId);

  if (merchantUpdate.error) {
    throw new Error("Mise a jour du compte impossible.");
  }

  await syncCampaignDefaultEmailSenderNames(
    targetMerchantId,
    previousMerchantQuery.data.company_name,
    companyName,
  );

  const userUpdate = await supabase
    .from("merchant_users")
    .update({
      first_name: input.firstName.trim(),
      last_name: input.lastName.trim(),
      email,
    })
    .eq("id", userId);

  if (userUpdate.error) {
    throw new Error("Mise a jour du profil utilisateur impossible.");
  }

  await ensureSupabaseAuthUser({
    email,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    merchantId: userQuery.data.merchant_id,
    merchantUserId: userId,
  });

  const [merchant, user] = await Promise.all([
    getSupabaseMerchantProfile(targetMerchantId),
    getSupabaseMerchantUser(userId),
  ]);

  if (!merchant || !user) {
    throw new Error("Compte introuvable apres mise a jour.");
  }

  return { merchant, user };
}

export async function syncMerchantUsersToSupabaseAuthInSupabase() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("merchant_users")
    .select("id, merchant_id, first_name, last_name, email")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error("Lecture des comptes marchands impossible.");
  }

  const merchantUsers =
    (data as Array<{
      id: string;
      merchant_id: string;
      first_name: string;
      last_name: string;
      email: string;
    }> | null) ?? [];

  const synced: string[] = [];

  for (const user of merchantUsers) {
    await ensureSupabaseAuthUser({
      email: user.email,
      password:
        user.email.toLowerCase() === DEMO_MERCHANT_LOGIN.email
          ? DEMO_MERCHANT_LOGIN.password
          : undefined,
      firstName: user.first_name,
      lastName: user.last_name,
      merchantId: user.merchant_id,
      merchantUserId: user.id,
    });
    synced.push(user.email);
  }

  return {
    total: synced.length,
    emails: synced,
  };
}
