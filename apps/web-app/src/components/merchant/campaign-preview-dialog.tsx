"use client";

import { Download, LoaderCircle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { DialogShell } from "@/components/ui/dialog";
import styles from "./campaign-preview-dialog.module.css";
import { GAME_PREVIEW_VIEWPORT } from "@/lib/game-preview-viewport";
import { downloadGamePreviewImage } from "@/lib/game-preview-image";

const PREVIEW_PATH = (campaignId: string) => `/campaign/${campaignId}/preview-embed?preview=1`;

export { openCampaignPreview } from "@/lib/game-preview-viewport";

export function CampaignPreviewDialog(props: {
  open: boolean;
  campaignId: string;
  onClose: () => void;
  previewPath?: string;
}) {
  return props.open ? <PreviewSession key={props.campaignId} {...props} /> : null;
}

function PreviewSession({
  open,
  campaignId,
  onClose,
  previewPath,
}: {
  open: boolean;
  campaignId: string;
  onClose: () => void;
  previewPath?: string;
}) {
  const [loadedFrameKey, setLoadedFrameKey] = useState<string | null>(null);
  const [errorFrameKey, setErrorFrameKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [scale, setScale] = useState(0.5);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const frameKey = `${campaignId}:${attempt}`;
  const isLoaded = loadedFrameKey === frameKey;
  const hasError = errorFrameKey === frameKey;

  async function downloadPreviewImage() {
    const target = frameRef.current?.contentDocument?.querySelector<HTMLElement>(".okado-public-experience");
    if (downloading) return;
    if (!target) {
      setDownloadError("Prévisualisation indisponible pour le téléchargement. Fermez puis rouvrez l’aperçu.");
      return;
    }
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadGamePreviewImage(target, document);
    } catch {
      setDownloadError("Impossible de préparer le PNG. Vérifiez le chargement du jeu puis réessayez.");
    } finally {
      setDownloading(false);
    }
  }

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.max(0.1, Math.min(1, entry.contentRect.width / GAME_PREVIEW_VIEWPORT.width, entry.contentRect.height / GAME_PREVIEW_VIEWPORT.height)));
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isLoaded) return;
    const timer = window.setTimeout(() => setErrorFrameKey(frameKey), 20_000);
    return () => window.clearTimeout(timer);
  }, [frameKey, isLoaded]);

  if (!open) return null;

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      labelledBy="campaign-preview-dialog-title"
      describedBy="campaign-preview-dialog-description"
      className={styles.surface}
    >
      <div className="flex items-start justify-between gap-4 border-b border-fog px-5 py-4 sm:px-6">
        <div>
          <p className="okado-label">Aperçu du jeu</p>
          <h2 id="campaign-preview-dialog-title" className="mt-1 text-lg font-semibold text-carbon">
            Version mobile
          </h2>
          <p id="campaign-preview-dialog-description" className="mt-1 text-sm text-charcoal">
            Vérifiez le parcours tel qu&apos;il apparaîtra sur un téléphone.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer la prévisualisation"
          className="okado-dialog-dismiss h-9 w-9"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className={styles.stage}>
        <div ref={stageRef} className={styles.space}>
        <div className="relative overflow-hidden rounded-[22px] bg-white shadow-lg" style={{ width: GAME_PREVIEW_VIEWPORT.width * scale, height: GAME_PREVIEW_VIEWPORT.height * scale }} aria-busy={!isLoaded && !hasError}>
          {!isLoaded && !hasError ? (
            <div className={styles.loading} role="status">
              <div className={styles.placeholder} aria-hidden="true"><span /><span /><div /></div>
              <LoaderCircle className="h-6 w-6 motion-safe:animate-spin text-aubergine" aria-hidden="true" />
              <p>Préparation de votre jeu…</p>
            </div>
          ) : null}
          {hasError ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white px-6 text-center" role="alert">
              <p className="font-semibold text-carbon">Prévisualisation indisponible</p>
              <p className="text-sm leading-6 text-charcoal">
                Le chargement prend plus de temps que prévu.
              </p>
              <button type="button" className="okado-secondary-action px-4" onClick={() => setAttempt(value => value + 1)}>Réessayer</button>
            </div>
          ) : null}
          <iframe
            ref={frameRef}
            data-replay-preview={previewPath ? undefined : ""}
            key={frameKey}
            title="Prévisualisation mobile du jeu"
            src={previewPath ?? PREVIEW_PATH(campaignId)}
            onLoad={() => { setLoadedFrameKey(frameKey); setErrorFrameKey(null); }}
            onError={() => setErrorFrameKey(frameKey)}
            className="absolute left-0 top-0 origin-top-left border-0 bg-white"
            style={{ ...GAME_PREVIEW_VIEWPORT, transform: `scale(${scale})`, visibility: isLoaded && !hasError ? "visible" : "hidden" }}
            sandbox="allow-forms allow-same-origin allow-scripts"
          />
        </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-fog px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-xs text-ash">Viewport utile de référence : {GAME_PREVIEW_VIEWPORT.width} × {GAME_PREVIEW_VIEWPORT.height} px</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" onClick={() => void downloadPreviewImage()} disabled={!isLoaded || downloading || hasError} className="okado-secondary-action gap-2 whitespace-nowrap px-4 disabled:opacity-50" style={{ lineHeight: 1 }} aria-busy={downloading}>
            {downloading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
            Télécharger l’aperçu
          </button>
          <button type="button" onClick={onClose} className="okado-secondary-action px-4">
            Fermer
          </button>
        </div>
        {downloadError ? <p role="alert" className="text-sm text-red-700 sm:basis-full">{downloadError}</p> : null}
      </div>
    </DialogShell>
  );
}
