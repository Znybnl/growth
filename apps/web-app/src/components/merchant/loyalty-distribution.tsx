"use client";

import { ArrowRight, Copy, Download, Info, Printer } from "lucide-react";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { SectionCard } from "@/components/ui/workspace";

/** The scope comes from the authenticated merchant context, never a request parameter. */
export function LoyaltyDistribution({ scopeId, active }: { scopeId: string; active: boolean }) {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!active) return;
    const address = new URL(`/fidelite/${encodeURIComponent(scopeId)}`, window.location.origin).toString();
    let cancelled = false;
    void QRCode.toDataURL(address, { width: 640, margin: 4, errorCorrectionLevel: "M" })
      .then(value => { if (!cancelled) { setUrl(address); setQr(value); } })
      .catch(() => { if (!cancelled) { setUrl(address); setMessage("Le QR code est indisponible. Vous pouvez partager le lien."); } });
    return () => { cancelled = true; };
  }, [scopeId, active]);

  async function copy() {
    try { await navigator.clipboard.writeText(url); setMessage("Lien copié."); }
    catch { setMessage("Copie impossible : sélectionnez et copiez le lien ci-dessous."); }
  }

  function print() {
    const page = window.open("", "_blank");
    if (!page) { setMessage("Impression indisponible : téléchargez le QR code pour l’imprimer."); return; }
    page.opener = null;
    const title = page.document.createElement("h1");
    title.textContent = "Rejoignez notre programme de fidélité";
    const image = page.document.createElement("img");
    image.src = qr;
    image.alt = "QR code d’inscription au programme de fidélité";
    image.style.width = "320px";
    const address = page.document.createElement("p");
    address.textContent = url;
    page.document.body.append(title, image, address);
    image.onload = () => { page.focus(); page.print(); };
  }

  return <SectionCard className="min-w-0 space-y-4" aria-label="Partager la carte de fidélité">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h2 className="okado-section-title">Inscription des clients</h2>
      {active && url && <a className="inline-flex items-center gap-2 text-sm font-semibold text-aubergine" href={url} target="_blank" rel="noreferrer">Aperçu du parcours client <ArrowRight size={16} aria-hidden="true" /></a>}
    </div>
    {active ? <p className="text-sm text-ash">Affichez ce QR code en boutique ou envoyez le lien à vos clients.</p>
      : <p className="text-sm text-ash">Activez ce programme pour afficher et partager son lien et son QR code. Un autre programme peut être actif dans ce périmètre : vérifiez son statut avant de le diffuser.</p>}
    {active && qr && <div className="flex flex-wrap items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="rounded-xl border border-fog" src={qr} alt="QR code d’inscription au programme de fidélité" width={136} height={136} />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">QR code d’inscription</p>
        <a className="okado-secondary-action inline-flex items-center gap-2 px-4 py-2 text-sm" href={qr} download="inscription-fidelite.png"><Download size={16} aria-hidden="true" />Télécharger le QR code</a>
        <button type="button" className="okado-secondary-action inline-flex items-center gap-2 px-4 py-2 text-sm" onClick={print}><Printer size={16} aria-hidden="true" />Imprimer</button>
      </div>
    </div>}
    {active && url && <div className="space-y-2">
      <div className="flex items-center gap-2">
        <label htmlFor="loyalty-registration-link" className="text-sm font-medium">Lien d’inscription</label>
        <details className="relative">
          <summary className="flex size-7 cursor-pointer list-none items-center justify-center rounded text-aubergine marker:content-none focus-visible:outline-2 focus-visible:outline-aubergine">
            <Info size={16} aria-hidden="true" />
            <span className="sr-only">À propos du lien d’inscription</span>
          </summary>
          <p className="absolute left-1/2 top-full z-10 mt-1 w-48 -translate-x-1/2 rounded-xl border border-fog bg-white p-3 text-xs leading-5 text-carbon shadow-sm">
            Le lien est commun aux établissements participants. Cochez uniquement ceux qui partagent le programme. Cocher un établissement ne l’active pas.
          </p>
        </details>
      </div>
      <div className="flex flex-wrap gap-2">
        <input id="loyalty-registration-link" className="min-w-0 flex-1 rounded-xl border border-fog bg-[#f3f1f4]! px-3 py-2 text-sm text-ash" value={url} readOnly onFocus={event => event.currentTarget.select()} />
        <button type="button" className="okado-secondary-action inline-flex items-center gap-2 px-4 py-2 text-sm" onClick={() => void copy()}><Copy size={16} aria-hidden="true" />Copier le lien</button>
      </div>
    </div>}
    <p className="text-xs text-ash">En caisse, chaque client présente ensuite son propre QR code personnel.</p>
    {message && <p role="status" className="text-sm">{message}</p>}
  </SectionCard>;
}
