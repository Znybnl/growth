"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Download, ImagePlus, Info, Loader2, Palette, RectangleVertical, Save, Square, Trash2, Type } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";

import { FormSection, PageHeader, SectionCard, StatusNotice } from "@/components/ui/workspace";
import type { Campaign, Prize, VisualSupportFormat, VisualSupportSettings, VisualSupportTemplateId } from "@/lib/types";
import { buildVisualSupportSvg } from "@/lib/visual-support-render";
import { createDefaultVisualSupportSettings, normalizeCampaignVisualSupports, normalizeVisualSupportSettings, VISUAL_SUPPORT_FORMATS, VISUAL_SUPPORT_TEMPLATES } from "@/lib/visual-supports";
import { uploadMerchantImageFile } from "@/lib/client-merchant-image-upload";
import { MERCHANT_IMAGE_ACCEPT } from "@/lib/merchant-image-upload";

type VisualSupportsEditorProps = {
  campaign: Campaign;
  prizes: Prize[];
  settingsEndpoint?: string;
  returnHref: string;
  adminMode?: boolean;
  adminImageTarget?: { accountMerchantId: string; locationId: string };
};

type PreviewImage = { blob: Blob; url: string; key: string };
type LoadedAssets = Partial<Record<VisualSupportFormat, Partial<Record<VisualSupportTemplateId, string>>>>;
type LoadedQr = { templateId: VisualSupportTemplateId; primaryColor: string; secondaryColor: string; dataUrl: string };
type ModelQr = { dataUrl?: string; whiteDataUrl?: string; giftDataUrl?: string; botanicalDataUrl?: string; eleganceDataUrl?: string; ticketDataUrl?: string; basicDataUrl?: string; error?: boolean };
type LoadedLogo = { imageUrl: string; dataUrl?: string; error?: string };
type LoadedFlyerImage = { imageUrl: string; dataUrl?: string; error?: string };
type AssetFailures = Partial<Record<VisualSupportFormat, Partial<Record<VisualSupportTemplateId, string>>>>;
type QrFailure = { templateId: VisualSupportTemplateId; primaryColor: string; secondaryColor: string; message: string };
type RenderFailure = { svg: string; message: string };

async function loadTemplateAsset(path: string): Promise<string> {
  try {
    const response = await fetch(path, { cache: "force-cache" });
    if (!response.ok) throw new Error("Échec du chargement");
    return await response.text();
  } catch {
    // Certains réseaux interrompent les grandes réponses : récupérer le fichier par blocs.
    const chunkSize = 32768;
    let offset = 0;
    let total = Infinity;
    const decoder = new TextDecoder();
    let result = "";
    while (offset < total) {
      const response = await fetch(path, { headers: { Range: `bytes=${offset}-${offset + chunkSize - 1}` }, cache: "no-store" });
      if (response.status !== 206) throw new Error("Le modèle n’a pas pu être chargé. Vérifiez votre connexion et réessayez.");
      const range = response.headers.get("Content-Range")?.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!range || Number(range[1]) !== offset || Number(range[2]) !== offset + bytes.length - 1 || !bytes.length) throw new Error("Le modèle n’a pas pu être chargé. Vérifiez votre connexion et réessayez.");
      total = Number(range[3]);
      if (!Number.isSafeInteger(total) || total > 10_000_000 || offset + bytes.length > total) throw new Error("Le modèle reçu est invalide.");
      offset += bytes.length;
      result += decoder.decode(bytes, { stream: offset < total });
    }
    return result;
  }
}

async function renderSvgAsPng(svg: string, width: number, height: number) {
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = new window.Image();
    image.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("La prévisualisation ne peut pas être convertie en PNG."));
      image.src = svgUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("La création PNG n’est pas disponible dans ce navigateur.");
    context.drawImage(image, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("La création du PNG a échoué.")), "image/png");
    });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const actionClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] bg-aubergine px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#56205f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine disabled:cursor-not-allowed disabled:opacity-50";
const secondaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] border border-[var(--okado-border-control)] bg-white px-4 py-2 text-sm font-semibold text-charcoal transition hover:bg-[var(--okado-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine disabled:cursor-not-allowed disabled:opacity-50";
const fieldClass = "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--okado-border-control)] bg-white px-3 py-2 text-sm text-charcoal outline-none focus:border-aubergine focus:ring-2 focus:ring-aubergine/15";
const textareaClass = `${fieldClass} min-h-20 resize-y`;
const MODEL_PREVIEW_COLOR = "#0401AD";

export function VisualSupportsEditor({ campaign, settingsEndpoint, returnHref, adminMode = false, adminImageTarget }: VisualSupportsEditorProps) {
  const endpoint = settingsEndpoint ?? `/api/campaigns/${encodeURIComponent(campaign.id)}/visual-supports`;
  const [plvFontReady, setPlvFontReady] = useState(false);
  useEffect(() => {
    let active = true;
    void document.fonts.load('500 125px Impact, "Arial Narrow", Arial, sans-serif').then(() => document.fonts.ready).then(() => { if (active) setPlvFontReady(true); });
    return () => { active = false; };
  }, []);
  const [format, setFormat] = useState<VisualSupportFormat>("portrait");
  const [drafts, setDrafts] = useState<Partial<Record<VisualSupportFormat, VisualSupportSettings>>>(
    () => normalizeCampaignVisualSupports(campaign.presentation.visualSupports),
  );
  const [saved, setSaved] = useState<Partial<Record<VisualSupportFormat, VisualSupportSettings>>>(
    () => normalizeCampaignVisualSupports(campaign.presentation.visualSupports),
  );
  const [loadedAssets, setLoadedAssets] = useState<LoadedAssets>({});
  const [assetErrors, setAssetErrors] = useState<AssetFailures>({});
  const [loadedQr, setLoadedQr] = useState<LoadedQr | null>(null);
  const [modelQr, setModelQr] = useState<ModelQr | null>(null);
  const [qrError, setQrError] = useState<QrFailure | null>(null);
  const [loadedLogo, setLoadedLogo] = useState<LoadedLogo | null>(null);
  const [loadedFlyerImage, setLoadedFlyerImage] = useState<LoadedFlyerImage | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [preview, setPreview] = useState<PreviewImage | null>(null);
  const [renderFailure, setRenderFailure] = useState<RenderFailure | null>(null);
  const [saveMessage, setSaveMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const defaultSettings = useMemo(() => createDefaultVisualSupportSettings(format), [format]);
  const settings = drafts[format] ?? defaultSettings;
  const savedSettings = saved[format] ?? defaultSettings;
  const isDirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);
  const dimensions = VISUAL_SUPPORT_FORMATS[format];
  const templates = VISUAL_SUPPORT_TEMPLATES[format];
  const selectedTemplate = templates.find((template) => template.id === settings.templateId) ?? templates[0]!;
  const selectableTemplates = templates.filter((template) => template.id !== "affiche-elegance");
  const selectedTemplateIndex = Math.max(0, selectableTemplates.findIndex((template) => template.id === selectedTemplate.id));
  const portraitModelsPerPage = 3;
  const portraitPageCount = Math.ceil(selectableTemplates.length / portraitModelsPerPage);
  const currentPortraitPage = Math.floor(selectedTemplateIndex / portraitModelsPerPage);
  const visiblePortraitTemplates = selectableTemplates.slice(
    currentPortraitPage * portraitModelsPerPage,
    (currentPortraitPage + 1) * portraitModelsPerPage,
  );
  const templateSvg = loadedAssets[format]?.[selectedTemplate.id] ?? null;
  const qrDataUrl = loadedQr?.templateId === settings.templateId && loadedQr.primaryColor === settings.primaryColor && loadedQr.secondaryColor === settings.secondaryColor
    ? loadedQr.dataUrl
    : undefined;
  const assetErrorMessage = assetErrors[format]?.[selectedTemplate.id] ?? null;
  const qrErrorMessage = qrError?.templateId === settings.templateId && qrError.primaryColor === settings.primaryColor && qrError.secondaryColor === settings.secondaryColor
    ? qrError.message
    : null;
  const logoDataUrl = campaign.logoUrl?.startsWith("data:image/")
    ? campaign.logoUrl
    : loadedLogo && loadedLogo.imageUrl === campaign.logoUrl ? loadedLogo.dataUrl : undefined;
  const logoPending = Boolean(campaign.logoUrl && !campaign.logoUrl.startsWith("data:image/") && !logoDataUrl && !loadedLogo?.error);
  const customImageDataUrl = loadedFlyerImage?.imageUrl === settings.backgroundImageUrl ? loadedFlyerImage.dataUrl : undefined;
  const customImageError = loadedFlyerImage?.imageUrl === settings.backgroundImageUrl ? loadedFlyerImage.error : undefined;
  const customImagePending = Boolean(settings.backgroundImageUrl && !customImageDataUrl && !customImageError);
  const settingsAreValid = Boolean(
    normalizeVisualSupportSettings(settings, format),
  );
  const canSaveSettings = settingsAreValid &&
    (!selectedTemplate.supportsImageCustomization || !settings.backgroundImageUrl || Boolean(customImageDataUrl)) &&
    !isUploadingImage;

  const svg = useMemo(() => {
    if (!templateSvg || !qrDataUrl || ((settings.templateId === "plv-personnalisable" || settings.templateId === "affiche-basique") && !plvFontReady) || (settings.templateId !== "affiche-jeu-ticket" && logoPending) || (selectedTemplate.supportsImageCustomization && customImagePending) || isUploadingImage) return null;
    return buildVisualSupportSvg({
      format,
      templateSvg,
      settings,
      qrDataUrl,
      logoDataUrl,
      logoText: campaign.logoText,
      backgroundImageDataUrl: selectedTemplate.supportsImageCustomization ? customImageDataUrl : undefined,
    });
  }, [format, templateSvg, settings, qrDataUrl, plvFontReady, logoPending, logoDataUrl, campaign.logoText, selectedTemplate.supportsImageCustomization, customImageDataUrl, customImagePending, isUploadingImage]);
  const modelPreviewSources = useMemo<Partial<Record<VisualSupportTemplateId, string>>>(() => {
    const warmBackgroundQrDataUrl = modelQr?.dataUrl;
    const whiteBackgroundQrDataUrl = modelQr?.whiteDataUrl;
    const giftQrDataUrl = modelQr?.giftDataUrl;
    const botanicalQrDataUrl = modelQr?.botanicalDataUrl;
    const eleganceQrDataUrl = modelQr?.eleganceDataUrl;
    const ticketQrDataUrl = modelQr?.ticketDataUrl;
    const basicQrDataUrl = modelQr?.basicDataUrl;
    if (!warmBackgroundQrDataUrl || !whiteBackgroundQrDataUrl || !giftQrDataUrl || !botanicalQrDataUrl || !eleganceQrDataUrl || !ticketQrDataUrl || !basicQrDataUrl || !plvFontReady) return {};
    return Object.fromEntries(templates.flatMap((template) => {
      const asset = loadedAssets[format]?.[template.id];
      if (!asset) return [];
      const isGiftPoster = template.id === "affiche-cadeau-v9" || template.id === "affiche-botanique" || template.id === "affiche-elegance";
      const isTicketPoster = template.id === "affiche-jeu-ticket";
      const isBasicPoster = template.id === "affiche-basique";
      const previewSvg = buildVisualSupportSvg({
        format,
        templateSvg: asset,
        settings: {
          ...createDefaultVisualSupportSettings(format, template.id),
          primaryColor: isGiftPoster || isTicketPoster || isBasicPoster ? template.defaultPrimaryColor : MODEL_PREVIEW_COLOR,
          ...(template.usesSecondaryColor && !isTicketPoster ? { secondaryColor: "#FFF8E0" } : {}),
        },
        qrDataUrl: template.id === "affiche-botanique" ? botanicalQrDataUrl
          : template.id === "affiche-elegance" ? eleganceQrDataUrl
          : isTicketPoster ? ticketQrDataUrl
          : isBasicPoster ? basicQrDataUrl
          : isGiftPoster
          ? giftQrDataUrl
          : template.usesSecondaryColor ? warmBackgroundQrDataUrl : whiteBackgroundQrDataUrl,
        logoText: "Votre enseigne",
      });
      return [[template.id, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(previewSvg)}`]];
    })) as Partial<Record<VisualSupportTemplateId, string>>;
  }, [format, loadedAssets, modelQr, templates, plvFontReady]);
  const previewIsCurrent = Boolean(svg && preview?.key === svg);
  const previewSource = preview?.url ?? modelPreviewSources[selectedTemplate.id] ?? null;
  const renderErrorMessage = assetErrorMessage ?? qrErrorMessage ?? (selectedTemplate.supportsImageCustomization ? customImageError : null) ?? (svg && renderFailure?.svg === svg ? renderFailure.message : null);
  const previewIsLoading = !previewIsCurrent && !renderErrorMessage;

  useEffect(() => {
    let active = true;
    for (const template of templates) {
      void loadTemplateAsset(template.assetPath).then((asset) => {
        if (!active) return;
        setLoadedAssets((current) => ({ ...current, [format]: { ...current[format], [template.id]: asset } }));
        setAssetErrors((current) => ({ ...current, [format]: { ...current[format], [template.id]: undefined } }));
      }).catch(() => {
        if (active) setAssetErrors((current) => ({ ...current, [format]: { ...current[format], [template.id]: "Le modèle n’a pas pu être chargé. Vérifiez votre connexion et réessayez." } }));
      });
    }
    return () => { active = false; };
  }, [format, templates]);

  useEffect(() => {
    let active = true;
    const usesSecondaryColor = selectedTemplate.usesSecondaryColor;
    void QRCode.toDataURL(`${window.location.origin}/campaign/${campaign.id}`, {
      width: 360,
      margin: 4,
      errorCorrectionLevel: "H",
      color: { dark: settings.templateId === "affiche-basique" ? "#171717" : settings.primaryColor, light: usesSecondaryColor && settings.templateId !== "affiche-jeu-ticket" ? settings.secondaryColor : "#FFFFFF" },
    }).then((dataUrl) => {
      if (active) {
        setLoadedQr({ templateId: settings.templateId, primaryColor: settings.primaryColor, secondaryColor: settings.secondaryColor, dataUrl });
        setQrError(null);
      }
    }).catch(() => {
      if (active) setQrError({ templateId: settings.templateId, primaryColor: settings.primaryColor, secondaryColor: settings.secondaryColor, message: "Le QR code n’a pas pu être préparé." });
    });
    return () => { active = false; };
  }, [campaign.id, selectedTemplate.usesSecondaryColor, settings.primaryColor, settings.secondaryColor, settings.templateId]);

  useEffect(() => {
    const imageUrl = settings.backgroundImageUrl;
    if (!imageUrl) return;
    let active = true;
    const query = new URLSearchParams({ url: imageUrl });
    const adminAccountMerchantId = adminImageTarget?.accountMerchantId;
    const adminLocationId = adminImageTarget?.locationId;
    if (adminAccountMerchantId && adminLocationId) {
      query.set("accountMerchantId", adminAccountMerchantId);
      query.set("locationId", adminLocationId);
    }
    void fetch(`/api/merchant/images?${query}`, { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json() as { dataUrl?: string; error?: string };
        if (!response.ok || !payload.dataUrl?.startsWith("data:image/webp;base64,")) {
          throw new Error(payload.error ?? "L’image personnalisée n’a pas pu être chargée.");
        }
        if (active) setLoadedFlyerImage({ imageUrl, dataUrl: payload.dataUrl });
      })
      .catch((error: unknown) => {
        if (active) setLoadedFlyerImage({ imageUrl, error: error instanceof Error ? error.message : "L’image personnalisée n’a pas pu être chargée." });
      });
    return () => { active = false; };
  }, [adminImageTarget?.accountMerchantId, adminImageTarget?.locationId, settings.backgroundImageUrl]);

  useEffect(() => {
    let active = true;
    const options = { width: 360, margin: 4, errorCorrectionLevel: "H" as const };
    const giftPosterColor = VISUAL_SUPPORT_TEMPLATES.portrait.find((template) => template.id === "affiche-cadeau-v9")?.defaultPrimaryColor ?? MODEL_PREVIEW_COLOR;
    void Promise.all([
      QRCode.toDataURL("OKADO MODELE PLV", { ...options, color: { dark: MODEL_PREVIEW_COLOR, light: "#FFF8E0" } }),
      QRCode.toDataURL("OKADO MODELE PLV", { ...options, color: { dark: MODEL_PREVIEW_COLOR, light: "#FFFFFF" } }),
      QRCode.toDataURL("OKADO MODELE PLV", { ...options, color: { dark: giftPosterColor, light: "#FFFFFF" } }),
      QRCode.toDataURL("OKADO MODELE PLV", { ...options, color: { dark: "#171717", light: "#FFFFFF" } }),
      ...["affiche-botanique", "affiche-elegance", "affiche-jeu-ticket"].map((id) => QRCode.toDataURL("OKADO MODELE PLV", {
        ...options, color: { dark: VISUAL_SUPPORT_TEMPLATES.portrait.find((template) => template.id === id)!.defaultPrimaryColor, light: "#FFFFFF" },
      })),
    ]).then(([dataUrl, whiteDataUrl, giftDataUrl, basicDataUrl, botanicalDataUrl, eleganceDataUrl, ticketDataUrl]) => {
      if (active) setModelQr({ dataUrl, whiteDataUrl, giftDataUrl, basicDataUrl, botanicalDataUrl, eleganceDataUrl, ticketDataUrl });
    }).catch(() => {
      if (active) setModelQr({ dataUrl: "", error: true });
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!campaign.logoUrl || campaign.logoUrl.startsWith("data:image/")) return;
    let active = true;
    const routePrefix = adminMode ? "/api/admin" : "/api";
    const query = new URLSearchParams({ url: campaign.logoUrl });
    void fetch(`${routePrefix}/campaigns/${encodeURIComponent(campaign.id)}/poster-logo?${query}`, {
      credentials: "same-origin",
      cache: "no-store",
    }).then(async (response) => {
      const payload = await response.json() as { dataUrl?: string; error?: string };
      if (!response.ok || !payload.dataUrl?.startsWith("data:image/png;base64,")) {
        throw new Error(payload.error ?? "Le logo du jeu ne peut pas être chargé.");
      }
      if (active) setLoadedLogo({ imageUrl: campaign.logoUrl!, dataUrl: payload.dataUrl });
    }).catch((error: unknown) => {
      if (active) setLoadedLogo({
        imageUrl: campaign.logoUrl!,
        error: error instanceof Error ? error.message : "Le logo du jeu ne peut pas être chargé.",
      });
    });
    return () => { active = false; };
  }, [adminMode, campaign.id, campaign.logoUrl]);

  useEffect(() => {
    if (!svg) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void renderSvgAsPng(svg, dimensions.width, dimensions.height)
        .then((blob) => {
          if (!active) return;
          const url = URL.createObjectURL(blob);
          setPreview({ blob, url, key: svg });
        })
        .catch((error: unknown) => {
          if (active) setRenderFailure({ svg, message: error instanceof Error ? error.message : "Prévisualisation impossible." });
        });
    }, 100);
    return () => { active = false; window.clearTimeout(timer); };
  }, [svg, dimensions.height, dimensions.width]);

  useEffect(() => {
    const url = preview?.url;
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [preview?.url]);

  function updateSettings(patch: Partial<VisualSupportSettings>) {
    setDrafts((current) => ({
      ...current,
      [format]: { ...(current[format] ?? defaultSettings), ...patch },
    }));
    setSaveMessage(null);
  }

  async function uploadFlyerImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsUploadingImage(true);
    setImageUploadError(null);
    setSaveMessage(null);
    try {
      const image = await uploadMerchantImageFile(file, "background", adminImageTarget);
      setLoadedFlyerImage(null);
      updateSettings({
        backgroundImageUrl: image.url,
        templateImageUrls: { ...settings.templateImageUrls, [selectedTemplate.id]: image.url },
      });
    } catch (error) {
      setImageUploadError(error instanceof Error ? error.message : "Import de l’image impossible.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  function chooseFormat(nextFormat: VisualSupportFormat) {
    setFormat(nextFormat);
    setSaveMessage(null);
  }

  function chooseTemplate(templateId: VisualSupportTemplateId) {
    const nextTemplate = templates.find((template) => template.id === templateId);
    if (!nextTemplate || selectedTemplate.id === templateId) return;
    const templateHeadlines = { ...settings.templateHeadlines, [selectedTemplate.id]: settings.headline };
    const headline = templateHeadlines[nextTemplate.id] ?? nextTemplate.defaultHeadline;
    templateHeadlines[nextTemplate.id] = headline;
    const templateColors = { ...settings.templateColors, [selectedTemplate.id]: settings.primaryColor };
    const primaryColor = templateColors[nextTemplate.id] ?? nextTemplate.defaultPrimaryColor;
    templateColors[nextTemplate.id] = primaryColor;
    const templateSecondaryColors = { ...settings.templateSecondaryColors, [selectedTemplate.id]: settings.secondaryColor };
    const secondaryColor = templateSecondaryColors[nextTemplate.id] ?? nextTemplate.defaultSecondaryColor;
    templateSecondaryColors[nextTemplate.id] = secondaryColor;
    const templateImageUrls = { ...settings.templateImageUrls };
    if (selectedTemplate.supportsImageCustomization && settings.backgroundImageUrl) {
      templateImageUrls[selectedTemplate.id] = settings.backgroundImageUrl;
    }
    const backgroundImageUrl = nextTemplate.supportsImageCustomization
      ? templateImageUrls[nextTemplate.id] ?? ""
      : "";
    updateSettings({
      templateId,
      headline,
      templateHeadlines,
      primaryColor,
      templateColors,
      templateSecondaryColors,
      backgroundImageUrl,
      templateImageUrls,
      secondaryColor,
    });
  }

  async function saveSettings() {
    if (isSaving || !canSaveSettings) return;
    const validated = normalizeVisualSupportSettings(settings, format);
    if (!validated) {
      setSaveMessage({ kind: "error", text: "Vérifiez les limites de texte avant d’enregistrer." });
      return;
    }
    setIsSaving(true);
    setSaveMessage(null);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, settings: validated }),
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "La personnalisation n’a pas pu être enregistrée.");
      setSaved((current) => ({ ...current, [format]: validated }));
      setDrafts((current) => ({ ...current, [format]: validated }));
      setSaveMessage({ kind: "success", text: `Personnalisation enregistrée pour le format ${dimensions.label.toLowerCase()}.` });
    } catch (error) {
      setSaveMessage({ kind: "error", text: error instanceof Error ? error.message : "La personnalisation n’a pas pu être enregistrée." });
    } finally {
      setIsSaving(false);
    }
  }

  function downloadPng() {
    if (!preview || !previewIsCurrent) return;
    saveBlob(preview.blob, `${campaign.id}-plv-${format}-${dimensions.width}x${dimensions.height}.png`);
  }

  async function downloadPdf(twoPerPage: boolean) {
    if (!preview || !previewIsCurrent || format !== "portrait") return;
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: twoPerPage ? "landscape" : "portrait", unit: "mm", format: "a4", compress: true });
      const image = new Uint8Array(await preview.blob.arrayBuffer());
      const cellWidth = twoPerPage ? 148.5 : 210;
      const cellHeight = twoPerPage ? 210 : 297;
      const imageWidth = Math.min(cellWidth, cellHeight * dimensions.width / dimensions.height);
      const imageHeight = imageWidth * dimensions.height / dimensions.width;
      const y = (cellHeight - imageHeight) / 2;
      for (let i = 0; i < (twoPerPage ? 2 : 1); i++) {
        pdf.addImage(image, "PNG", i * cellWidth + (cellWidth - imageWidth) / 2, y, imageWidth, imageHeight);
      }
      saveBlob(pdf.output("blob"), `${campaign.id}-plv-${twoPerPage ? "2-a5" : "a4"}.pdf`);
    } catch {
      setSaveMessage({ kind: "error", text: "La création du PDF a échoué. Réessayez." });
    }
  }

  function moveSelectedTemplate(direction: -1 | 1) {
    const nextPage = (currentPortraitPage + direction + portraitPageCount) % portraitPageCount;
    choosePortraitPage(nextPage);
  }

  function choosePortraitPage(page: number) {
    const firstTemplate = selectableTemplates[page * portraitModelsPerPage];
    if (firstTemplate) chooseTemplate(firstTemplate.id);
  }

  function renderModelCard(template: (typeof templates)[number]) {
    const modelPreviewSource = modelPreviewSources[template.id];
    const selected = settings.templateId === template.id;
    const buttonClass = selected
      ? "relative block w-full min-w-0 p-0 overflow-hidden rounded-xl border-2 border-aubergine transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine"
      : "relative block w-full min-w-0 p-0 overflow-hidden rounded-xl border-2 border-transparent transition hover:border-[var(--okado-border-control)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine";
    const imageClass = "block h-auto w-full max-h-[min(30vh,240px)] object-contain sm:max-h-[min(38vh,320px)]";

    return <button
      key={template.id}
      type="button"
      onClick={() => chooseTemplate(template.id)}
      aria-label={"Sélectionner le modèle " + template.label}
      aria-pressed={selected}
      className={buttonClass}
    >
      {selected ? <span className="absolute right-2 top-2 z-10 inline-flex size-8 items-center justify-center rounded-full bg-aubergine text-white shadow-sm"><Check size={17} aria-hidden="true" /></span> : null}
      {modelPreviewSource ? <Image src={modelPreviewSource} alt="" width={dimensions.width} height={dimensions.height} unoptimized className={imageClass} /> : <span className="flex h-32 w-24 items-center justify-center text-xs text-ash" role={modelQr?.error || assetErrors[format]?.[template.id] ? "alert" : "status"}>{modelQr?.error || assetErrors[format]?.[template.id] ? "Modèle indisponible" : "Chargement…"}</span>}
    </button>;
  }

  return (
    <div className="okado-editor-page space-y-6" data-testid="visual-supports-editor">
      <PageHeader
        eyebrow="Supports visuels"
        title="Créez une PLV personnalisée"
        description="Choisissez le format portrait ou carré, adaptez les textes et la couleur principale. Le QR code de diffusion du jeu est intégré automatiquement."
        actions={<>
          <Link href={adminMode ? `/admin/campaigns/${encodeURIComponent(campaign.id)}/poster` : `/campaigns/${encodeURIComponent(campaign.id)}/poster`} prefetch={false} className={secondaryClass}>Ancien éditeur d’affiches</Link>
          <Link href={returnHref} prefetch={false} className={secondaryClass}><ArrowLeft size={16} aria-hidden="true" /> Retour au jeu</Link>
          <button type="button" className={actionClass} onClick={() => void saveSettings()} disabled={!isDirty || !canSaveSettings || isSaving}>
            {isSaving ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
            {isSaving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </>}
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
        <div className="order-2 min-w-0 space-y-5 xl:order-1">
          <FormSection eyebrow="Étape 1" title="Format du support">
            <div className="grid gap-3 sm:grid-cols-2">
              {(Object.entries(VISUAL_SUPPORT_FORMATS) as Array<[VisualSupportFormat, (typeof VISUAL_SUPPORT_FORMATS)[VisualSupportFormat]]>).map(([id, item]) => {
                const Icon = id === "portrait" ? RectangleVertical : Square;
                const selected = format === id;
                const tooltipText = `${item.detail} · ${item.width} × ${item.height} px`;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => chooseFormat(id)}
                    aria-pressed={selected}
                    aria-describedby={`visual-support-format-${id}-details`}
                    className={`group min-h-32 rounded-2xl border p-4 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine ${selected ? "border-aubergine bg-[#f9f0ff]" : "border-[var(--okado-border-control)] bg-white hover:border-aubergine"}`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className={`flex size-10 items-center justify-center rounded-xl ${selected ? "bg-aubergine text-white" : "bg-[var(--okado-surface-muted)] text-graphite"}`}><Icon size={20} aria-hidden="true" /></span>
                      {selected ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-aubergine"><Check size={14} aria-hidden="true" /> Sélectionné</span> : null}
                    </span>
                    <span className="mt-3 inline-flex items-center gap-1.5 font-semibold text-charcoal">
                      {item.label}
                      <span title={tooltipText} className="inline-flex text-ash" aria-hidden="true"><Info size={15} /></span>
                    </span>
                    <span id={`visual-support-format-${id}-details`} className="sr-only">{tooltipText}</span>
                  </button>
                );
              })}
            </div>
          </FormSection>

          <FormSection eyebrow="Étape 2" title="Modèle">
            {format === "portrait" ? <div role="region" aria-label="Modèles portrait" aria-roledescription="carrousel" className="space-y-2">
              <div className="relative w-full px-11 py-2">
                <button type="button" onClick={() => moveSelectedTemplate(-1)} aria-label="Modèle précédent" className="absolute left-0 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--okado-border-control)] bg-white text-charcoal shadow-sm transition hover:border-aubergine hover:text-aubergine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine">
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <div className="grid w-full grid-cols-3 gap-3">
                  {visiblePortraitTemplates.map((template) => renderModelCard(template))}
                </div>
                <button type="button" onClick={() => moveSelectedTemplate(1)} aria-label="Modèle suivant" className="absolute right-0 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--okado-border-control)] bg-white text-charcoal shadow-sm transition hover:border-aubergine hover:text-aubergine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine">
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
              <div role="group" aria-label="Pages des modèles portrait" className="flex items-center justify-center gap-1">
                {Array.from({ length: portraitPageCount }, (_unused, page) => {
                  const current = currentPortraitPage === page;
                  const firstModel = page * portraitModelsPerPage + 1;
                  const lastModel = Math.min(firstModel + portraitModelsPerPage - 1, selectableTemplates.length);
                  return <button key={page} type="button" onClick={() => choosePortraitPage(page)} aria-label={`Page ${page + 1} : modèles ${firstModel} à ${lastModel}`} aria-pressed={current} className="group flex size-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine">
                    <span className={current ? "h-2.5 w-6 rounded-full bg-aubergine transition-all duration-200" : "h-2.5 w-2.5 rounded-full bg-[#d6d3dc] transition-all duration-200 group-hover:bg-[#a879b3]"} />
                  </button>;
                })}
              </div>
              <p className="sr-only" aria-live="polite">{selectedTemplate.label}{selectableTemplates.some((template) => template.id === selectedTemplate.id) ? `, modèle ${selectedTemplateIndex + 1} sur ${selectableTemplates.length}` : ", modèle masqué"}</p>
            </div> : <div role="group" aria-label="Sélection du modèle" className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
              {templates.map((template) => renderModelCard(template))}
            </div>}
          </FormSection>

          <FormSection eyebrow="Étape 3" title="Personnalisation" description="Le modèle affiche les textes en capitales. Gardez des lignes courtes pour préserver leur lisibilité.">
            <div className="space-y-5">
              <label htmlFor="plv-primary-color" className="block text-sm font-medium text-charcoal">
                <span className="inline-flex items-center gap-2"><Palette size={16} className="text-aubergine" aria-hidden="true" /> Couleur principale</span>
                <span className="mt-1.5 flex h-11 items-center gap-3 rounded-xl border border-[var(--okado-border-control)] bg-white px-2.5">
                  <input id="plv-primary-color" type="color" aria-label="Couleur principale" value={settings.primaryColor} onChange={(event) => {
                    const primaryColor = event.target.value.toUpperCase();
                    updateSettings({ primaryColor, templateColors: { ...settings.templateColors, [selectedTemplate.id]: primaryColor } });
                  }} className="size-8 cursor-pointer rounded border-0 bg-transparent p-0" />
                  <span className="font-mono text-xs uppercase text-ash">{settings.primaryColor}</span>
                </span>
              </label>

              {selectedTemplate.usesSecondaryColor ? <label htmlFor="plv-secondary-color" className="block text-sm font-medium text-charcoal">
                <span className="inline-flex items-center gap-2"><Palette size={16} className="text-aubergine" aria-hidden="true" /> Couleur secondaire</span>
                <span className="mt-1.5 flex h-11 items-center gap-3 rounded-xl border border-[var(--okado-border-control)] bg-white px-2.5">
                  <input id="plv-secondary-color" type="color" aria-label="Couleur secondaire" value={settings.secondaryColor} onChange={(event) => { const secondaryColor = event.target.value.toUpperCase(); updateSettings({ secondaryColor, templateSecondaryColors: { ...settings.templateSecondaryColors, [selectedTemplate.id]: secondaryColor } }); }} className="size-8 cursor-pointer rounded border-0 bg-transparent p-0" />
                  <span className="font-mono text-xs uppercase text-ash">{settings.secondaryColor}</span>
                </span>
              </label> : null}

              {selectedTemplate.supportsImageCustomization ? <div>
                <p className="text-sm font-medium text-charcoal">Image principale</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--okado-border-control)] bg-white p-3">
                  {customImageDataUrl || (!settings.backgroundImageUrl && selectedTemplate.defaultImagePath) ? (
                    <Image src={customImageDataUrl ?? selectedTemplate.defaultImagePath!} alt={settings.backgroundImageUrl ? "Image principale personnalisée" : "Image principale du modèle"} width={160} height={96} unoptimized className="h-16 w-28 rounded-lg object-cover" />
                  ) : <span className="flex h-16 w-28 items-center justify-center rounded-lg bg-[var(--okado-surface-muted)] px-2 text-center text-xs text-ash">{settings.backgroundImageUrl ? "Chargement de l’image…" : "Image fournie avec le modèle"}</span>}
                  <label className={`${secondaryClass} cursor-pointer ${isUploadingImage ? "pointer-events-none opacity-60" : ""}`}>
                    {isUploadingImage ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <ImagePlus size={16} aria-hidden="true" />}
                    {isUploadingImage ? "Import en cours…" : settings.backgroundImageUrl || selectedTemplate.defaultImagePath ? "Remplacer l’image" : "Choisir une image"}
                    <input type="file" accept={MERCHANT_IMAGE_ACCEPT} onChange={(event) => void uploadFlyerImage(event)} disabled={isUploadingImage} className="sr-only" aria-label="Choisir une image pour le flyer" />
                  </label>
                  {settings.backgroundImageUrl ? <button type="button" className={secondaryClass} onClick={() => {
                    setLoadedFlyerImage(null);
                    setImageUploadError(null);
                    updateSettings({
                      backgroundImageUrl: "",
                      templateImageUrls: { ...settings.templateImageUrls, [selectedTemplate.id]: "" },
                    });
                  }} disabled={isUploadingImage}><Trash2 size={16} aria-hidden="true" /> Rétablir l’image du modèle</button> : null}
                </div>
                <p className="mt-1 text-xs font-normal text-ash">PNG, JPEG ou WebP · 4 Mo maximum.</p>
                {imageUploadError ? <p role="alert" className="mt-2 text-sm font-medium text-coral-alert">{imageUploadError}</p> : null}
                {customImageError ? <p role="alert" className="mt-2 text-sm font-medium text-coral-alert">{customImageError}</p> : null}
              </div> : null}

              <label htmlFor="plv-headline" className="block text-sm font-medium text-charcoal">
                <span className="inline-flex items-center gap-2"><Type size={16} className="text-aubergine" aria-hidden="true" /> {selectedTemplate.id === "affiche-jeu-ticket" ? "Texte du bas" : "Titre principal"}</span>
                <textarea id="plv-headline" className={`${textareaClass} min-h-24`} rows={selectedTemplate.maxHeadlineLines} maxLength={selectedTemplate.id === "flyer-poke-graisse-700" || selectedTemplate.id === "flyer-repas-okado-g700-assombri" ? 50 : (selectedTemplate.maxHeadlineTotalCharacters ?? selectedTemplate.maxHeadlineLines * selectedTemplate.maxHeadlineCharacters) + selectedTemplate.maxHeadlineLines - 1} value={settings.headline} onChange={(event) => updateSettings({ headline: event.target.value, templateHeadlines: { ...settings.templateHeadlines, [selectedTemplate.id]: event.target.value } })} aria-describedby="plv-headline-help" />
                <span id="plv-headline-help" className="mt-1 block text-xs font-normal text-ash">{selectedTemplate.autoWrapHeadline ? `${selectedTemplate.maxHeadlineLines} lignes maximum, retours à la ligne automatiques (${selectedTemplate.maxHeadlineTotalCharacters} caractères maximum).` : `${selectedTemplate.maxHeadlineLines} lignes maximum, ${selectedTemplate.maxHeadlineCharacters} caractères par ligne.`}</span>
              </label>

              {selectedTemplate.id === "affiche-botanique" ? <label htmlFor="plv-bubble" className="block text-sm font-medium text-charcoal">
                Texte de la bulle
                <textarea id="plv-bubble" className={textareaClass} rows={3} maxLength={56} value={settings.bubbleText ?? ""} onChange={(event) => updateSettings({ bubbleText: event.target.value })} aria-describedby="plv-bubble-help" />
                <span id="plv-bubble-help" className="mt-1 block text-xs font-normal text-ash">3 lignes maximum, 18 caractères par ligne.</span>
              </label> : null}

              {selectedTemplate.showPrizeLabels ? <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label htmlFor="plv-left-label" className="block text-sm font-medium text-charcoal">
                    Texte à gauche
                    <textarea id="plv-left-label" className={textareaClass} rows={2} maxLength={29} value={settings.leftLabel} onChange={(event) => updateSettings({ leftLabel: event.target.value })} />
                  </label>
                  <label htmlFor="plv-right-label" className="block text-sm font-medium text-charcoal">
                    Texte à droite
                    <textarea id="plv-right-label" className={textareaClass} rows={2} maxLength={29} value={settings.rightLabel} onChange={(event) => updateSettings({ rightLabel: event.target.value })} />
                  </label>
                </div>

                <label htmlFor="plv-bottom-label" className="block text-sm font-medium text-charcoal">
                  Texte en bas
                  <textarea id="plv-bottom-label" className={textareaClass} rows={2} maxLength={29} value={settings.bottomLabel} onChange={(event) => updateSettings({ bottomLabel: event.target.value })} aria-describedby="plv-bottom-help" />
                  <span id="plv-bottom-help" className="mt-1 block text-xs font-normal text-ash">2 lignes maximum, 14 caractères par ligne.</span>
                </label>
              </> : null}

            </div>

            {!settingsAreValid ? <StatusNotice tone="warning" className="mt-4">Vérifiez les longueurs et le nombre de lignes avant d’enregistrer.</StatusNotice> : null}
            {saveMessage ? <StatusNotice tone={saveMessage.kind === "error" ? "danger" : "success"} className="mt-4">{saveMessage.text}</StatusNotice> : null}
            <p className="mt-5 border-t border-[var(--okado-border-subtle)] pt-4 text-sm text-ash" role="status">{isDirty ? "Modifications non enregistrées" : "Personnalisation enregistrée"}</p>
          </FormSection>
        </div>

        <SectionCard aria-label="Aperçu en direct" className="order-1 flex flex-col gap-3 p-4 xl:sticky xl:top-4 xl:order-2 xl:max-h-[calc(100dvh-2rem)]">
          <div className="flex shrink-0 items-start justify-between gap-3">
            <div>
              <p className="okado-label text-aubergine">Aperçu en direct</p>
              <h2 className="mt-2 text-base font-semibold text-charcoal">PLV {dimensions.label.toLowerCase()}</h2>
              <p className="mt-1 text-xs text-ash">{dimensions.width} × {dimensions.height} px · QR de diffusion</p>
            </div>
          </div>

          <div aria-busy={previewIsLoading} className="relative flex h-[min(55svh,560px)] max-h-[max(5rem,calc(100dvh-24rem))] min-h-0 shrink-0 items-center justify-center overflow-hidden bg-white p-3">
            {previewSource ? (
              <Image src={previewSource} alt={`Prévisualisation de la PLV ${dimensions.label.toLowerCase()}`} width={dimensions.width} height={dimensions.height} unoptimized className="h-auto w-auto max-h-full max-w-full rounded-md object-contain shadow-sm" data-testid="visual-support-preview" />
            ) : renderErrorMessage ? <div className="max-w-xs px-4 text-center text-sm text-ash" role="alert">{renderErrorMessage}</div> : null}
            {previewIsLoading ? (
              <span className="absolute right-4 top-4 inline-flex size-9 items-center justify-center rounded-full border border-[var(--okado-border-control)] bg-white text-aubergine shadow-sm" role="status" aria-label="Mise à jour de l’aperçu">
                <Loader2 size={17} className="animate-spin" aria-hidden="true" />
              </span>
            ) : null}
          </div>
          {renderErrorMessage && previewSource ? <StatusNotice tone="danger" className="mt-1">{renderErrorMessage}</StatusNotice> : null}

          <button type="button" className={`${actionClass} mt-1 w-full`} onClick={downloadPng} disabled={!previewIsCurrent}><Download size={17} aria-hidden="true" /> Télécharger le PNG</button>
          {format === "portrait" ? <>
            <button type="button" className={`${secondaryClass} mt-2 w-full`} onClick={() => void downloadPdf(false)} disabled={!previewIsCurrent}><Download size={17} aria-hidden="true" /> Télécharger le PDF A4</button>
            <button type="button" className={`${secondaryClass} mt-2 w-full`} onClick={() => void downloadPdf(true)} disabled={!previewIsCurrent}><Download size={17} aria-hidden="true" /> Télécharger le PDF 2 × A5 sur A4</button>
          </> : null}
          <p className="shrink-0 text-center text-xs leading-5 text-ash">Le QR code ouvre la page de ce jeu. Chaque format garde sa personnalisation.</p>
        </SectionCard>
      </div>
    </div>
  );
}
