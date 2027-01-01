"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export function AccountEstablishmentLogo({ locationId, logoUrl }: { locationId: string; logoUrl?: string }) {
  const router = useRouter();
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const displayedUrl = savedUrl ?? logoUrl;

  useEffect(() => {
    if (!confirmed) return;
    const timeout = window.setTimeout(() => setConfirmed(false), 3000);
    return () => window.clearTimeout(timeout);
  }, [confirmed]);

  async function save(file: File) {
    if (busy) return;
    setBusy(true);
    setConfirmed(false);
    setError("");
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("kind", "logo");
      body.set("purpose", "establishment-logo");
      body.set("locationId", locationId);
      const response = await fetch("/api/merchant/images", { method: "POST", body });
      const result = await response.json() as { image?: { url?: string }; error?: string };
      if (!response.ok || !result.image?.url) throw new Error(result.error || "Impossible d’enregistrer le logo. Réessayez.");
      setSavedUrl(result.image.url);
      setConfirmed(true);
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Impossible d’enregistrer le logo. Réessayez.");
    } finally { setBusy(false); }
  }

  return <section id="account-logo" aria-labelledby="account-logo-heading" className="mb-6 scroll-mt-24 border-b border-fog pb-5">
    <h3 id="account-logo-heading" className="text-base font-semibold text-graphite">Logo de l’établissement</h3>
    <p className="mt-1 text-sm text-ash">Personnalisez votre établissement avec votre logo.</p>
    <div className="mt-3 flex flex-wrap items-start gap-3">
      {displayedUrl && <Image src={displayedUrl} alt="Logo de l’établissement enregistré" unoptimized width={64} height={64}
        className="size-16 rounded-xl border border-fog object-contain" />}
      <div className="min-w-0 max-w-full">
        <label className="okado-secondary-action relative inline-flex min-h-11 cursor-pointer px-3 text-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-aubergine has-disabled:pointer-events-none has-disabled:opacity-60">
          <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy}
            aria-describedby="account-logo-save account-logo-formats" className="sr-only"
            onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void save(file);
            }} />
          {displayedUrl ? "Remplacer le logo" : "Choisir un fichier"}
        </label>
        <p id="account-logo-save" className="mt-1.5 text-xs text-ash">Le logo est enregistré dès la sélection du fichier.</p>
        <p id="account-logo-formats" className="mt-1 text-xs text-ash">PNG, JPEG ou WebP, 4 Mo maximum. Pour Google Wallet, prévoyez un format carré d’au moins 660 px.</p>
      </div>
    </div>
    <p className={busy || confirmed ? "mt-2 text-sm text-ash" : "sr-only"} role="status">{busy ? "Enregistrement du logo…" : confirmed ? "Logo enregistré." : ""}</p>
    {error && <p className="mt-2 text-sm text-coral-alert" role="alert">{error}</p>}
  </section>;
}
