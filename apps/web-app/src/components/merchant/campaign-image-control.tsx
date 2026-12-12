"use client";

import Image from "next/image";
import { Image as ImageIcon, LoaderCircle, RefreshCw, Trash2, Upload } from "lucide-react";
import { type ChangeEvent, type DragEvent, useLayoutEffect, useRef, useState } from "react";

import {
  getMerchantOptimizedImageDimensions,
  MERCHANT_IMAGE_ACCEPT,
} from "@/lib/merchant-image-upload";

export type CampaignImageMetadata = {
  name?: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
  source?: string;
};

type CampaignImageControlProps = {
  kind: "logo" | "background";
  imageUrl?: string;
  metadata?: CampaignImageMetadata;
  uploading?: boolean;
  error?: string;
  accent?: "aubergine" | "blue";
  onFileSelect: (file: File) => void;
  onOpenLibrary?: () => void;
  onRemove?: () => void;
};

const accentStyles = {
  aubergine: {
    button: "border-aubergine text-deep-plum hover:bg-purple-haze focus-visible:ring-aubergine/25",
    icon: "text-aubergine",
    dropActive: "border-aubergine bg-purple-haze/45",
  },
  blue: {
    button: "border-[#2f6df6] text-[#214ccf] hover:bg-[#eff4ff] focus-visible:ring-[#2f6df6]/25",
    icon: "text-[#2f6df6]",
    dropActive: "border-[#2f6df6] bg-[#eff4ff]",
  },
} as const;

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return null;
  if (bytes < 1024) return `${Math.round(bytes)} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

export function CampaignImageControl({
  kind,
  imageUrl,
  metadata,
  uploading = false,
  error,
  accent = "blue",
  onFileSelect,
  onOpenLibrary,
  onRemove,
}: CampaignImageControlProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pickerButtonRef = useRef<HTMLButtonElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [loadedImage, setLoadedImage] = useState<{ url: string; width: number; height: number } | null>(null);
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const restorePickerFocusRef = useRef(false);
  const styles = accentStyles[accent];
  const hasImage = Boolean(imageUrl);
  const optimizedDimensions = getMerchantOptimizedImageDimensions(imageUrl);
  const loadedDimensions = loadedImage?.url === imageUrl ? loadedImage : null;
  const dimensions = metadata?.width && metadata.height
    ? { width: metadata.width, height: metadata.height }
    : optimizedDimensions ?? (loadedDimensions ? { width: loadedDimensions.width, height: loadedDimensions.height } : null);
  const fileSize = metadata?.sizeBytes ? formatBytes(metadata.sizeBytes) : null;
  const previewFailed = failedPreviewUrl === imageUrl;
  const title = kind === "logo" ? "logo" : "image de fond";
  const name = metadata?.name || (hasImage ? (kind === "logo" ? "Logo actuel" : "Image de fond actuelle") : undefined);

  useLayoutEffect(() => {
    if (!restorePickerFocusRef.current || uploading) return;
    pickerButtonRef.current?.focus({ preventScroll: true });
    restorePickerFocusRef.current = false;
  }, [hasImage, uploading]);

  function chooseFile(file?: File) {
    if (file && !uploading) onFileSelect(file);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setIsDragActive(false);
    chooseFile(event.dataTransfer.files[0]);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    chooseFile(file);
    restorePickerFocusRef.current = true;
  }

  const fileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept={MERCHANT_IMAGE_ACCEPT}
      tabIndex={-1}
      aria-hidden="true"
      className="hidden"
      disabled={uploading}
      onChange={handleFileChange}
    />
  );

  const libraryButton = onOpenLibrary ? (
    <button
      type="button"
      disabled={uploading}
      onClick={onOpenLibrary}
      className={`flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-xl border bg-white px-4 py-4 text-center text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-wait disabled:opacity-60 ${styles.button}`}
    >
      <ImageIcon className={`size-7 ${styles.icon}`} aria-hidden="true" />
      <span>{kind === "background" ? "Bibliothèque Okado" : "Choisir une image"}</span>
      <span className="text-xs font-normal text-ash">Explorer les visuels</span>
    </button>
  ) : null;

  return (
    <div className="space-y-2" data-testid={`campaign-${kind}-image-control`}>
      {hasImage ? (
        <div
          onDragOver={(event) => { event.preventDefault(); if (!uploading) setIsDragActive(true); }}
          onDragLeave={() => setIsDragActive(false)}
          onDrop={handleDrop}
          className={`grid gap-3 rounded-xl border p-3 transition sm:grid-cols-[128px_minmax(0,1fr)] ${
            isDragActive ? `border-dashed ${styles.dropActive}` : "border-border bg-soft-white"
          }`}
        >
          <div className={`relative flex min-h-[104px] items-center justify-center overflow-hidden rounded-lg border border-border p-3 ${kind === "logo" ? "bg-[linear-gradient(45deg,#e9e9e9_25%,transparent_25%),linear-gradient(-45deg,#e9e9e9_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e9e9e9_75%),linear-gradient(-45deg,transparent_75%,#e9e9e9_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0px] bg-white" : "bg-white"}`}>
            {!previewFailed && imageUrl ? (
              <Image
                src={imageUrl}
                alt={kind === "logo" ? "Aperçu du logo sélectionné" : "Aperçu de l’image de fond sélectionnée"}
                width={160}
                height={120}
                unoptimized
                onLoad={(event) => imageUrl && setLoadedImage({ url: imageUrl, width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
                onError={() => setFailedPreviewUrl(imageUrl ?? null)}
                className="max-h-[112px] w-full object-contain"
              />
            ) : (
              <span className="px-2 text-center text-xs text-ash">Aperçu indisponible</span>
            )}
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#18864b]">{kind === "background" ? "Image de fond sélectionnée" : "Logo chargé"}</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-carbon">{name}</p>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ash">
                {dimensions ? <span>{dimensions.width} × {dimensions.height} px</span> : null}
                {fileSize ? <span>{fileSize}</span> : null}
                {metadata?.source ? <span>{metadata.source}</span> : null}
              </div>
            </div>
            {uploading ? <p role="status" className="inline-flex items-center gap-2 text-xs font-medium text-ash"><LoaderCircle className="size-4 animate-spin" aria-hidden="true" />Import et optimisation…</p> : null}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                ref={pickerButtonRef}
                aria-label={kind === "logo" ? "Importer votre logo" : "Importer une image"}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-wait disabled:opacity-60 ${styles.button}`}
              >
                <RefreshCw className="size-4" aria-hidden="true" />Remplacer
              </button>
              {onOpenLibrary ? (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={onOpenLibrary}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-wait disabled:opacity-60 ${styles.button}`}
                >
                  <ImageIcon className="size-4" aria-hidden="true" />Bibliothèque Okado
                </button>
              ) : null}
              {onRemove ? (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={onRemove}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-ash transition hover:bg-coral-alert/10 hover:text-coral-alert focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral-alert/20 disabled:cursor-wait disabled:opacity-60"
                >
                  <Trash2 className="size-4" aria-hidden="true" />Supprimer
                </button>
              ) : null}
            </div>
          </div>
          {fileInput}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <div
            onDragOver={(event) => { event.preventDefault(); if (!uploading) setIsDragActive(true); }}
            onDragLeave={() => setIsDragActive(false)}
            onDrop={handleDrop}
            className={`flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-4 text-center transition ${
              isDragActive ? styles.dropActive : "border-border bg-soft-white"
            }`}
          >
            {fileInput}
            {uploading ? <LoaderCircle className={`size-7 animate-spin ${styles.icon}`} aria-hidden="true" /> : <Upload className={`size-7 ${styles.icon}`} aria-hidden="true" />}
            <div>
              <p className="text-sm font-semibold text-carbon">{uploading ? "Import et optimisation…" : `Glissez-déposez votre ${title} ici`}</p>
              <p className="mt-0.5 text-xs text-ash">ou choisissez un fichier depuis votre appareil</p>
            </div>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              ref={pickerButtonRef}
              className={`min-h-10 rounded-lg border bg-white px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 disabled:cursor-wait disabled:opacity-60 ${styles.button}`}
            >
              {uploading ? "Import en cours…" : kind === "logo" ? "Importer votre logo" : "Importer une image"}
            </button>
          </div>
          {libraryButton}
        </div>
      )}

      <p className="text-xs leading-5 text-ash">
        PNG, JPEG ou WebP · 4 Mo maximum.{" "}
        {kind === "logo" ? "Un PNG avec fond transparent est conseillé." : "Un format vertical 9:16 est conseillé pour les écrans mobiles."}
      </p>
      {error ? <p role="alert" className="text-sm font-medium text-coral-alert">{error}</p> : null}
    </div>
  );
}
