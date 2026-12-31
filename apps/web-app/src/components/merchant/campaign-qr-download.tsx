"use client";

import { Download, Loader2 } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { DownloadFeedbackDialog, downloadBlob, fetchDownload, useDownloadTask } from "@/components/merchant/download-feedback";

const previewMessage = "Vous pouvez enregistrer l’image avec un clic droit.";

function useCampaignQr(campaignId: string, admin: boolean, open = true) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageReady, setImageReady] = useState(false);
  const [imageError, setImageError] = useState(false);
  const task = useDownloadTask();
  const endpoint = `/api/${admin ? "admin/" : ""}campaigns/${encodeURIComponent(campaignId)}/qr`;
  const load = () => void task.start(async (signal) => {
    setImageUrl(null);
    setImageReady(false);
    setImageError(false);
    const blob = await fetchDownload(`${endpoint}?inline=1`, signal, "image/svg+xml");
    const nextUrl = URL.createObjectURL(blob);
    if (signal.aborted) { URL.revokeObjectURL(nextUrl); return ""; }
    setImageUrl(nextUrl);
    return previewMessage;
  }, "Préparation de votre QR code…", { fileKind: "qr", operation: "preview" });
  const loadIfNeeded = useEffectEvent(() => {
    if (!imageReady) load();
  });
  useEffect(() => {
    if (open) loadIfNeeded();
  }, [open]);
  useEffect(() => () => { if (imageUrl) URL.revokeObjectURL(imageUrl); }, [imageUrl]);
  const download = () => void task.start(async (signal) => {
    const blob = await fetchDownload(endpoint, signal, "image/svg+xml");
    downloadBlob(blob, `${encodeURIComponent(campaignId)}-qr.svg`);
    return "Le QR code a été transmis au navigateur. Retrouvez-le dans vos téléchargements.";
  }, "Préparation du téléchargement du QR code…", { fileKind: "qr", operation: "download" });
  return { imageUrl, imageReady, imageError, setImageReady, setImageError, task, load, download };
}

function CampaignQrImageAndDownload({ qr, secondary = false }: { qr: ReturnType<typeof useCampaignQr>; secondary?: boolean }) {
  const { imageUrl, imageReady, imageError, setImageReady, setImageError, task, load, download } = qr;
  return <>
    {imageUrl ? <div className="mt-4 flex justify-center rounded-xl border border-border bg-white p-3">
      {/* A real SVG image preserves scanning and right-click saving. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl} alt="QR code de diffusion du jeu" width={208} height={208} className="h-auto max-h-[30dvh] max-w-full object-contain" onLoad={() => setImageReady(true)} onError={() => { setImageError(true); setImageReady(false); }} />
    </div> : null}
    {imageError ? <p role="alert" className="mt-3 text-sm text-red-700">L’image du QR code ne peut pas être affichée.</p> : null}
    {imageError ? <button type="button" className="okado-secondary-action mt-3 w-full px-4" onClick={load}>Recharger le QR code</button> : null}
    {imageUrl ? <button type="button" disabled={!imageReady || task.state?.status === "loading"} className={`${secondary ? "okado-secondary-action" : "okado-filled-action"} mt-4 w-full gap-2 px-4 disabled:opacity-50`} onClick={download}><Download className="h-4 w-4" aria-hidden="true" />Télécharger le QR code</button> : null}
  </>;
}

/** Embedded read-only QR: no second modal, same renderer/download as the QR menu. */
export function CampaignQrPanel({ campaignId, admin = false }: { campaignId: string; admin?: boolean }) {
  const qr = useCampaignQr(campaignId, admin);
  return <>
    <CampaignQrImageAndDownload qr={qr} secondary />
    {qr.task.state ? <p role={qr.task.state.status === "error" ? "alert" : "status"}
      className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-ash">
      {qr.task.state.status === "loading" ? <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : null}
      {qr.task.state.message}
    </p> : null}
    {qr.task.state?.status === "error" ? <button type="button" className="okado-secondary-action mt-3 w-full px-4"
      onClick={qr.imageReady ? qr.download : qr.load}>Réessayer</button> : null}
  </>;
}

export function CampaignQrDownloadDialog({ campaignId, isActive, admin = false, open = true, onClose }: {
  campaignId: string; isActive?: boolean; admin?: boolean; open?: boolean; onClose: () => void;
}) {
  const qr = useCampaignQr(campaignId, admin, open);
  const state = qr.task.state ?? (qr.imageReady ? { status: "success" as const, message: previewMessage } : null);
  return <DownloadFeedbackDialog compact state={open ? state : null} title="QR code de diffusion" onClose={() => { qr.task.close(); onClose(); }} onRetry={qr.imageReady ? qr.download : qr.load}>
    {isActive === false ? <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Brouillon : ne diffusez ce QR code qu’après la publication du jeu.</p> : null}
    <CampaignQrImageAndDownload qr={qr} />
  </DownloadFeedbackDialog>;
}

export function CampaignQrDownload({ campaignId, isActive, admin, className = "okado-secondary-action gap-2 px-4 text-sm", label = "Télécharger le QR code" }: {
  campaignId: string; isActive?: boolean; admin?: boolean; className?: string; label?: string;
}) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={className} onClick={() => setOpen(true)}><Download className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{label}</span></button>
    {open ? <CampaignQrDownloadDialog campaignId={campaignId} isActive={isActive} admin={admin} onClose={() => setOpen(false)} /> : null}
  </>;
}
