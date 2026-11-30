"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { Cookie } from "lucide-react";
import { ANALYTICS_CONSENT_EVENT, readAnalyticsConsent } from "@/lib/analytics-consent";
import { isAnalyticsConfigured, setAnalyticsChoice, syncAnalyticsConsent } from "@/lib/consent-managed-analytics";
import { isPublicGamePage } from "@/lib/cookie-preferences-visibility";
import { OPEN_COOKIE_PREFERENCES } from "@/lib/cookie-preferences-control";
import type { AnalyticsChoice } from "@/lib/analytics-consent";

// The analytics component is only downloaded when the accepted branch renders.
const Analytics = dynamic(() => import("@vercel/analytics/next").then(module => module.Analytics), { ssr: false });

const rejectButtonStyle = "flex h-11 min-h-11 min-w-0 w-full items-center justify-center rounded border border-[#611F69] bg-white px-1 py-1 text-center text-sm font-semibold leading-4 text-[#611F69] hover:bg-[#f9f0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#611F69]";
const acceptButtonStyle = "flex h-11 min-h-11 min-w-0 w-full items-center justify-center rounded border border-[#611F69] bg-[#611F69] px-1 py-1 text-center text-sm font-semibold leading-4 text-white hover:bg-[#481A54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#611F69]";

export function CookiePreferences({ alignment = "right" }: { alignment?: "left" | "right" }) {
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

  return (
    <>
      {!isGamePage && currentChoice === "accepted" && <Analytics beforeSend={(event) => {
        if (readAnalyticsConsent()?.choice !== "accepted") return null;
        const url = new URL(event.url);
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
          className={`okado-cookie-floating-trigger relative mb-3 ml-auto mr-3 block min-h-11 rounded-lg border border-[#dbe3ef] bg-white px-3 py-2 text-xs text-[#0f172b] shadow-sm focus-visible:outline-2 focus-visible:outline-[#6c00f6] sm:fixed sm:m-0 ${alignment === "right" ? "sm:right-[calc(0.5rem+env(safe-area-inset-right))] sm:bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-20" : "sm:bottom-2 sm:left-2 z-[90]"}`}
          aria-expanded={visible} aria-controls="okado-cookie-preferences">
          Gérer les cookies
        </button>
      )}
      {!isGamePage && visible && (
        <section id="okado-cookie-preferences" aria-labelledby="okado-cookie-title"
          className={`fixed inset-x-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-[100] mx-auto max-h-[75dvh] max-w-md overflow-y-auto rounded-2xl border border-[#e6d7e8] bg-white p-2 text-[#1d1c1d] shadow-md sm:inset-x-auto sm:left-4 sm:right-4 ${alignment === "right" ? "sm:ml-auto sm:mr-0" : "sm:mx-0"}`}>
          <div className="flex items-center gap-2">
            <Cookie aria-hidden="true" className="h-5 w-5 shrink-0 text-[#611F69]" />
            <h2 id="okado-cookie-title" tabIndex={-1} className="text-lg font-bold leading-6">Des cookies pour améliorer Okado</h2>
          </div>
          <p className="mt-2 text-[13px] leading-[17px]">
            Votre accès reste inchangé. Avec votre accord, les cookies de mesure nous aident à améliorer Okado et peuvent être associés à votre compte marchand. Vous pouvez changer d’avis à tout moment.
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3">
            <a href="https://www.okado.app/confidentialite" className="inline-flex min-h-8 items-center text-sm font-semibold text-[#611F69] underline underline-offset-2">
              Politique de confidentialité
            </a>
            <details className="text-sm leading-5">
              <summary className="min-h-8 cursor-pointer py-1 font-semibold underline underline-offset-4">Comment fonctionne la mesure</summary>
              <div className="space-y-2 pt-1">
                <p>Okado est responsable de cette mesure. PostHog fournit la mesure d’audience ; Vercel Analytics intervient uniquement après votre accord.</p>
                <p>Certaines pages, démonstrations et étapes d’inscription peuvent contribuer à mesurer l’audience sans cookie ni profil marchand. Des informations techniques de connexion et de navigateur servent à produire un identifiant temporaire renouvelé chaque jour ; les visites ne sont pas rapprochées entre les jours ou domaines. Les pages de jeu et leurs aperçus sont exclues de cette mesure.</p>
                <p>Avec votre accord, la mesure complémentaire PostHog utilise des cookies et peut relier les parcours autorisés à votre compte marchand ; seul l’e-mail de connexion peut figurer dans ce profil. Vercel Analytics démarre également après accord. Le refus ou le retrait arrête ces mesures complémentaires. Les événements déjà transmis ne sont pas effacés.</p>
                <p>Le choix s’applique à okado.app, www.okado.app et app.okado.app. Il est conservé pendant 180 jours sans prolongation à chaque visite et peut être modifié ou retiré à tout moment avec « Gérer les cookies ».</p>
                <p>Une mesure sans cookie peut également nécessiter votre consentement selon son fonctionnement.</p>
              </div>
            </details>
          </div>
          {currentChoice && <p className="mt-1 text-sm">Choix actuel : {currentChoice === "accepted" ? "accepté" : "refusé"}.</p>}
          {error && <p role="alert" className="mt-1 text-sm">Votre navigateur ne permet pas d’enregistrer ce choix. Les mesures complémentaires restent désactivées sans accord enregistré.</p>}
          <div className="mt-2 grid grid-cols-1 gap-2 min-[414px]:grid-cols-2">
            <button type="button" className={rejectButtonStyle} style={{ fontWeight: 600 }} onClick={() => choose("rejected")}>Continuer sans accepter</button>
            <button type="button" className={acceptButtonStyle} style={{ fontWeight: 600 }} onClick={() => choose("accepted")}>Accepter les cookies</button>
          </div>
          <button type="button" onClick={closePreferences} className="mt-1 min-h-8 py-1 text-sm underline underline-offset-2">
            Fermer sans enregistrer mon choix
          </button>
        </section>
      )}
    </>
  );
}
