"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

export function AccountEstablishmentLogo({ locationId, logoUrl }: { locationId: string; logoUrl?: string }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const displayedUrl = savedUrl ?? logoUrl;

  async function save() {
    if (!file || busy) return;
    setBusy(true);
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
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      router.refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Impossible d’enregistrer le logo. Réessayez.");
    } finally { setBusy(false); }
  }

  return <section id="account-logo" aria-labelledby="account-logo-heading" className="mb-6 scroll-mt-24 border-b border-fog pb-5">
    <h3 id="account-logo-heading" className="text-base font-semibold text-graphite">Logo de l’établissement</h3>
    <p className="mt-1 text-sm text-ash">Ajoutez le logo utilisé pour identifier votre établissement dans Google Wallet.</p>
    <div className="mt-3 flex flex-wrap items-end gap-3">
      {displayedUrl && <Image src={displayedUrl} alt="Logo de l’établissement enregistré" unoptimized width={64} height={64}
        className="size-16 rounded-xl border border-fog object-contain" />}
      <div className="min-w-0 max-w-full">
        <label className="okado-secondary-action relative inline-flex min-h-11 cursor-pointer px-3 text-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-aubergine">
          <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy}
            aria-describedby="account-logo-formats" className="sr-only"
            onChange={event => { setFile(event.target.files?.[0] ?? null); setError(""); }} />
          {displayedUrl ? "Remplacer le logo" : "Choisir un fichier"}
        </label>
        <p id="account-logo-formats" className="mt-1.5 text-xs text-ash">PNG, JPEG ou WebP, 4 Mo maximum. Pour Wallet, prévoyez un format carré d’au moins 660 px.</p>
        {file && <p className="mt-1 max-w-56 truncate text-sm text-carbon" title={file.name}>{file.name}</p>}
      </div>
      <Button type="button" disabled={!file || busy} aria-busy={busy} onClick={() => void save()}>{busy ? "Enregistrement…" : "Enregistrer le logo"}</Button>
    </div>
    {error ? <p className="mt-2 text-sm text-coral-alert" role="alert">{error}</p> :
      <p className="mt-2 text-sm text-ash" role="status">{savedUrl && !file ? "Logo enregistré." : ""}</p>}
  </section>;
}
