"use client";

import { ArrowRight, Check, Copy, Download, Printer } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { SectionCard } from "@/components/ui/workspace";

/** The scope comes from the authenticated merchant context, never a request parameter. */
export function LoyaltyDistribution({ scopeId, active }: { scopeId: string; active: boolean }) {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [copying, setCopying] = useState(false);
  const copyInFlight = useRef(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyAttempt = useRef(0);

  useEffect(() => () => {
    copyAttempt.current++;
    if (copyTimer.current !== null) clearTimeout(copyTimer.current);
  }, []);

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
    if (copyInFlight.current) return;
    copyInFlight.current = true;
    setCopying(true);
    const attempt = ++copyAttempt.current;
    try {
      await navigator.clipboard.writeText(url);
      if (attempt !== copyAttempt.current) return;
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
      setMessage(current => current.startsWith("Copie impossible") ? "" : current);
      setCopied(true);
      copyTimer.current = setTimeout(() => { setCopied(false); copyTimer.current = null; }, 3000);
    } catch {
      if (attempt !== copyAttempt.current) return;
      if (copyTimer.current !== null) clearTimeout(copyTimer.current);
      setCopied(false);
      setMessage("Copie impossible : sélectionnez et copiez le lien ci-dessous.");
    } finally {
      if (attempt === copyAttempt.current) {
        copyInFlight.current = false;
        setCopying(false);
      }
    }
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
      <label htmlFor="loyalty-registration-link" className="block text-sm font-medium">Lien d’inscription</label>
      <div className="flex flex-wrap gap-2">
        <input id="loyalty-registration-link" className="min-w-0 flex-1 rounded-xl border border-fog bg-[#f3f1f4]! px-3 py-2 text-sm text-ash" value={url} readOnly onFocus={event => event.currentTarget.select()} />
        <button type="button" className="okado-secondary-action inline-flex items-center gap-2 px-4 py-2 text-sm" disabled={copying} aria-busy={copying} onClick={() => void copy()}><Copy size={16} aria-hidden="true" />Copier le lien</button>
      </div>
      <p role="status" aria-atomic="true" className={`flex min-h-5 items-center gap-1.5 text-xs font-medium ${copying ? "text-ash" : "text-emerald-800"}`}>{copying ? "Copie en cours…" : copied && <><Check size={14} aria-hidden="true" />Lien copié.</>}</p>
    </div>}
    <p className="text-xs text-ash">En caisse, chaque client présente ensuite son propre QR code personnel.</p>
    {message && <p role="alert" className="text-sm">{message}</p>}
  </SectionCard>;
}
