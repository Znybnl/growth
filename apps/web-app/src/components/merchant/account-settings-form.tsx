"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Link2, ShieldCheck, Store, UserRound } from "lucide-react";

import { AccountFieldsSkeleton } from "@/components/merchant/account-fields-skeleton";
import { AccountSectionCard } from "@/components/merchant/account-section-card";
import { AffiliateReferralCard } from "@/components/merchant/affiliate-referral-card";
import type { AffiliateSummary } from "@/lib/types";
import { GainNotificationSettings } from "@/components/merchant/gain-notification-settings";
import { RewardReminderSettings } from "@/components/merchant/reward-reminder-settings";
import { AccountLocationPanel } from "@/components/merchant/account-location-panel";
import { AccountEstablishmentLogo } from "@/components/merchant/account-establishment-logo";
import { canAccessMerchantRole } from "@/lib/merchant-access";
import { BillingSubscriptionCard } from "@/components/merchant/billing-subscription-card";
import { GoogleReviewPlacePicker } from "@/components/merchant/google-review-place-picker";
import { MarketingActionIcon } from "@/components/merchant/marketing-action-icon";
import { MARKETING_ACTION_CATALOG } from "@/lib/marketing-action-library";
import { Button } from "@/components/ui/button";
import { ValidationDialog } from "@/components/ui/validation-dialog";
import { captureClientProductEvent } from "@/lib/client-product-analytics";
import { useProductStepTracking } from "@/components/analytics/product-step-tracking";
import {
  beautySubsectorOptions,
  isLegacyBeautySubsector,
  INDUSTRY_OPTIONS,
  isBeautyIndustry,
  isRestaurantIndustry,
} from "@/lib/merchant-options";
import {
  Merchant,
  MerchantAccountSettingsInput,
  MerchantLocationAccess,
  MerchantRedemptionPinState,
  MerchantUser,
  MerchantBillingSummary,
} from "@/lib/types";

type AccountSettingsFormProps = {
  merchant: Merchant;
  user: MerchantUser;
  locations: MerchantLocationAccess[];
  redemptionPinStates: Record<string, MerchantRedemptionPinState>;
  billing: MerchantBillingSummary;
  multicurrencyBilling?: boolean;
  affiliateSummary?: AffiliateSummary | null;
  paymentReturn?: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
};

type AccountTab = "establishment" | "user" | "subscription";

function accountTabFromHash(hash: string, initialTab: AccountTab): AccountTab {
  if (!hash) return initialTab;
  const normalizedHash = hash.replace(/^#/, "");
  return normalizedHash === "account-user"
    ? "user"
    : normalizedHash === "account-subscription"
      ? "subscription"
      : "establishment";
}

function useAccountDetails<T>(url: string | null, method: "GET" | "POST" = "GET") {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data: T | null }>();
  const key = url ? `${url}:${attempt}` : null;
  const current = result?.key === key ? result : undefined;

  useEffect(() => {
    if (!url || !key || current) return;
    const controller = new AbortController();
    fetch(url, { method, cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Account detail unavailable");
        const data = await response.json() as T;
        if (!controller.signal.aborted) setResult({ key, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, data: null });
      });
    return () => controller.abort();
  }, [url, method, key, current]);

  return { data: current?.data, retry: () => setAttempt(value => value + 1) };
}

function AccountDetailFeedback({ loading, error, retry }: { loading: string; error?: string; retry: () => void }) {
  return error ? (
    <div className="flex flex-wrap items-center gap-3 text-sm text-ash" role="status">
      <p>{error}</p>
      <Button type="button" variant="secondary" onClick={retry}>Réessayer</Button>
    </div>
  ) : <AccountFieldsSkeleton label={loading} />;
}

const inputClass =
  "w-full min-h-[var(--okado-control-height)] rounded-[var(--okado-radius-control)] border border-fog bg-white px-4 py-2.5 text-sm text-carbon outline-none transition placeholder:text-ash focus:border-aubergine focus:shadow-[0_0_0_3px_rgba(97,31,105,0.14)]";

const accountSocialLinks = MARKETING_ACTION_CATALOG.filter(({ key }) =>
  ["instagram", "facebook", "tiktok", "tripadvisor", "custom"].includes(key),
);

function createAccountSettingsForm(
  merchant: Merchant,
  user: MerchantUser,
  redemptionPinState?: MerchantRedemptionPinState,
): MerchantAccountSettingsInput {
  return {
    companyName: merchant.companyName,
    industry: merchant.industry ?? "",
    industrySubsector: merchant.industrySubsector ?? "",
    restaurantType: merchant.restaurantType ?? "Brasserie",
    city: merchant.city ?? "",
    address: merchant.address ?? "",
    contactName: merchant.contactName ?? "",
    phone: merchant.phone ?? "",
    restaurantEmail: merchant.restaurantEmail ?? "",
    websiteUrl: merchant.websiteUrl ?? "",
    appointmentUrl: merchant.appointmentUrl ?? "",
    googleReviewUrl: merchant.googleReviewUrl ?? "",
    googlePlaceName: merchant.googlePlaceName ?? "",
    googlePlaceAddress: merchant.googlePlaceAddress ?? "",
    googlePlaceRating: merchant.googlePlaceRating,
    googlePlaceReviewCount: merchant.googlePlaceReviewCount,
    instagramUrl: merchant.instagramUrl ?? "",
    facebookUrl: merchant.facebookUrl ?? "",
    tiktokUrl: merchant.tiktokUrl ?? "",
    tripadvisorUrl: merchant.tripadvisorUrl ?? "",
    customLinkUrl: merchant.customLinkUrl ?? "",
    timeZone: merchant.timeZone ?? "Europe/Paris",
    defaultPrizeCost: merchant.defaultPrizeCost ?? 3,
    redemptionPin: redemptionPinState?.value ?? undefined,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
  };
}

export function AccountSettingsForm({
  merchant,
  user,
  locations,
  redemptionPinStates,
  billing,
  affiliateSummary,
  paymentReturn = false,
  multicurrencyBilling = false,
  onDirtyChange,
}: AccountSettingsFormProps) {
  const router = useRouter();
  const [initialPinStates, setInitialPinStates] = useState(redemptionPinStates);
  const [selectedLocationId, setSelectedLocationId] = useState(merchant.id);
  const [pendingLocationId, setPendingLocationId] = useState<string | null>(null);
  const [pendingTab, setPendingTab] = useState<AccountTab | null>(null);
  const [form, setForm] = useState<MerchantAccountSettingsInput>(() =>
    createAccountSettingsForm(merchant, user, redemptionPinStates[merchant.id]),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [notificationEmail, setNotificationEmail] = useState(user.email);
  const [error, setError] = useState<string | null>(null);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const initialTab = paymentReturn ? "subscription" : "establishment";
  const activeTab = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("hashchange", onStoreChange);
      return () => window.removeEventListener("hashchange", onStoreChange);
    },
    () => accountTabFromHash(window.location.hash, initialTab),
    () => initialTab,
  );

  const selectedMerchant =
    selectedLocationId === merchant.id
      ? merchant
      : locations.find(({ merchant: location }) => location.id === selectedLocationId)?.merchant ?? merchant;
  const canEditLogo = !!selectedMerchant.workspaceId && canAccessMerchantRole(
    locations.find(({ merchant: location }) => location.id === selectedMerchant.id)?.role, ["owner", "admin"],
  );
  const initialPin = initialPinStates[selectedMerchant.id];
  const pinRead = useAccountDetails<{ pin: MerchantRedemptionPinState }>(initialPin ? null :
    `/api/account/details?section=pin&locationId=${encodeURIComponent(selectedMerchant.id)}`);
  const selectedPinState = initialPin ?? pinRead.data?.pin;

  const showAffiliate = user.role !== undefined && ["owner", "admin"].includes(user.role);
  const loadAffiliate = showAffiliate && affiliateSummary === undefined && activeTab === "user";
  const affiliation = useAccountDetails<{ summary: AffiliateSummary | null }>(
    loadAffiliate ? "/api/account/details?section=affiliate" : null,
  );
  const displayedAffiliate = affiliateSummary ?? affiliation.data?.summary;

  const loadBilling = activeTab === "subscription" && Boolean(billing.stripeCustomerId &&
    (paymentReturn || (!billing.stripeSubscriptionId && !billing.subscriptionStatus)));
  const billingRead = useAccountDetails<{ billing: MerchantBillingSummary; synced: boolean }>(
    loadBilling ? `/api/account/details?section=billing${paymentReturn ? "&billing=success" : ""}` : null, "POST",
  );

  const lastBillingRefresh = useRef<typeof billingRead.data>(undefined);
  useEffect(() => {
    if (billingRead.data?.synced && billingRead.data !== lastBillingRefresh.current) {
      lastBillingRefresh.current = billingRead.data;
      router.refresh();
    }
  }, [billingRead.data, router]);
  useProductStepTracking("account_tab_viewed", activeTab);

  useEffect(() => {
    const tab = document.getElementById(`account-${activeTab}-tab`);
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeTab]);

  function applyTabSelection(tab: AccountTab) {
    const nextHash = `#account-${tab === "establishment" ? "establishment" : tab === "user" ? "user" : "subscription"}`;
    window.history.replaceState(null, "", nextHash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  function selectTab(tab: AccountTab) {
    if (tab === activeTab) return;
    if (isDirty) {
      setPendingTab(tab);
      return;
    }
    applyTabSelection(tab);
  }

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const isRestaurant = isRestaurantIndustry(form.industry);
  const placeLabel = isRestaurant ? "restaurant" : "commerce";

  function applyLocationSelection(locationId: string) {
    const nextMerchant =
      locationId === merchant.id
        ? merchant
        : locations.find(({ merchant: location }) => location.id === locationId)?.merchant;

    if (!nextMerchant) return;

    setSelectedLocationId(locationId);
    pinRead.retry();
    setForm(createAccountSettingsForm(nextMerchant, user, initialPinStates[nextMerchant.id]));
    setIsDirty(false);
    onDirtyChange?.(false);
    setError(null);
    setIsSuccessOpen(false);
    setPendingLocationId(null);
  }

  function requestLocationSelection(locationId: string) {
    if (locationId === selectedLocationId) return;

    if (isDirty) {
      setPendingLocationId(locationId);
      return;
    }

    applyLocationSelection(locationId);
  }

  function updateField<Key extends keyof MerchantAccountSettingsInput>(
    key: Key,
    value: MerchantAccountSettingsInput[Key],
  ) {
    if (!isDirty) {
      setIsDirty(true);
      onDirtyChange?.(true);
    }
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateIndustry(industry: string) {
    if (!isDirty) {
      setIsDirty(true);
      onDirtyChange?.(true);
    }
    setForm((current) => ({
      ...current,
      industry,
      industrySubsector: isBeautyIndustry(industry) ? current.industrySubsector ?? "" : "",
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPinState) return;
    const redemptionPin = form.redemptionPin ?? selectedPinState.value ?? "";
    setError(null);
    setIsSuccessOpen(false);
    setIsSaving(true);

    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, redemptionPin, locationId: selectedLocationId }),
      });
      const payload = (await response.json()) as { error?: string; user?: { email: string } };

      if (!response.ok) {
        throw new Error(payload.error ?? "Mise à jour impossible.");
      }

      setIsDirty(false);
      onDirtyChange?.(false);
      setNotificationEmail(payload.user?.email ?? form.email.trim().toLowerCase());
      if (initialPin) {
        setInitialPinStates(current => ({ ...current, [selectedLocationId]: {
          value: redemptionPin || "0000", configured: true, recoverable: true,
        } }));
      }
      setIsSuccessOpen(true);
      captureClientProductEvent("account_settings_saved", {
        hasGoogleReviewUrl: Boolean(form.googleReviewUrl),
        hasSocialLinks: Boolean(form.instagramUrl || form.facebookUrl || form.tiktokUrl || form.tripadvisorUrl),
      });
    } catch (submitError) {
      captureClientProductEvent("account_settings_save_failed", {
        errorType: submitError instanceof Error ? submitError.name : "unknown",
      });
      setError(submitError instanceof Error ? submitError.message : "Mise à jour impossible.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form id="account-settings-form" onSubmit={handleSubmit}>
      <div className="okado-account-toolbar">
        <div role="tablist" aria-label="Sections du compte" className="flex min-w-0 gap-1 overflow-x-auto px-1 py-1">
          {([
            ["establishment", "Établissement"],
            ["user", "Utilisateur"],
            ["subscription", "Abonnement"],
          ] as const).map(([tab, label]) => (
            <button
              key={tab}
              id={`account-${tab}-tab`}
              type="button"
              role="tab"
              aria-label={label}
              aria-selected={activeTab === tab}
              aria-controls={`account-tabpanel-${tab}`}
              tabIndex={activeTab === tab ? 0 : -1}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                event.preventDefault();
                const tabOrder: AccountTab[] = ["establishment", "user", "subscription"];
                const currentIndex = tabOrder.indexOf(tab);
                const offset = event.key === "ArrowRight" ? 1 : -1;
                const nextTab = tabOrder[(currentIndex + offset + tabOrder.length) % tabOrder.length];
                selectTab(nextTab);
                window.requestAnimationFrame(() => document.getElementById(`account-${nextTab}-tab`)?.focus());
              }}
              onClick={() => selectTab(tab)}
              className={`shrink-0 rounded-[4px] px-1 py-2.5 text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aubergine sm:px-4 sm:text-sm ${activeTab === tab ? "bg-purple-haze text-aubergine" : "text-ash hover:bg-[#f7f0fa] hover:text-aubergine"}`}
            >
              <span className="sm:hidden">{tab === "establishment" ? "Étab." : tab === "subscription" ? "Abonn." : label}</span>
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
        <Button type="submit" disabled={isSaving || !selectedPinState} variant="primary" size="default" className="shrink-0 px-5">
          {isSaving ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>
      <div className="space-y-6 pt-6">
        {activeTab === "user" && !selectedPinState ? (
          <AccountDetailFeedback loading="Chargement du PIN de l’établissement sélectionné…"
            error={pinRead.data === null ? "Impossible de charger le PIN." : undefined}
            retry={pinRead.retry} />
        ) : null}

        {activeTab === "user" ? <div id="account-tabpanel-user" role="tabpanel" aria-labelledby="account-user-tab" className="space-y-4">
        <AccountSectionCard
        id="account-user"
        eyebrow="Mon compte"
        title="Informations de connexion"
        description="Ces informations identifient la personne qui administre le compte Okado."
        icon={UserRound}
      >
        <p className="mb-4 text-xs text-ash">
          Le prénom et le nom sont facultatifs. L’e-mail de connexion est obligatoire.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <label className="text-sm">
            <span className="mb-2 block text-ash">
              Prénom <span className="text-xs">(facultatif)</span>
            </span>
            <input
              value={form.firstName}
              onChange={(event) => updateField("firstName", event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-ash">
              Nom <span className="text-xs">(facultatif)</span>
            </span>
            <input
              value={form.lastName}
              onChange={(event) => updateField("lastName", event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="text-sm md:col-span-2">
            <span className="mb-2 block text-ash">
              E-mail de connexion <span className="text-coral-alert" aria-hidden="true">*</span>
            </span>
            <input
              type="email"
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
              className={inputClass}
              required
            />
          </label>
        </div>
        </AccountSectionCard>
        <GainNotificationSettings
          establishments={locations.map(({ merchant: location }) => location.companyName)}
          email={notificationEmail}
        />
        <RewardReminderSettings key={selectedMerchant.workspaceId ?? selectedMerchant.id} accountKey={selectedMerchant.workspaceId ?? selectedMerchant.id} />
        {loadAffiliate && !affiliation.data ? (
          <AccountDetailFeedback loading="Chargement de l’affiliation…"
            error={affiliation.data === null ? "Impossible de charger l’affiliation." : undefined}
            retry={affiliation.retry} />
        ) : null}
        {showAffiliate && displayedAffiliate?.account.status === "active" ? <AffiliateReferralCard summary={displayedAffiliate} /> : null}
        </div> : null}

        {activeTab === "establishment" ? <div id="account-tabpanel-establishment" role="tabpanel" aria-labelledby="account-establishment-tab">
          <AccountLocationPanel
          merchant={selectedMerchant}
          locations={locations}
          onSelectLocation={requestLocationSelection}
          hasUnsavedChanges={isDirty}
          />

          <nav aria-label="Accès rapide aux réglages" className="flex flex-wrap gap-2 py-4 sm:hidden">
            {[["account-location", "Informations"], ...(canEditLogo ? [["account-logo", "Logo"]] : []), ["account-channels", "Liens marketing"], ["account-pin", "PIN"]].map(([id, label]) => <button key={id} type="button" onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })} className="min-h-11 rounded-full border border-fog bg-white px-2 text-xs font-semibold text-aubergine">{label}</button>)}
          </nav>

      <section className="okado-card scroll-mt-28 p-5 md:p-6">
        <div className="flex items-start gap-3 border-b border-border/70 pb-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[4px] bg-purple-haze text-aubergine">
            <Store className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="okado-label">Établissement sélectionné</p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-graphite">Configuration de {selectedMerchant.companyName}</h2>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm leading-6 text-ash"><Store className="h-4 w-4 shrink-0" aria-hidden="true" />{selectedMerchant.city || "Ville à renseigner"}{selectedMerchant.address ? ` · ${selectedMerchant.address}` : ""}</p>
          </div>
        </div>
        <div className="pt-5">
          {canEditLogo && <AccountEstablishmentLogo key={selectedMerchant.id} locationId={selectedMerchant.id} logoUrl={selectedMerchant.logoUrl} />}
          <div id="account-location" className="scroll-mt-28">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-graphite">Informations générales</h3>
              <p className="mt-1 text-sm text-ash">Identité, coordonnées et paramètres de fonctionnement de l’établissement.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm">
            <span className="mb-2 block text-ash">
               Nom du commerce <span className="text-coral-alert" aria-hidden="true">*</span>
            </span>
            <input
              value={form.companyName}
              onChange={(event) => updateField("companyName", event.target.value)}
              className={inputClass}
              required
            />
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-ash">
              Ville / {isRestaurant ? "restaurant" : "commerce"} <span className="text-coral-alert" aria-hidden="true">*</span>
            </span>
            <input
              value={form.city}
              onChange={(event) => updateField("city", event.target.value)}
              className={inputClass}
              required
            />
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-ash">Secteur d&apos;activité</span>
            <select
              value={form.industry}
              onChange={(event) => updateIndustry(event.target.value)}
              className={inputClass}
            >
              <option value="">Choisir un secteur</option>
              {INDUSTRY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          {isBeautyIndustry(form.industry) ? (
            <label className="text-sm">
              <span className="mb-2 block text-ash">Sous-secteur</span>
              <select
                value={form.industrySubsector ?? ""}
                onChange={(event) => updateField("industrySubsector", event.target.value)}
                className={inputClass}
              >
                <option value="">Choisir un sous-secteur</option>
                {beautySubsectorOptions(form.industrySubsector).map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              {isLegacyBeautySubsector(form.industrySubsector) ? (
                <p className="mt-2 text-xs text-ash">Ancienne catégorie conservée. Choisissez une spécialité pour adapter vos suggestions de lots.</p>
              ) : null}
            </label>
          ) : null}
          <label className="text-sm">
            <span className="mb-2 block text-ash">Fuseau horaire du commerce</span>
            <select
              value={form.timeZone}
              onChange={(event) => updateField("timeZone", event.target.value)}
              className={inputClass}
            >
              <option value="Europe/Paris">France métropolitaine</option>
              <option value="America/Toronto">Canada - Est</option>
              <option value="America/Winnipeg">Canada - Centre</option>
              <option value="America/Edmonton">Canada - Rocheuses</option>
              <option value="America/Vancouver">Canada - Pacifique</option>
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-ash">Adresse</span>
            <input
              value={form.address}
              onChange={(event) => updateField("address", event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-ash">Prénom/nom du contact principal</span>
            <input
              value={form.contactName}
              onChange={(event) => updateField("contactName", event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-ash">
              Téléphone du {isRestaurant ? "restaurant" : placeLabel}
            </span>
            <input
              value={form.phone}
              onChange={(event) => updateField("phone", event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-ash">
              E-mail du {isRestaurant ? "restaurant" : placeLabel}
            </span>
            <input
              type="email"
              value={form.restaurantEmail}
              onChange={(event) => updateField("restaurantEmail", event.target.value)}
              className={inputClass}
            />
          </label>
          <label className={`text-sm ${isBeautyIndustry(form.industry) ? "" : "md:col-span-2"}`}>
            <span className="mb-2 block text-ash">
              Site internet du {isRestaurant ? "restaurant" : placeLabel}
            </span>
            <input
              type="text"
              inputMode="url"
              value={form.websiteUrl}
              onChange={(event) => updateField("websiteUrl", event.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </label>
            </div>
          </div>

          <div id="account-channels" className="mt-8 scroll-mt-28 border-t border-border/70 pt-6">
            <div className="mb-4">
              <div className="flex items-center gap-2.5">
                <Link2 className="h-4 w-4 text-primary-action-accent" aria-hidden="true" />
                <h3 className="text-base font-semibold text-graphite">Liens marketing</h3>
              </div>
              <p className="mt-1 text-sm text-ash">Gérez les liens de cet établissement et réutilisez-les dans vos jeux.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-3 rounded-[12px] border border-fog bg-white p-4 text-sm md:col-span-2" data-testid="account-link-appointment">
              <span className="flex min-w-0 flex-wrap items-center justify-between gap-3 text-carbon">
                <span className="flex min-w-0 items-center gap-3"><MarketingActionIcon actionKey="appointment" /><span className="font-semibold">Lien de prise de rendez-vous</span></span>
                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${form.appointmentUrl ? "bg-[#edf8f2] text-[#246c49]" : "bg-fog text-ash"}`} aria-hidden="true">{form.appointmentUrl ? "Renseigné" : "Optionnel"}</span>
              </span>
              <input
                type="url"
                inputMode="url"
                maxLength={500}
                value={form.appointmentUrl}
                onChange={(event) => updateField("appointmentUrl", event.target.value)}
                placeholder="https://www.planity.com/..."
                className={inputClass}
              />
              <span className="text-xs leading-5 text-ash">
                Ajoutez votre lien Planity ou celui de votre outil de réservation. Il est enregistré pour cet établissement.
              </span>
            </label>
              <GoogleReviewPlacePicker
              key={`${selectedLocationId}-${form.googleReviewUrl}`}
              className="md:col-span-2"
              value={form.googleReviewUrl}
              onChange={(nextUrl) => updateField("googleReviewUrl", nextUrl)}
              defaultQuery={form.companyName}
              city={form.city}
              compact
              icon={<MarketingActionIcon actionKey="google" />}
              description="Sélectionnez la fiche à réutiliser dans les actions de vos jeux."
              allowManualInput={false}
              selectedPlace={form.googlePlaceName ? {
                name: form.googlePlaceName,
                address: form.googlePlaceAddress ?? "",
                rating: form.googlePlaceRating,
                reviewCount: form.googlePlaceReviewCount,
              } : null}
              onPlaceChange={(place) => {
                if (!isDirty) {
                  setIsDirty(true);
                  onDirtyChange?.(true);
                }
                setForm((current) => ({
                  ...current,
                  googlePlaceName: place.name,
                  googlePlaceAddress: place.address,
                  googlePlaceRating: place.rating ?? undefined,
                  googlePlaceReviewCount: place.reviewCount ?? undefined,
                }));
              }}
            />
              {accountSocialLinks.map((entry) => <label key={entry.key} data-testid={`account-link-${entry.key}`}
                className="flex min-w-0 flex-col gap-3 rounded-[12px] border border-fog bg-white p-4 text-sm">
                <span className="flex min-w-0 flex-wrap items-center justify-between gap-3 text-carbon">
                  <span className="flex min-w-0 items-center gap-3"><MarketingActionIcon actionKey={entry.key} /><span className="font-semibold">{entry.label}</span></span>
                  <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${form[entry.field] ? "bg-[#edf8f2] text-[#246c49]" : "bg-fog text-ash"}`} aria-hidden="true">{form[entry.field] ? "Renseigné" : "Optionnel"}</span>
                </span>
                <input type="text" inputMode="url" aria-label={entry.label} value={form[entry.field] ?? ""}
                  onChange={(event) => updateField(entry.field, event.target.value)} placeholder={entry.placeholder}
                  className={`${inputClass} min-w-0`} />
              </label>)}
            </div>
          </div>

          <div id="account-pin" className="mt-8 scroll-mt-28 border-t border-border/70 pt-6">
            <div className="mb-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-primary-action-accent" aria-hidden="true" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash">Sécurité du retrait</p>
                  <h3 className="mt-0.5 text-base font-semibold text-graphite">Code PIN de retrait</h3>
                </div>
              </div>
              <p className="mt-1 text-sm text-ash">Le PIN de {selectedMerchant.companyName} permet à un employé de valider un lot depuis le QR code.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 md:items-end">
          {selectedPinState ? <label className="text-sm">
            <span className="mb-2 block text-ash">PIN commerçant</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]{4}"
              maxLength={4}
              minLength={4}
              required
              value={form.redemptionPin ?? selectedPinState?.value ?? ""}
              onChange={(event) => updateField("redemptionPin", event.target.value.replace(/\D/g, ""))}
              placeholder="0000"
              aria-describedby="account-pin-help"
              className={inputClass}
            />
          </label> : pinRead.data !== null ? (
            <AccountFieldsSkeleton label="Chargement du PIN…" />
          ) : null}
              {selectedPinState || pinRead.data === null ? <div id="account-pin-help" className={`rounded-[8px] px-4 py-3 text-sm ${selectedPinState?.recoverable ? "bg-purple-haze text-charcoal" : "border border-amber-200 bg-amber-50 text-amber-900"}`}>
            {!selectedPinState ? (
              <AccountDetailFeedback loading="Chargement du PIN…"
                error={pinRead.data === null ? "Impossible de charger le PIN." : undefined}
                retry={pinRead.retry} />
            ) : selectedPinState.recoverable
              ? "Le PIN affiché correspond à l’établissement sélectionné. Modifiez-le puis enregistrez pour le remplacer."
              : selectedPinState?.configured
                ? "Ce PIN existait déjà mais n’est pas récupérable depuis son ancien stockage sécurisé. Saisissez un nouveau PIN de 4 chiffres pour le remplacer."
                : "Aucun PIN n’est configuré. Le PIN 0000 sera utilisé par défaut après l’enregistrement."}
              </div> : null}
            </div>
          </div>
        </div>
      </section>
        </div> : null}

        {activeTab === "subscription" ? <div id="account-tabpanel-subscription" role="tabpanel" aria-labelledby="account-subscription-tab">
          {loadBilling && !billingRead.data ? (
            <AccountDetailFeedback loading="Actualisation de l’abonnement…"
              error={billingRead.data === null ? "Impossible d’actualiser l’abonnement." : undefined}
              retry={billingRead.retry} />
          ) : <BillingSubscriptionCard billing={billingRead.data?.billing ?? billing} multicurrency={multicurrencyBilling} />}
        </div> : null}

      {error ? (
          <div className="rounded-[8px] border border-coral-alert/30 bg-coral-alert/10 px-4 py-3 text-sm text-coral-alert">
            {error}
          </div>
        ) : null}
      <ValidationDialog
        open={isSuccessOpen}
        title="Modifications enregistrées"
        description={`Les informations de ${selectedMerchant.companyName} ont bien été mises à jour.`}
        ctaLabel="Fermer"
        onClose={() => setIsSuccessOpen(false)}
      />
      </div>
      <ValidationDialog
        open={pendingLocationId !== null}
        title="Afficher cet établissement ?"
        description="Le formulaire inférieur sera rechargé avec les informations de l’établissement choisi. Votre établissement actif dans le reste de l’application ne changera pas."
        ctaLabel="Afficher l’établissement"
        onClose={() => setPendingLocationId(null)}
        onAction={() => {
          if (pendingLocationId) applyLocationSelection(pendingLocationId);
        }}
      />
      <ValidationDialog
        open={pendingTab !== null}
        title="Changer de section ?"
        description="Vos modifications non enregistrées seront conservées dans le formulaire, mais le changement de section peut modifier le périmètre visible."
        ctaLabel="Changer de section"
        onClose={() => setPendingTab(null)}
        onAction={() => {
          if (pendingTab) {
            const nextTab = pendingTab;
            setPendingTab(null);
            applyTabSelection(nextTab);
          }
        }}
      />
    </form>
  );
}
