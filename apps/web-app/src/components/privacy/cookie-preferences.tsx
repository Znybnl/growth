"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { ANALYTICS_CONSENT_EVENT, readAnalyticsConsent } from "@/lib/analytics-consent";
import { isAnalyticsConfigured, setAnalyticsChoice, syncAnalyticsConsent } from "@/lib/consent-managed-analytics";
import { isPublicGamePage } from "@/lib/cookie-preferences-visibility";
import { OPEN_COOKIE_PREFERENCES } from "@/lib/cookie-preferences-control";
import type { AnalyticsChoice } from "@/lib/analytics-consent";

// The analytics component is only downloaded when the accepted branch renders.
const Analytics = dynamic(() => import("@vercel/analytics/next").then(module => module.Analytics), { ssr: false });

export function CookiePreferences({ alignment = "left" }: { alignment?: "left" | "right" }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [currentChoice, setCurrentChoice] = useState<AnalyticsChoice | null>(null);
  const [error, setError] = useState(false);
  const launcherRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function refresh() {
      const consent = readAnalyticsConsent();
      setCurrentChoice(consent?.choice ?? null);
      setVisible(!consent);
    }
    refresh();
    const open = (event: Event) => {
      launcherRef.current = (event as CustomEvent<{ trigger: HTMLElement | null }>).detail?.trigger ?? null;
      setVisible(true);
    };
    window.addEventListener(OPEN_COOKIE_PREFERENCES, open);
    window.addEventListener(ANALYTICS_CONSENT_EVENT, refresh);
    return () => {
      window.removeEventListener(OPEN_COOKIE_PREFERENCES, open);
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, refresh);
    };
  }, []);

  useEffect(() => {
    if (visible && launcherRef.current) document.getElementById("okado-cookie-title")?.focus();
  }, [visible]);

  useEffect(() => { syncAnalyticsConsent(); }, [pathname]);

  if (!isAnalyticsConfigured) return null;

  const isGamePage = isPublicGamePage(pathname);

  function closePreferences() {
    setVisible(false);
    launcherRef.current?.focus();
    launcherRef.current = null;
  }

  function choose(choice: AnalyticsChoice) {
    if (!setAnalyticsChoice(choice)) {
      setError(true);
      return;
    }
    setError(false);
    closePreferences();
  }

  const choiceButtonStyle = "flex min-h-12 flex-1 items-center justify-center rounded-[9px] border border-[#611f69] px-3 py-2 text-center text-[13px] font-semibold leading-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bd8cc4] max-md:min-h-11";
  return (
    <>
      {!isGamePage && currentChoice === "accepted" && <Analytics beforeSend={(event) => {
        if (readAnalyticsConsent()?.choice !== "accepted") return null;
        const url = new URL(event.url);
        if (isPublicGamePage(url.pathname)) return null;
        // No query, fragment or dynamic game/redemption identifier in metrics.
        const section = url.pathname.split("/")[1];
        const path = ["campaign", "redeem", "api", "auth"].includes(section) ? "/" + section : url.pathname;
        return { ...event, url: url.origin + path };
      }} />}
      {!isGamePage && (
        <button type="button" onClick={(event) => {
          launcherRef.current = event.currentTarget;
          setVisible(true);
        }}
          className={`okado-cookie-floating-trigger fixed rounded-lg border border-[#dbe3ef] bg-white px-3 py-2 text-xs text-[#0f172b] shadow-sm focus-visible:outline-2 focus-visible:outline-[#6c00f6] ${alignment === "right" ? "right-[calc(0.5rem+env(safe-area-inset-right))] bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-20" : "bottom-2 left-2 z-[90]"}`}
          aria-expanded={visible} aria-controls="okado-cookie-preferences">
          Gérer les cookies
        </button>
      )}
      {!isGamePage && visible && (
        <section id="okado-cookie-preferences" aria-labelledby="okado-cookie-title"
          className="fixed inset-x-2.5 bottom-[calc(3.625rem+env(safe-area-inset-bottom))] z-[100] mx-auto grid max-h-[72dvh] w-auto grid-cols-1 gap-3 overflow-y-auto rounded-2xl border border-[#e8e1e9] border-t-4 border-t-[#611f69] bg-white p-4 text-[#241d29] shadow-[0_18px_56px_rgba(34,20,38,0.2)] md:inset-x-6 md:bottom-[calc(4.125rem+env(safe-area-inset-bottom))] md:max-h-[75dvh] md:w-[calc(100%-3rem)] md:max-w-[1120px] md:grid-cols-[minmax(0,1fr)_430px] md:items-center md:gap-6 md:p-[22px]">
          <div>
            <h2 id="okado-cookie-title" tabIndex={-1} className="text-lg font-bold leading-tight tracking-tight">Votre choix de mesure d’audience</h2>
            <p className="mt-2 text-[13px] leading-5 text-[#4e4651]">
              Avec votre accord, PostHog utilise des cookies de mesure et Vercel Analytics mesure la fréquentation. Vous pouvez refuser et continuer à utiliser Okado.
            </p>
            <details className="mt-2 text-xs leading-[1.45] text-[#625a66]">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold text-[#611f69] underline underline-offset-2">Détails sur la mesure et votre choix</summary>
              <p className="mt-1">
                Indépendamment de ce choix, un flux PostHog limité mesure les pages autorisées, certaines actions et les jalons de début et de fin d’inscription. Il n’utilise ni cookie ni stockage local/de session et ne crée pas de profil marchand. PostHog reçoit l’adresse IP et l’agent utilisateur de la requête pour calculer côté serveur un identifiant temporaire qui change chaque jour. Avec votre accord, le flux PostHog avec cookies peut relier les parcours autorisés à votre compte marchand ; seul l’e-mail de connexion peut figurer dans ce profil. Vercel Analytics démarre aussi après accord. Les flux PostHog côté navigateur et Vercel Analytics sont désactivés sur les pages publiques de jeu et leurs aperçus.
              </p>
              <p className="mt-2">Votre choix porte sur ces mesures avec cookies, s’applique au site Okado et à son application (okado.app, www.okado.app et app.okado.app), et est mémorisé pendant 180 jours. Vous pouvez le modifier ici à tout moment.</p>
            </details>
            <a href="https://www.okado.app/confidentialite" className="mt-2 inline-block text-xs font-semibold text-[#611f69] underline underline-offset-2">Confidentialité</a>
          </div>
          <div className="flex flex-col gap-2">
            {currentChoice && <p className="text-sm">Choix actuel : {currentChoice === "accepted" ? "accepté" : "refusé"}.</p>}
            {error && <p role="alert" className="text-sm">Votre navigateur ne permet pas d’enregistrer ce choix. Les mesures complémentaires restent désactivées sans accord enregistré.</p>}
            <div className="okado-cookie-actions flex flex-col gap-2.5 md:flex-row" aria-label="Choix de consentement">
              <button type="button" className={`${choiceButtonStyle} bg-white text-[#611f69] hover:bg-[#faf8fb]`} onClick={() => choose("rejected")}>Continuer sans accepter</button>
              <button type="button" className={`${choiceButtonStyle} bg-[#611f69] text-white hover:bg-[#481a54]`} onClick={() => choose("accepted")}>Accepter les cookies</button>
            </div>
            {currentChoice && <button type="button" onClick={closePreferences} className="min-h-10 text-sm underline">
              Continuer sans modifier mon choix
            </button>}
          </div>
        </section>
      )}
    </>
  );
}
