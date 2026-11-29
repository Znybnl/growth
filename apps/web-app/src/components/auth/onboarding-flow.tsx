"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { GoogleReviewPlacePicker } from "@/components/merchant/google-review-place-picker";
import {
  beautySubsectorOptions,
  INDUSTRY_OPTIONS,
  isBeautyIndustry,
  isRestaurantIndustry,
} from "@/lib/merchant-options";
import { ONBOARDING_STEPS, shouldShowAppointmentUrl, validateOnboardingStep } from "@/lib/onboarding-configuration";
import { Merchant } from "@/lib/types";
import { ANALYTICS_CONSENT_EVENT, hasAnalyticsConsent } from "@/lib/analytics-consent";
import { captureClientProductEvent } from "@/lib/client-product-analytics";

const inputClass =
  "w-full rounded-[12px] border border-fog bg-white px-4 py-3 text-carbon outline-none transition focus:border-aubergine focus:shadow-[0_0_0_3px_rgba(97,31,105,0.16)]";

type OnboardingFlowProps = { merchant: Merchant };
type OnboardingStep = (typeof ONBOARDING_STEPS)[number]["id"];
type OnboardingEvent = "onboarding_started" | "onboarding_step_viewed" | "onboarding_step_completed" | "onboarding_failed";
type OnboardingFailure = "validation" | "network_error" | "http_error" | "invalid_response" | "navigation_error";

function trackOnboarding(event: OnboardingEvent, step: OnboardingStep, errorType?: OnboardingFailure) {
  try {
    captureClientProductEvent(event, { step, errorType });
  } catch {
    // Measurement must never interrupt onboarding or its saved result.
  }
}

function FieldLabel({ children, required = false, showOptional = true }: { children: ReactNode; required?: boolean; showOptional?: boolean }) {
  return (
    <span className="mb-2 block text-charcoal">
      {children}{" "}
      {required ? (
        <>
          <span aria-hidden="true" className="font-semibold text-coral-alert">*</span>
          <span className="sr-only">(obligatoire)</span>
        </>
      ) : showOptional ? (
        <span className="text-ash">(facultatif)</span>
      ) : null}
    </span>
  );
}

export function OnboardingFlow({ merchant }: OnboardingFlowProps) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [companyName, setCompanyName] = useState(merchant.onboardingCompleted ? merchant.companyName ?? "" : "");
  const [industry, setIndustry] = useState(merchant.industry ?? "");
  const [industrySubsector, setIndustrySubsector] = useState(merchant.industrySubsector ?? "");
  const [city, setCity] = useState(merchant.city ?? "");
  const [contactName, setContactName] = useState(merchant.contactName ?? "");
  const [restaurantType] = useState(merchant.onboardingCompleted ? merchant.restaurantType ?? "" : "");
  const [phone, setPhone] = useState(merchant.phone ?? "");
  const [appointmentUrl, setAppointmentUrl] = useState(merchant.appointmentUrl ?? "");
  const [address, setAddress] = useState(merchant.address ?? "");
  const defaultPrizeCost = merchant.defaultPrizeCost ?? 3;
  const [googleReviewUrl, setGoogleReviewUrl] = useState(merchant.googleReviewUrl ?? "");
  const [googlePlaceName, setGooglePlaceName] = useState(merchant.googlePlaceName ?? "");
  const [googlePlaceAddress, setGooglePlaceAddress] = useState(merchant.googlePlaceAddress ?? "");
  const [googlePlaceRating, setGooglePlaceRating] = useState<number | undefined>(merchant.googlePlaceRating);
  const [googlePlaceReviewCount, setGooglePlaceReviewCount] = useState<number | undefined>(merchant.googlePlaceReviewCount);
  const [instagramUrl, setInstagramUrl] = useState(merchant.instagramUrl ?? "");
  const [facebookUrl, setFacebookUrl] = useState(merchant.facebookUrl ?? "");
  const [tiktokUrl, setTiktokUrl] = useState(merchant.tiktokUrl ?? "");
  const [tripadvisorUrl, setTripadvisorUrl] = useState(merchant.tripadvisorUrl ?? "");
  const [isAdditionalLinksOpen, setIsAdditionalLinksOpen] = useState(() => Boolean(
    merchant.facebookUrl || merchant.tiktokUrl || merchant.tripadvisorUrl,
  ));
  const [redemptionPin, setRedemptionPin] = useState("0000");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const activeStep = ONBOARDING_STEPS[activeIndex];
  const isRestaurant = isRestaurantIndustry(industry);
  const hasAdditionalLinks = Boolean(facebookUrl.trim() || tiktokUrl.trim() || tripadvisorUrl.trim());
  const hasEnteredSecondaryLink = hasAdditionalLinks;
  const trackedStart = useRef(false);
  const trackedStep = useRef<string | null>(null);

  useEffect(() => {
    const trackView = () => {
      if (!hasAnalyticsConsent()) return;
      if (!trackedStart.current) {
        trackOnboarding("onboarding_started", activeStep.id);
        trackedStart.current = true;
      }
      if (trackedStep.current !== activeStep.id) {
        trackOnboarding("onboarding_step_viewed", activeStep.id);
        trackedStep.current = activeStep.id;
      }
    };
    trackView();
    window.addEventListener(ANALYTICS_CONSENT_EVENT, trackView);
    return () => window.removeEventListener(ANALYTICS_CONSENT_EVENT, trackView);
  }, [activeStep.id]);

  function validateStep(stepIndex: number) {
    return validateOnboardingStep(ONBOARDING_STEPS[stepIndex].id, { companyName, industry, city, redemptionPin });
  }

  function goToNextStep() {
    const validationError = validateStep(activeIndex);
    if (validationError) {
      trackOnboarding("onboarding_failed", activeStep.id, "validation");
      setError(validationError);
      return;
    }
    setError(null);
    trackOnboarding("onboarding_step_completed", activeStep.id);
    setActiveIndex((current) => Math.min(current + 1, ONBOARDING_STEPS.length - 1));
  }

  async function saveOnboarding() {
    const profileError = validateStep(0);
    if (profileError) {
      trackOnboarding("onboarding_failed", "profil", "validation");
      setActiveIndex(0);
      setError(profileError);
      return;
    }
    const pinError = validateStep(ONBOARDING_STEPS.length - 1);
    if (pinError) {
      trackOnboarding("onboarding_failed", "pin", "validation");
      setError(pinError);
      return;
    }

    setIsSaving(true);
    setError(null);
    let errorType: OnboardingFailure = "network_error";

    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          industry,
          industrySubsector,
          restaurantType,
          city,
          address,
          contactName,
          phone,
          // Keep previously saved contact details; this step is no longer part of onboarding.
          restaurantEmail: merchant.restaurantEmail ?? "",
          websiteUrl: merchant.websiteUrl ?? "",
          appointmentUrl,
          defaultPrizeCost,
          preferredGoals: [],
          diffusionSupport: [],
          googleReviewUrl,
          googlePlaceName,
          googlePlaceAddress,
          googlePlaceRating,
          googlePlaceReviewCount,
          instagramUrl,
          facebookUrl,
          tiktokUrl,
          tripadvisorUrl,
          redemptionPin,
        }),
      });
      errorType = response.ok ? "invalid_response" : "http_error";
      const payload = (await response.json()) as { error?: string };

      if (!response.ok) throw new Error(payload.error ?? "Onboarding impossible.");
      trackOnboarding("onboarding_step_completed", "pin");
      errorType = "navigation_error";
      router.push("/?welcome=1");
    } catch (submitError) {
      trackOnboarding("onboarding_failed", "pin", errorType);
      setError(submitError instanceof Error ? submitError.message : "Onboarding impossible.");
      if (submitError instanceof Error && submitError.message.includes("URL invalide") && hasEnteredSecondaryLink) {
        setIsAdditionalLinksOpen(true);
        setActiveIndex(1);
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="okado-auth-onboarding okado-auth-credentials okado-card p-6 sm:p-8">
      <div className="mt-4">
        <div role="group" aria-label="Progression de l’onboarding" className="mb-4">
          <div className="mb-1 flex items-center justify-between gap-3">
            <p aria-live="polite" aria-atomic="true" className="text-sm font-semibold text-carbon">
              Étape {activeIndex + 1} sur {ONBOARDING_STEPS.length}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2" aria-hidden="true">
            {ONBOARDING_STEPS.map((step, index) => (
              <span
                key={step.id}
                className={`h-1.5 rounded-full ${index === activeIndex ? "bg-aubergine" : "bg-lavender-mist"}`}
              />
            ))}
          </div>
        </div>

        <section aria-labelledby="onboarding-step-title">
          <h1 id="onboarding-step-title" className="okado-section-title">{activeStep.title}</h1>
          {activeStep.id === "profil" ? (
            <p className="mt-2 text-sm leading-6 text-ash">
              Votre secteur nous aide à vous proposer des idées de cadeaux adaptées.
            </p>
          ) : null}
          {activeStep.id === "reseaux" ? (
            <div className="mt-2 space-y-1 text-sm leading-6 text-ash">
              <p>Ajoutez les liens utiles à vos clients. Ils pourront être repris dans les actions marketing de vos jeux.</p>
              <p><span className="font-semibold text-carbon">Tous les liens sont facultatifs et pourront être renseignés plus tard dans Mon compte.</span></p>
            </div>
          ) : null}
          {activeStep.id === "pin" ? (
            <p className="mt-2 text-sm leading-6 text-ash">
              Ce code permet à votre équipe de confirmer qu’un cadeau a bien été remis à un client.
            </p>
          ) : null}
          {activeStep.id !== "reseaux" ? (
            <p className="mt-1 text-sm text-ash"><span className="font-semibold text-coral-alert">*</span> Champ obligatoire</p>
          ) : null}

        {activeStep.id === "profil" ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="text-sm">
              <FieldLabel required>Nom de l’enseigne</FieldLabel>
              <input required value={companyName} onChange={(event) => setCompanyName(event.target.value)} placeholder="Ex. : Maison Botanique" className={inputClass} />
            </label>
            <label className="text-sm">
              <FieldLabel required>Secteur d’activité</FieldLabel>
              <select
                required
                value={industry}
                onChange={(event) => {
                  const nextIndustry = event.target.value;
                  setIndustry(nextIndustry);
                  if (!isBeautyIndustry(nextIndustry)) setIndustrySubsector("");
                }}
                className={inputClass}
              >
                <option value="">Choisir un secteur</option>
                {INDUSTRY_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            {isBeautyIndustry(industry) ? (
              <label className="text-sm">
                <FieldLabel>Sous-secteur</FieldLabel>
                <select
                  value={industrySubsector}
                  onChange={(event) => setIndustrySubsector(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Choisir un sous-secteur</option>
                  {beautySubsectorOptions(industrySubsector).map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>
            ) : null}
            <label className="text-sm">
              <FieldLabel required>Ville / {isRestaurant ? "restaurant" : "commerce"}</FieldLabel>
              <input required value={city} onChange={(event) => setCity(event.target.value)} placeholder="Ex. : Bordeaux" className={inputClass} />
            </label>
            <label className="text-sm">
              <FieldLabel>Référent de votre établissement</FieldLabel>
              <input value={contactName} onChange={(event) => setContactName(event.target.value)} className={inputClass} />
            </label>
          </div>
        ) : null}

        {activeStep.id === "reseaux" ? (
          <div>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <GoogleReviewPlacePicker
                  value={googleReviewUrl}
                  onChange={setGoogleReviewUrl}
                  defaultQuery={companyName}
                  city={city}
                  allowManualInput={false}
                  description="Sélectionnez la fiche Google que vous souhaitez proposer après la participation."
                  onAddressChange={setAddress}
                  onPhoneChange={setPhone}
                  selectedPlace={googlePlaceName ? {
                    name: googlePlaceName,
                    address: googlePlaceAddress,
                    rating: googlePlaceRating,
                    reviewCount: googlePlaceReviewCount,
                  } : null}
                  onPlaceChange={(place) => {
                    setGooglePlaceName(place.name);
                    setGooglePlaceAddress(place.address);
                    setGooglePlaceRating(place.rating ?? undefined);
                    setGooglePlaceReviewCount(place.reviewCount ?? undefined);
                  }}
                />
                <p className="mt-2 text-xs leading-5 text-ash">Si votre fiche n’apparaît pas, vous pouvez continuer sans la sélectionner.</p>
              </div>
              {shouldShowAppointmentUrl(industry) ? (
                <label className="text-sm md:col-span-2">
                  <FieldLabel showOptional={false}>Votre lien de réservation</FieldLabel>
                  <input type="url" inputMode="url" maxLength={500} value={appointmentUrl} onChange={(event) => setAppointmentUrl(event.target.value)} placeholder="https://www.planity.com/..." className={inputClass} />
                  <span className="mt-2 block text-xs leading-5 text-ash">Planity ou votre outil de prise de rendez-vous.</span>
                </label>
              ) : null}
              <label className="text-sm"><FieldLabel showOptional={false}>Instagram</FieldLabel><input type="text" inputMode="url" value={instagramUrl} onChange={(event) => setInstagramUrl(event.target.value)} placeholder="Nom du compte ou https://instagram.com/..." className={inputClass} /></label>
              <button
                type="button"
                aria-expanded={isAdditionalLinksOpen}
                aria-controls="onboarding-additional-links"
                onClick={() => setIsAdditionalLinksOpen((open) => !open)}
                className="inline-flex min-h-11 items-center gap-2 text-left text-sm font-semibold text-aubergine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aubergine focus-visible:ring-offset-2 md:col-span-2"
              >
                <span aria-hidden="true" className="text-lg leading-none">{isAdditionalLinksOpen ? "−" : "+"}</span>
                <span>
                  {isAdditionalLinksOpen
                    ? "Masquer les autres liens"
                    : hasAdditionalLinks
                      ? "Afficher les liens déjà renseignés"
                      : "Ajouter d’autres liens"}
                </span>
              </button>
              <div id="onboarding-additional-links" hidden={!isAdditionalLinksOpen} className="grid gap-4 md:col-span-2 md:grid-cols-2">
                <label className="text-sm"><FieldLabel showOptional={false}>Facebook</FieldLabel><input type="url" value={facebookUrl} onChange={(event) => setFacebookUrl(event.target.value)} placeholder="https://facebook.com/..." className={inputClass} /></label>
                <label className="text-sm"><FieldLabel showOptional={false}>TikTok</FieldLabel><input type="url" value={tiktokUrl} onChange={(event) => setTiktokUrl(event.target.value)} placeholder="https://tiktok.com/@..." className={inputClass} /></label>
                <label className="text-sm"><FieldLabel showOptional={false}>Tripadvisor</FieldLabel><input type="url" value={tripadvisorUrl} onChange={(event) => setTripadvisorUrl(event.target.value)} placeholder="https://tripadvisor.com/..." className={inputClass} /></label>
              </div>
            </div>
          </div>
        ) : null}

        {activeStep.id === "pin" ? (
          <div className="mt-4 max-w-xl">
            <label className="text-sm">
              <FieldLabel required>Votre code PIN marchand</FieldLabel>
              <input type="text" inputMode="numeric" autoComplete="new-password" pattern="[0-9]{4}" maxLength={4} minLength={4} required value={redemptionPin} onChange={(event) => setRedemptionPin(event.target.value.replace(/\D/g, ""))} className={inputClass} />
              <span className="mt-2 block text-xs leading-5 text-ash">Vous pouvez le personnaliser maintenant ou le modifier plus tard dans Mon compte. Il est prérempli à 0000.</span>
            </label>
          </div>
        ) : null}

        {error ? <div role="alert" aria-live="assertive" className="mt-4 rounded-[8px] border border-coral-alert/30 bg-coral-alert/10 px-4 py-3 text-sm text-coral-alert">{error}</div> : null}

        <div className="mt-6 flex flex-col gap-3 border-t border-fog pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <button type="button" onClick={() => setActiveIndex((current) => Math.max(current - 1, 0))} disabled={activeIndex === 0} className="okado-primary-action px-5 disabled:opacity-40">Retour</button>
          </div>
          {activeIndex < ONBOARDING_STEPS.length - 1 ? (
            <button type="button" onClick={goToNextStep} className="okado-filled-action px-5">Continuer</button>
          ) : (
            <button type="button" onClick={saveOnboarding} disabled={isSaving} className="okado-filled-action px-5 disabled:opacity-60">{isSaving ? "Enregistrement…" : "Terminer la configuration"}</button>
          )}
        </div>
        </section>
        </div>
      </div>
  );
}
