"use client";

import Link from "next/link";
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

  return <SectionCard className="space-y-4" aria-label="Partager la carte de fidélité">
    <div><h2 className="okado-section-title">Partager votre carte de fidélité</h2>
      <p className="mt-2 text-sm text-ash">Ce QR code permet aux clients de s’inscrire. En caisse, chaque client présente ensuite son propre QR code personnel.</p>
      {!active && <p className="mt-2 text-sm text-ash">Activez ce programme pour afficher et partager son lien et son QR code. Un autre programme peut être actif dans ce périmètre : vérifiez son statut avant de le diffuser.</p>}
    </div>
    {active && url && <div className="space-y-3"><label className="block text-sm font-medium">Lien d’inscription
      <input className="mt-2 w-full rounded border border-fog bg-white px-3 py-2 font-normal" value={url} readOnly onFocus={event => event.currentTarget.select()} />
    </label><div className="flex flex-wrap gap-3">
      <button type="button" className="okado-secondary-action px-4 py-2 text-sm" onClick={() => void copy()}>Copier le lien</button>
      <a className="okado-secondary-action px-4 py-2 text-sm" href={url} target="_blank" rel="noreferrer">Aperçu du parcours client</a>
    </div></div>}
    <Link className="okado-primary-action px-4 py-2 text-sm" href="/caisse/fidelite">Ouvrir la caisse fidélité</Link>
    {active && qr && <div className="flex flex-wrap items-center gap-4">
      {/* Data URL is generated locally from the public enrollment link. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt="QR code d’inscription au programme de fidélité" width={150} height={150} />
      <div className="flex flex-wrap gap-3"><a className="okado-secondary-action px-4 py-2 text-sm" href={qr} download="inscription-fidelite.png">Télécharger le QR code</a>
        <button type="button" className="okado-secondary-action px-4 py-2 text-sm" onClick={print}>Imprimer</button></div>
    </div>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </SectionCard>;
}
