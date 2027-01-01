"use client";

import { useState } from "react";

type Preference = "subscribed" | "not_subscribed" | "opposed" | "unavailable";

export function LoyaltyMarketingPreferences({ scope, privacyUrl }: { scope: string; privacyUrl: string }) {
  const [open, setOpen] = useState(false);
  const [preference, setPreference] = useState<Preference | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function load(withdraw = false) {
    if (pending) return;
    setOpen(true);
    setPending(true);
    setMessage("");
    try {
      const result = await (withdraw
        ? fetch("/api/loyalty/identity", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "withdraw-marketing", scope }),
          })
        : fetch("/api/loyalty/identity?" + new URLSearchParams({ scope, view: "marketing" }), { cache: "no-store" }));
      const data = await result.json() as { preference?: Preference };
      if (!result.ok || !data.preference || data.preference === "unavailable") throw new Error();
      setPreference(data.preference);
      if (withdraw) setMessage("Vous êtes désinscrit des e-mails commerciaux de ce commerce.");
    } catch {
      setPreference(null);
      setMessage("Préférences indisponibles. Réessayez.");
    } finally { setPending(false); }
  }

  return <section className="mt-5 border-t border-fog pt-2 text-sm">
    <button type="button" className="flex min-h-11 items-center gap-2 rounded-sm font-semibold text-aubergine hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine"
      aria-expanded={open} aria-controls="loyalty-email-preferences" onClick={() => open ? setOpen(false) : void load()}>
      <span aria-hidden="true" className={`size-2 border-b border-r border-current ${open ? "rotate-45" : "-rotate-45"}`} />
      Mes préférences e-mail
    </button>
    <div id="loyalty-email-preferences" hidden={!open} className="mt-1 space-y-3">
      <div role="status" aria-live="polite">
        {pending ? "Mise à jour des préférences…" : message ||
          (preference === "subscribed" ? "Vous avez accepté les e-mails commerciaux de ce commerce." :
            preference === "opposed" ? "Votre opposition aux e-mails commerciaux est enregistrée." :
              preference === "not_subscribed" ? "Vous ne recevez pas d’e-mails commerciaux de ce commerce." : "")}
      </div>
      {preference === "subscribed" && <button type="button" disabled={pending}
        className="okado-secondary-action px-3 py-2" onClick={() => void load(true)}>Me désinscrire des e-mails commerciaux</button>}
      {!preference && message && <button type="button" disabled={pending}
        className="okado-secondary-action px-3 py-2" onClick={() => void load()}>Réessayer</button>}
      <a href={privacyUrl} target="_blank" rel="noreferrer" className="block text-aubergine underline underline-offset-2">
        Informations de confidentialité
      </a>
    </div>
  </section>;
}
