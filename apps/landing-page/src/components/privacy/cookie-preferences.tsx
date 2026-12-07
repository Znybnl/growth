"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { ANALYTICS_CONSENT_EVENT, readAnalyticsConsent } from "@/lib/analytics-consent";
import { isAnalyticsConfigured, setAnalyticsChoice } from "@/lib/consent-managed-analytics";
import { isPublicGamePage } from "@/lib/cookie-preferences-visibility";
import type { AnalyticsChoice } from "@/lib/analytics-consent";

// The analytics component is only downloaded when the accepted branch renders.
const Analytics = dynamic(() => import("@vercel/analytics/next").then(module => module.Analytics), { ssr: false });

export function CookiePreferences({ alignment = "right" }: { alignment?: "left" | "right" }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [currentChoice, setCurrentChoice] = useState<AnalyticsChoice | null>(null);
  const [error, setError] = useState(false);
  const launcherRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    function refresh() {
      const consent = readAnalyticsConsent();
      setCurrentChoice(consent?.choice ?? null);
      setVisible(!consent);
    }
    refresh();
    window.addEventListener(ANALYTICS_CONSENT_EVENT, refresh);
    return () => window.removeEventListener(ANALYTICS_CONSENT_EVENT, refresh);
  }, []);

  useEffect(() => {
    if (visible && launcherRef.current) document.getElementById("okado-cookie-title")?.focus();
  }, [visible]);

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

  const buttonStyle = "min-h-11 flex-1 rounded-lg border border-[#6c00f6] bg-white px-4 py-2 text-sm font-semibold text-[#6c00f6] hover:bg-[#f5f0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6c00f6]";
  return (
    <>
      {currentChoice === "accepted" && <Analytics beforeSend={(event) => {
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
          className={`okado-cookie-trigger relative mb-3 block min-h-11 rounded-lg border border-[#dbe3ef] bg-white px-3 py-2 text-xs text-[#0f172b] shadow-sm focus-visible:outline-2 focus-visible:outline-[#6c00f6] xl:fixed xl:m-0 ${alignment === "right" ? "ml-auto mr-3 xl:right-[calc(0.5rem+env(safe-area-inset-right))] xl:bottom-[calc(0.5rem+env(safe-area-inset-bottom))] xl:z-20" : "ml-3 mr-auto xl:bottom-2 xl:left-2 xl:z-[90]"}`}
          aria-expanded={visible} aria-controls="okado-cookie-preferences">
          Gérer les cookies
        </button>
      )}
      {visible && (
        <section id="okado-cookie-preferences" aria-labelledby="okado-cookie-title"
          className={`fixed inset-x-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-[100] mx-auto max-h-[75dvh] max-w-md overflow-y-auto rounded-2xl border border-[#dbe3ef] bg-white p-4 text-[#0f172b] shadow-xl sm:inset-x-auto sm:left-4 sm:right-4 ${alignment === "right" ? "sm:ml-auto sm:mr-0" : "sm:mx-0"}`}>
          <h2 id="okado-cookie-title" tabIndex={-1} className="text-lg font-bold">Votre choix de mesure d’audience</h2>
          <p className="mt-2 text-sm leading-6">PostHog mesure une sélection de pages et d’actions en mode cookieless, sans cookie ni stockage local ou de session, quel que soit ce choix. Accepter active aussi la mesure avec cookies et profil marchand, ainsi que Vercel Analytics. Refuser laisse la mesure cookieless seule ; le service reste accessible. Votre choix est mémorisé pendant 6 mois et modifiable ici à tout moment.</p>
          <details className="mt-2 text-sm leading-6">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold underline underline-offset-4">Détails de la mesure et confidentialité</summary>
          <p className="mt-3 text-sm leading-6">
            La mesure cookieless couvre les pages autorisées, les clics et démos de la vitrine et les étapes de début et de fin d’inscription. Elle n’utilise pas de cookie et ne crée pas de profil marchand. PostHog reçoit l’adresse IP et l’agent utilisateur de la requête pour calculer côté serveur un identifiant temporaire qui change chaque jour ; il ne relie pas les visites entre jours ou domaines. Avec votre accord, PostHog peut en plus relier les parcours autorisés à votre compte marchand ; seul l’e-mail de connexion du compte peut figurer dans ce profil. Vercel Analytics ne démarre qu’après accord.
            Votre choix s’applique au site Okado et à son application (okado.app, www.okado.app et app.okado.app).
          </p>
          <p className="mt-2 text-sm leading-6">
            Vous pouvez refuser et continuer à utiliser le service, puis changer d’avis ici à tout moment.
            Votre choix est mémorisé pendant 6 mois.
            {" "}<a href="https://www.okado.app/confidentialite" className="underline">Confidentialité</a>
          </p>
          </details>
          {currentChoice && <p className="mt-2 text-sm">Choix actuel : {currentChoice === "accepted" ? "accepté" : "refusé"}.</p>}
          {error && <p role="alert" className="mt-2 text-sm">Votre navigateur ne permet pas d’enregistrer ce choix. Les mesures complémentaires restent désactivées sans accord enregistré.</p>}
          <div className="mt-4 flex gap-3">
            <button type="button" className={buttonStyle} onClick={() => choose("rejected")}>Refuser</button>
            <button type="button" className={buttonStyle} onClick={() => choose("accepted")}>Accepter</button>
          </div>
          <button type="button" onClick={closePreferences} className="mt-3 min-h-10 text-sm underline">
            Continuer sans modifier mon choix
          </button>
        </section>
      )}
    </>
  );
}
