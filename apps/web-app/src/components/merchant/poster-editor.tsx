"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import QRCode from "qrcode";
import { ChangeEvent, useEffect, useMemo, useState } from "react";

import { buildClassicPosterThumbnailSvg, buildPosterSvg, getPosterHeadline, getPosterSubtitleLayout, getPremiumHeadlineLayout } from "@/lib/poster-render";
import { selectPosterTemplate } from "@/lib/poster-template-settings";
import { getPosterFontAsset, getPosterFontSourceUrl, getPosterSubtitleFont, POSTER_FONT_OPTIONS } from "@/lib/poster-fonts";
import { limitCampaignSubtitleLines, MAX_CAMPAIGN_SUBTITLE_LENGTH } from "@/lib/campaign-defaults";
import { textFontClass, textFontLabel } from "@/lib/format";
import {
  createPosterSettingsDefaults,
  MAX_POSTER_HEADLINE_LENGTH,
  normalizePosterSettings,
  resolvePosterWheelPalette,
} from "@/lib/poster-utils";
import { captureClientProductEvent } from "@/lib/client-product-analytics";
import {
  Campaign,
  CampaignPosterSettings,
  PosterTemplateId,
  Prize,
} from "@/lib/types";
import { getPosterTemplate, POSTER_TEMPLATES } from "@/lib/poster-templates";
import { PosterTemplateSelector } from "@/components/merchant/poster-template-selector";
import { DownloadFeedbackDialog, downloadBlob, useDownloadTask } from "@/components/merchant/download-feedback";
import { ValidationDialog } from "@/components/ui/validation-dialog";
import { PageHeader } from "@/components/ui/workspace";
import { isMerchantOptimizedImageUrl, MERCHANT_IMAGE_ACCEPT } from "@/lib/merchant-image-upload";
import { uploadMerchantImageFile } from "@/lib/client-merchant-image-upload";

type PosterEditorProps = {
  campaign: Campaign;
  prizes: Prize[];
  settingsEndpoint?: string;
  returnHref?: string;
  adminImageTarget?: { accountMerchantId: string; locationId: string };
};

type PosterPngPreview = {
  svg: string;
  blob: Blob;
  url: string;
};

type PendingPosterNavigation = {
  href: string;
};

function uploadPosterLogo(
  event: ChangeEvent<HTMLInputElement>,
  onLoaded: (value: string) => void,
  onError?: (message: string) => void,
  onUploadStateChange?: (isUploading: boolean) => void,
  adminTarget?: { accountMerchantId: string; locationId: string },
) {
  const file = event.target.files?.[0];

  if (!file) return;

  event.target.value = "";
  onUploadStateChange?.(true);
  void uploadMerchantImageFile(file, "logo", adminTarget)
    .then(({ url }) => onLoaded(url))
    .catch((error: unknown) => onError?.(error instanceof Error ? error.message : "Import de l’image impossible."))
    .finally(() => onUploadStateChange?.(false));
}

async function renderPosterSvgAsPng(svg: string) {
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const image = new window.Image();
    image.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Prévisualisation impossible à convertir en PNG."));
      image.src = svgUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = 794;
    canvas.height = 1123;
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Conversion PNG indisponible dans ce navigateur.");
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Création du fichier PNG impossible."));
      }, "image/png");
    });

    return pngBlob;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

async function loadPosterFontAsDataUrl(font: CampaignPosterSettings["headlineFontFamily"]) {
  const source = getPosterFontSourceUrl(font);

  if (!source) {
    return "";
  }

  try {
    const response = await fetch(source, { cache: "force-cache" });

    if (!response.ok) {
      throw new Error("Police indisponible.");
    }

    const buffer = await response.arrayBuffer();
    const asset = getPosterFontAsset(font);
    if (asset) {
      const face = new FontFace(asset.familyName, buffer, { weight: asset.fontWeight });
      document.fonts.add(await face.load());
    }
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 0x8000;

    for (let index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
    }

    return `data:font/ttf;base64,${window.btoa(binary)}`;
  } catch {
    throw new Error("Impossible de charger la police de l’affiche. Réessayez en rechargeant la page.");
  }
}

async function loadPosterArtworkAsDataUrl(asset: string | undefined, label: string) {
  if (!asset) {
    return null;
  }

  const source = `/backgrounds/${asset}`;

  try {
    const response = await fetch(source, { cache: "force-cache" });

    if (!response.ok) {
      throw new Error("Décor indisponible.");
    }

    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 0x8000;

    for (let index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
    }

    const extension = asset.toLowerCase().split(".").pop();
    const mimeType = extension === "svg" ? "image/svg+xml" : extension === "webp" ? "image/webp" : "image/png";
    return `data:${mimeType};base64,${window.btoa(binary)}`;
  } catch {
    throw new Error(`Impossible de charger le décor ${label}. Réessayez en rechargeant la page.`);
  }
}

async function loadPosterLogoAsDataUrl(campaignId: string, imageUrl: string, settingsEndpoint?: string) {
  if (imageUrl.startsWith("data:image/")) return imageUrl;

  const query = new URLSearchParams({ url: imageUrl });
  const routePrefix = settingsEndpoint?.startsWith("/api/admin/")
    ? "/api/admin"
    : "/api";
  const response = await fetch(`${routePrefix}/campaigns/${encodeURIComponent(campaignId)}/poster-logo?${query}`, {
    credentials: "same-origin",
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null) as { dataUrl?: string; error?: string } | null;

  if (!response.ok || !payload?.dataUrl?.startsWith("data:image/png;base64,")) {
    throw new Error(payload?.error ?? "Impossible de charger le logo de l’affiche.");
  }

  return payload.dataUrl;
}

function createHeadlineMeasure(font: CampaignPosterSettings["headlineFontFamily"]) {
  const context = document.createElement("canvas").getContext("2d");
  const asset = getPosterFontAsset(font);
  return (text: string, size: number) => {
    if (!context) return text.length * size * 0.46;
    context.font = `500 ${size}px "${asset?.familyName ?? "serif"}"`;
    return context.measureText(text).width;
  };
}

function applyTemplateDefaults(
  poster: CampaignPosterSettings,
  template = getPosterTemplate(poster.templateId, poster.backgroundMotif),
  options: {
    preserveWinColor?: boolean;
    preserveHeadlineTextColor?: boolean;
    defaultWinColor?: string;
  } = {},
): CampaignPosterSettings {
  const isFixedColorTemplate = template.colorsCustomizable === false;
  const winColor = isFixedColorTemplate
    ? template.wheel.winColor
    : options.preserveWinColor
    ? poster.wheel.winColor
    : options.defaultWinColor ?? template.wheel.winColor;
  const headlineTextColor = isFixedColorTemplate
    ? template.headlineTextColor
    : options.preserveHeadlineTextColor
      ? poster.headlineTextColor
      : template.headlineTextColor;

  return {
    ...poster,
    templateId: template.id,
    backgroundMode: "color",
    backgroundColor:
      template.id === "classic-wheel" && poster.backgroundMode === "color"
        ? poster.backgroundColor || template.background
        : template.background,
    backgroundImageUrl: "",
    headlineTextColor,
    headlineFontSizePx: template.headlineFontSizePx,
    headlineFontFamily: template.headlineFontFamily ?? poster.headlineFontFamily,
    wheel: {
      ...poster.wheel,
      ...template.wheel,
      winColor,
      alternateWinColor: winColor,
    },
  };
}

export function PosterEditor({ campaign, prizes, settingsEndpoint, returnHref, adminImageTarget }: PosterEditorProps) {
  const router = useRouter();
  const resolvedSettingsEndpoint = settingsEndpoint ?? `/api/campaigns/${campaign.id}/poster-settings`;
  const campaignPrimaryColor =
    campaign.gameType === "scratch"
      ? campaign.accent.signal
      : campaign.presentation.wheel.loseColor;
  const campaignGainColor = campaign.presentation.wheel.winColor;
  const [poster, setPoster] = useState<CampaignPosterSettings>(() => {
    const normalizedPoster = normalizePosterSettings(
      campaign.presentation.poster,
      createPosterSettingsDefaults({
        templateId: "classic-wheel",
        logoMode: campaign.logoMode ?? "text",
        logoText: campaign.logoText ?? "",
        logoUrl: campaign.logoUrl,
        logoSizePercent: campaign.presentation.poster?.logoSizePercent ?? 70,
        logoBottomMarginPx: campaign.presentation.poster?.logoBottomMarginPx ?? 10,
        backgroundMode: "color",
        backgroundColor: "#fff6ee",
        backgroundImageUrl: "",
        headline: campaign.subtitle,
        headlineTextColor: campaignGainColor,
        headlineFontSizePx: getPosterTemplate("classic-wheel").headlineFontSizePx,
        headlineFontFamily: campaign.presentation.poster?.headlineFontFamily ?? "geogrotesque",
        wheel: {
          ...POSTER_TEMPLATES[0].wheel,
          winColor: campaignPrimaryColor,
          alternateWinColor: campaignPrimaryColor,
        },
        footerBackgroundColor: "transparent",
      }),
    );
    const posterWithCurrentPalette =
      campaign.gameType === "wheel"
        ? resolvePosterWheelPalette(normalizedPoster, campaignPrimaryColor)
        : normalizedPoster;

    if (campaign.presentation.poster?.templateId) {
      return posterWithCurrentPalette;
    }

    const template = getPosterTemplate("classic-wheel", posterWithCurrentPalette.backgroundMotif);

    return {
      ...applyTemplateDefaults(
        {
          ...posterWithCurrentPalette,
          headlineTextColor: campaign.gameType === "scratch" ? "#1b2842" : campaignGainColor,
          headlineFontFamily: "geogrotesque",
          wheel: {
            ...posterWithCurrentPalette.wheel,
            winColor: campaignPrimaryColor,
            alternateWinColor: campaignPrimaryColor,
          },
        },
        template,
        { preserveWinColor: true, preserveHeadlineTextColor: true },
      ),
      templateId: "classic-wheel",
    };
  });
  const [posterSubtitle, setPosterSubtitle] = useState(() => campaign.presentation.layout.wheelSubtitle ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const downloadTask = useDownloadTask();
  const isDownloading = downloadTask.state?.status === "loading";
  const [message, setMessage] = useState<string | null>(null);
  const [lastSavedPosterSnapshot, setLastSavedPosterSnapshot] = useState(() =>
    JSON.stringify({ poster, posterSubtitle: campaign.presentation.layout.wheelSubtitle ?? "" }),
  );
  const [pendingNavigation, setPendingNavigation] = useState<PendingPosterNavigation | null>(null);
  const [isSavingBeforeNavigation, setIsSavingBeforeNavigation] = useState(false);
  const [downloadConfirmationOpen, setDownloadConfirmationOpen] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [draftWinColor, setDraftWinColor] = useState(poster.wheel.winColor);
  const [posterQrDataUrl, setPosterQrDataUrl] = useState<string | null>(null);
  const [loadedPosterFont, setLoadedPosterFont] = useState<{
    font: CampaignPosterSettings["headlineFontFamily"];
    source: string;
  } | null>(null);
  const [loadedPosterSubtitleFont, setLoadedPosterSubtitleFont] = useState<{
    font: CampaignPosterSettings["headlineFontFamily"];
    source: string;
  } | null>(null);
  const [loadedBackdrop, setLoadedBackdrop] = useState<{
    templateId: PosterTemplateId;
    source: string;
    wheelSource: string | null;
  } | null>(null);
  const [loadedPosterLogo, setLoadedPosterLogo] = useState<{
    imageUrl: string;
    source: string;
  } | null>(null);
  const [posterLogoLoadError, setPosterLogoLoadError] = useState<{
    imageUrl: string;
    message: string;
  } | null>(null);
  const [previewPng, setPreviewPng] = useState<PosterPngPreview | null>(null);
  const [previewError, setPreviewError] = useState<{ svg: string; message: string } | null>(null);
  const [posterQrError, setPosterQrError] = useState<string | null>(null);
  const [fontLoadError, setFontLoadError] = useState<{ font: string; message: string } | null>(null);
  const [subtitleFontLoadError, setSubtitleFontLoadError] = useState<{ font: string; message: string } | null>(null);
  const [backdropLoadError, setBackdropLoadError] = useState<string | null>(null);

  const posterLogoUrl = poster.logoMode === "image"
    ? poster.logoUrl || campaign.logoUrl
    : undefined;

  useEffect(() => {
    if (!posterLogoUrl) return;

    let active = true;

    void loadPosterLogoAsDataUrl(campaign.id, posterLogoUrl, settingsEndpoint).then((source) => {
      if (active) setLoadedPosterLogo({ imageUrl: posterLogoUrl, source });
    }).catch((error: Error) => {
      if (active) setPosterLogoLoadError({ imageUrl: posterLogoUrl, message: error.message });
    });

    return () => {
      active = false;
    };
  }, [campaign.id, posterLogoUrl, settingsEndpoint]);

  useEffect(() => {
    let active = true;

    void QRCode.toDataURL(`${window.location.origin}/campaign/${campaign.id}`, {
      margin: 1,
      width: 720,
      color: { dark: "#111827", light: "#ffffff" },
    })
      .then((dataUrl) => {
        if (active) {
          setPosterQrDataUrl(dataUrl);
        }
      })
      .catch(() => {
        if (active) {
          setPosterQrError("Prévisualisation indisponible : création du QR code impossible.");
        }
      });

    return () => {
      active = false;
    };
  }, [campaign.id]);

  useEffect(() => {
    if (draftWinColor === poster.wheel.winColor) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setPoster((current) => ({
        ...current,
        wheel: {
          ...current.wheel,
          winColor: draftWinColor,
          alternateWinColor: draftWinColor,
        },
      }));
    }, 200);

    return () => window.clearTimeout(timeout);
  }, [draftWinColor, poster.wheel.winColor]);

  useEffect(() => {
    let active = true;

    void loadPosterFontAsDataUrl(poster.headlineFontFamily).then((source) => {
      if (active) {
        setLoadedPosterFont({ font: poster.headlineFontFamily, source });
        setFontLoadError(null);
      }
    }).catch((error: Error) => {
      if (active) setFontLoadError({ font: poster.headlineFontFamily, message: error.message });
    });

    return () => {
      active = false;
    };
  }, [poster.headlineFontFamily]);

  const posterSubtitleFont = getPosterSubtitleFont(campaign.presentation.heading.fontFamily);

  useEffect(() => {
    let active = true;

    void loadPosterFontAsDataUrl(posterSubtitleFont).then((source) => {
      if (active) {
        setLoadedPosterSubtitleFont({ font: posterSubtitleFont, source });
        setSubtitleFontLoadError(null);
      }
    }).catch((error: Error) => {
      if (active) setSubtitleFontLoadError({ font: posterSubtitleFont, message: error.message });
    });

    return () => {
      active = false;
    };
  }, [posterSubtitleFont]);

  useEffect(() => {
    const templateId = poster.templateId ?? "classic-wheel";
    const template = getPosterTemplate(templateId);
    if (!template.backdropAsset) {
      return;
    }

    let active = true;

    void Promise.all([
      loadPosterArtworkAsDataUrl(template.backdropAsset, template.label),
      loadPosterArtworkAsDataUrl(template.christmas?.wheelAsset, template.label),
    ]).then(([source, wheelSource]) => {
      if (active) {
        if (source) {
          setLoadedBackdrop({ templateId, source, wheelSource });
        }
        setBackdropLoadError(null);
      }
    }).catch((error: Error) => {
      if (active) setBackdropLoadError(error.message);
    });

    return () => {
      active = false;
    };
  }, [poster.templateId]);

  const activeArtwork = loadedBackdrop?.templateId === (poster.templateId ?? "classic-wheel") ? loadedBackdrop : null;
  const premiumBackdropSource = activeArtwork?.source ?? null;
  const christmasWheelSource = activeArtwork?.wheelSource ?? undefined;
  const posterLogoDataSource = posterLogoUrl
    ? loadedPosterLogo?.imageUrl === posterLogoUrl ? loadedPosterLogo.source : null
    : undefined;

  const posterFontSource =
    loadedPosterFont?.font === poster.headlineFontFamily ? loadedPosterFont.source : null;
  const posterSubtitleFontSource =
    loadedPosterSubtitleFont?.font === posterSubtitleFont ? loadedPosterSubtitleFont.source : null;
  const posterTemplate = getPosterTemplate(poster.templateId, poster.backgroundMotif);
  const classicThumbnailSvg = useMemo(
    () => buildClassicPosterThumbnailSvg(campaign.gameType, poster.backgroundMotif ?? "soft-gradient"),
    [campaign.gameType, poster.backgroundMotif],
  );
  const posterCampaign = useMemo(
    () => ({
      ...campaign,
      presentation: {
        ...campaign.presentation,
        layout: {
          ...campaign.presentation.layout,
          wheelSubtitle: posterSubtitle,
        },
      },
    }),
    [campaign, posterSubtitle],
  );
  const headlineMeasure = useMemo(() => posterFontSource !== null
    ? createHeadlineMeasure(poster.headlineFontFamily) : undefined,
    [posterFontSource, poster.headlineFontFamily]);
  const posterSubtitleLayout = getPosterSubtitleLayout(posterCampaign, poster, posterTemplate, headlineMeasure);
  const premiumHeadlineLayout = useMemo(() => posterTemplate.backdropAsset && headlineMeasure
    ? getPremiumHeadlineLayout(
      getPosterHeadline(posterCampaign, poster, posterTemplate),
      poster,
      posterTemplate,
      headlineMeasure,
      posterSubtitleLayout?.headlineLimit ?? (
        (posterTemplate.id === "premium-wheel" || posterTemplate.id === "botanical-editorial-poster") && posterSubtitleLayout
          ? posterSubtitleLayout.top - posterSubtitleLayout.headlineGap
          : undefined
      ),
      posterTemplate.christmas ? poster.logoText ?? campaign.logoText : undefined,
    )
    : null, [poster, posterCampaign, campaign.logoText, headlineMeasure, posterSubtitleLayout, posterTemplate]);
  const headlineLastBaseline = premiumHeadlineLayout
    ? premiumHeadlineLayout.top + premiumHeadlineLayout.size * 0.82 + Math.max(0, premiumHeadlineLayout.lines.length - 1) * premiumHeadlineLayout.size * (posterTemplate.christmas ? posterTemplate.headlineLineHeightMultiplier ?? 1.08 : 1.08)
    : undefined;
  const subtitleFirstBaseline = posterSubtitleLayout
    ? posterSubtitleLayout.top + posterSubtitleLayout.fontSize * 0.82
    : undefined;
  const subtitleLastBaseline = posterSubtitleLayout
    ? posterSubtitleLayout.top + posterSubtitleLayout.fontSize * 0.82 + Math.max(0, posterSubtitleLayout.lines.length - 1) * posterSubtitleLayout.lineHeight
    : undefined;

  const previewPosterSvg = useMemo(
    () =>
      posterQrDataUrl &&
      posterFontSource !== null &&
      (!posterLogoUrl || posterLogoDataSource !== null) &&
      (!posterSubtitleLayout || posterSubtitleFontSource !== null) &&
      (!posterTemplate.backdropAsset || premiumBackdropSource !== null)
        ? buildPosterSvg({
            campaign: posterCampaign,
            poster,
            prizes,
            qrDataUrl: posterQrDataUrl,
            posterFontSource: posterFontSource || undefined,
            posterSubtitleFontSource: posterSubtitleFontSource || undefined,
            premiumBackdropSource: premiumBackdropSource || undefined,
            christmasWheelSource,
            logoDataSource: posterLogoDataSource || undefined,
            measureHeadline: headlineMeasure,
          })
        : null,
    [posterCampaign, poster, posterFontSource, posterSubtitleFontSource, posterQrDataUrl, premiumBackdropSource, christmasWheelSource, posterLogoUrl, posterLogoDataSource, prizes, headlineMeasure, posterSubtitleLayout, posterTemplate],
  );

  useEffect(() => {
    if (!previewPosterSvg) {
      return;
    }

    let active = true;
    let objectUrl: string | null = null;

    // Coalesce slider events before decoding the backdrop and encoding another PNG.
    const timer = window.setTimeout(() => { void renderPosterSvgAsPng(previewPosterSvg)
      .then((blob) => {
        if (!active) return;

        objectUrl = URL.createObjectURL(blob);
        setPreviewPng({ svg: previewPosterSvg, blob, url: objectUrl });
      })
      .catch((error) => {
        if (active) {
          setPreviewError({
            svg: previewPosterSvg,
            message: error instanceof Error ? error.message : "Prévisualisation impossible.",
          });
        }
      }); }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [previewPosterSvg]);

  // Keep the previous image alive while its replacement is rendering.
  useEffect(() => {
    const url = previewPng?.url;
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [previewPng?.url]);

  const previewIsReady = Boolean(previewPosterSvg && previewPng?.svg === previewPosterSvg);
  const currentPreviewError =
    (previewPosterSvg && previewError?.svg === previewPosterSvg
      ? previewError.message
      : null) ?? posterQrError ??
      (fontLoadError?.font === poster.headlineFontFamily ? fontLoadError.message : null) ??
      (subtitleFontLoadError?.font === posterSubtitleFont ? subtitleFontLoadError.message : null) ??
      (posterLogoLoadError && posterLogoLoadError.imageUrl === posterLogoUrl
        ? posterLogoLoadError.message
        : null) ??
      (getPosterTemplate(poster.templateId, poster.backgroundMotif).backdropAsset ? backdropLoadError : null);
  const isRenderingPreview = Boolean((previewPosterSvg || (posterLogoUrl && !posterLogoDataSource)) && !previewIsReady && !currentPreviewError);
  const currentPosterDraftSnapshot = JSON.stringify({ poster, posterSubtitle });
  const isDirty = lastSavedPosterSnapshot !== currentPosterDraftSnapshot;

  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "Quitter l’éditeur ?";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (!isDirty || pendingNavigation) return;

    function handleInternalNavigation(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href]")
          : null;
      if (!target || target.target === "_blank" || target.hasAttribute("download")) return;

      const destination = new URL(target.href, window.location.href);
      if (destination.origin !== window.location.origin) return;

      const current = new URL(window.location.href);
      if (destination.href === current.href) return;

      event.preventDefault();
      event.stopPropagation();
      setPendingNavigation({
        href: `${destination.pathname}${destination.search}${destination.hash}`,
      });
    }

    window.addEventListener("click", handleInternalNavigation, true);
    return () => window.removeEventListener("click", handleInternalNavigation, true);
  }, [isDirty, pendingNavigation]);

  function updatePoster(patch: Partial<CampaignPosterSettings>) {
    const logoKeys = new Set([
      "logoMode",
      "logoText",
      "logoUrl",
      "logoSizePercent",
      "logoBottomMarginPx",
    ]);
    const changesLogo = Object.keys(patch).some((key) => logoKeys.has(key));

    setPoster((current) => ({
      ...current,
      ...patch,
      ...(changesLogo ? { logoSource: "poster" as const } : {}),
    }));
  }

  function updateWheel(key: keyof CampaignPosterSettings["wheel"], value: string) {
    setPoster((current) => ({
      ...current,
      ...(key === "winColor" ? { wheelPrimaryColorSource: "poster" as const } : {}),
      wheel: {
        ...current.wheel,
        [key]: value,
        ...(key === "winColor" ? { alternateWinColor: value } : {}),
        ...(key === "loseColor" ? { alternateLoseColor: value } : {}),
      },
    }));
  }

  function selectTemplate(templateId: PosterTemplateId) {
    const next = selectPosterTemplate({
      ...poster,
      wheel: { ...poster.wheel, winColor: draftWinColor, alternateWinColor: draftWinColor },
    }, templateId, campaignPrimaryColor);
    setDraftWinColor(next.wheel.winColor);
    setPoster(next);
  }

  async function savePoster(signal?: AbortSignal) {
    setIsSaving(true);
    setMessage(null);

    try {
      const response = await fetch(resolvedSettingsEndpoint, {
        signal,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poster, wheelSubtitle: posterSubtitle }),
      });
      const payload = (await response.json()) as { error?: string };
      signal?.throwIfAborted();

      if (!response.ok) {
        throw new Error(payload.error ?? "Enregistrement impossible.");
      }

      setLastSavedPosterSnapshot(currentPosterDraftSnapshot);
      setMessage("Affiche enregistrée.");
      captureClientProductEvent("editor_settings_saved", { editorKind: "poster", campaignId: campaign.id });
      router.refresh();
      return true;
    } catch (error) {
      if (signal?.aborted) return false;
      captureClientProductEvent("editor_settings_save_failed", { editorKind: "poster", errorType: "request_failed" });
      setMessage(error instanceof Error ? error.message : "Enregistrement impossible.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function saveAndLeave() {
    if (!pendingNavigation || isSavingBeforeNavigation) return;

    const destination = pendingNavigation.href;
    setIsSavingBeforeNavigation(true);
    const saved = await savePoster();
    setIsSavingBeforeNavigation(false);

    if (!saved) return;

    setPendingNavigation(null);
    router.push(destination);
  }

  function leaveWithoutSaving() {
    if (!pendingNavigation || isSavingBeforeNavigation) return;

    const destination = pendingNavigation.href;
    setPendingNavigation(null);
    router.push(destination);
  }

  function handleDownloadClick() {
    if (isDirty) {
      setDownloadConfirmationOpen(true);
      return;
    }

    void downloadPoster();
  }

  async function downloadPoster() {
    setMessage(null);
    await downloadTask.start(async (signal, report) => {
      if (isDirty) {
        report("Enregistrement des modifications de l’affiche…");
        const saved = await savePoster(signal);
        signal.throwIfAborted();
        if (!saved) throw new Error("L’affiche n’a pas pu être enregistrée. Réessayez avant de télécharger.");
      }
      report("Préparation de votre affiche PNG…");
      if (!previewPosterSvg || !previewIsReady || !previewPng) {
        throw new Error("Le rendu de l’affiche n’est pas encore prêt.");
      }

      downloadBlob(previewPng.blob, `${campaign.id}-affiche-a4-a5.png`);
      captureClientProductEvent("poster_downloaded", {
        campaignId: campaign.id,
        template: poster.templateId ?? "default",
        format: "png",
        gameType: campaign.gameType,
      });
      return "L’affiche PNG a été transmise au navigateur. Retrouvez-la dans vos téléchargements.";
    }, isDirty ? "Enregistrement des modifications de l’affiche…" : "Préparation de votre affiche PNG…", { fileKind: "poster", operation: "download" });
  }

  return (
    <div className="okado-poster-editor space-y-6">
      <div>
        <PageHeader
          eyebrow="Atelier affiche"
          title="Personnaliser l&apos;affiche A4 / A5"
          description="Cet écran ne modifie que l&apos;affiche imprimable. La page de jeu reste paramétrée dans l&apos;éditeur du jeu."
          actions={<>
            <Link
              href={`${settingsEndpoint?.startsWith("/api/admin/") ? "/admin" : ""}/campaigns/${encodeURIComponent(campaign.id)}/visuals`}
              prefetch={false}
              className="okado-secondary-action px-4"
            >
              Supports visuels
            </Link>
            <Link
              href={returnHref ?? `/campaigns/${campaign.id}/edit/guided`}
              prefetch={false}
              className="okado-primary-action px-4"
            >
              Revenir au jeu
            </Link>
            <button
              type="button"
              onClick={() => void savePoster()}
              disabled={isSaving}
              className="okado-filled-action px-5 disabled:opacity-60"
            >
              {isSaving ? "Enregistrement..." : "Enregistrer"}
            </button>
          </>}
        />
        <div className="px-1">
          {message ? (
            <div className="mt-5 rounded-[8px] border border-border bg-white px-4 py-3 text-sm font-semibold text-graphite shadow-product-card">
              {message}
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid min-h-[calc(100vh-220px)] gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(420px,0.72fr)]">
        <div className="space-y-6">

        <PosterTemplateSelector
          qrDataUrl={posterQrDataUrl}
          classicThumbnailSvg={classicThumbnailSvg}
          gameType={campaign.gameType}
          selectedTemplateId={poster.templateId}
          onSelect={selectTemplate}
        />

        <section className="okado-card p-6 md:p-8">
          <p className="okado-label">Logo</p>
          <h2 className="okado-section-title mt-2">Personnalisation du logo</h2>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="text-sm md:col-span-2">
              <span className="mb-3 block text-charcoal">Type de logo</span>
              <div className="grid gap-3 md:grid-cols-3">
                {[
                  { value: "text", label: "Texte" },
                  { value: "image", label: "Image" },
                  { value: "none", label: "Aucun" },
                ].map((mode) => {
                  const active = (poster.logoMode ?? "none") === mode.value;

                  return (
                    <button
                      key={mode.value}
                      type="button"
                      onClick={() =>
                        updatePoster({
                          logoMode: mode.value as CampaignPosterSettings["logoMode"],
                          logoText:
                            mode.value === "text"
                              ? poster.logoText || campaign.logoText || ""
                              : poster.logoText,
                        })
                      }
                      className={`rounded-[var(--radius-card)] border px-4 py-3 text-sm font-semibold transition hover:-translate-y-0.5 ${
                        active
                          ? "border-aubergine bg-purple-haze text-aubergine"
                          : "border-fog bg-soft-white text-carbon"
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {poster.logoMode === "text" ? (
              <label className="text-sm md:col-span-2">
                <span className="mb-2 block text-charcoal">
                  Texte affiché à la place du logo
                </span>
                <input
                  value={poster.logoText ?? ""}
                  onChange={(event) => updatePoster({ logoText: event.target.value })}
                  className="w-full rounded-[var(--okado-radius-control)] border border-border bg-soft-white px-4 py-3 outline-none transition focus:border-aubergine focus:bg-white"
                />
              </label>
            ) : null}

            {poster.logoMode === "image" ? (
              <div className="md:col-span-2">
              <label className="group relative flex min-h-[132px] cursor-pointer flex-col justify-between rounded-[var(--okado-radius-card)] border border-dashed border-border bg-soft-white p-4 text-sm transition hover:border-aubergine hover:bg-purple-haze">
                <div>
                  <span className="mb-2 block text-charcoal">Importer le logo affiche</span>
                  <p className="max-w-md text-sm leading-6 text-ash">
                    PNG, JPEG ou WebP, 4 Mo maximum. L’image est optimisée avant stockage ; le logo restera centré en haut de l&apos;affiche.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="inline-flex rounded-[4px] bg-white px-3 py-2 text-xs font-semibold text-aubergine shadow-sm">
                    {poster.logoUrl || campaign.logoUrl ? "Logo chargé" : "Aucun logo"}
                  </span>
                  <span aria-live="polite" className="inline-flex items-center gap-2 rounded-[4px] bg-aubergine px-4 py-2 text-xs font-semibold text-white">
                    {isUploadingLogo ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Optimisation…</> : "Choisir"}
                  </span>
                </div>
                {poster.logoUrl || campaign.logoUrl ? (
                  <div className="mt-4 flex min-h-[86px] items-center justify-center rounded-[18px] border border-white bg-white/80 p-3 shadow-inner">
                    <Image
                      src={poster.logoUrl || campaign.logoUrl || ""}
                      alt="Aperçu du logo"
                      width={220}
                      height={92}
                      unoptimized={!isMerchantOptimizedImageUrl(poster.logoUrl || campaign.logoUrl)}
                      className="max-h-[70px] w-auto object-contain"
                    />
                  </div>
                ) : null}
                <input
                  type="file"
                  accept={MERCHANT_IMAGE_ACCEPT}
                  onChange={(event) =>
                    uploadPosterLogo(
                      event,
                      (value) => {
                        setImageUploadError(null);
                        updatePoster({ logoMode: "image", logoUrl: value });
                      },
                      setImageUploadError,
                      setIsUploadingLogo,
                      adminImageTarget,
                    )
                  }
                  disabled={isUploadingLogo}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
              {imageUploadError ? (
                <p role="alert" className="mt-2 text-sm font-medium text-coral-alert">
                  {imageUploadError}
                </p>
              ) : null}
              </div>
            ) : null}

            {poster.logoMode !== "none" ? (
              <>
                <label className="text-sm">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="text-charcoal">Taille du logo (%)</span>
                    <output className="font-semibold text-carbon">
                      {Math.round(poster.logoSizePercent)}%
                    </output>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    step={1}
                    value={poster.logoSizePercent}
                    onChange={(event) =>
                      updatePoster({ logoSizePercent: Number(event.target.value) })
                    }
                    className="w-full cursor-pointer accent-aubergine"
                    aria-label="Taille du logo"
                  />
                </label>

                <label className="text-sm">
                  <span className="mb-2 flex items-center justify-between gap-3 text-charcoal">
                    <span>Marge sous le logo</span>
                    <output className="font-semibold text-aubergine">
                      {Math.round(poster.logoBottomMarginPx)} px
                    </output>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    step={1}
                    value={poster.logoBottomMarginPx}
                    onChange={(event) =>
                      updatePoster({ logoBottomMarginPx: Number(event.target.value) })
                    }
                    className="w-full cursor-pointer accent-aubergine"
                    aria-label="Marge sous le logo"
                  />
                </label>
              </>
            ) : null}
          </div>
        </section>

        <section className="okado-card p-6 md:p-8">
          <p className="okado-label">Phrase d&apos;entête</p>
          <h2 className="okado-section-title mt-2">
            Style du texte principal
          </h2>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label className="text-sm md:col-span-2">
              <span className="mb-2 block text-charcoal">Texte sous le logo</span>
              <textarea
                rows={4}
                maxLength={MAX_POSTER_HEADLINE_LENGTH}
                value={poster.headline}
                onChange={(event) => updatePoster({ headline: event.target.value })}
                aria-describedby="poster-headline-help"
                className="w-full rounded-[var(--okado-radius-control)] border border-border bg-soft-white px-4 py-3 outline-none transition focus:border-aubergine focus:bg-white"
              />
              <p id="poster-headline-help" className="mt-2 text-xs leading-5 text-ash">
                {poster.headline.length}/{MAX_POSTER_HEADLINE_LENGTH} caractères · jusqu&apos;à 4 lignes ; la mise en ligne s&apos;adapte à la taille du texte.
              </p>
            </label>

            <div className="grid gap-4 md:col-span-2 md:grid-cols-2">
              <label className="text-sm">
                <span className="mb-2 block text-charcoal">Police du texte principal</span>
                <select
                  value={poster.headlineFontFamily}
                  onChange={(event) =>
                    updatePoster({ headlineFontFamily: event.target.value as CampaignPosterSettings["headlineFontFamily"] })
                  }
                  className="w-full rounded-[var(--okado-radius-control)] border border-border bg-soft-white px-4 py-3 outline-none transition focus:border-aubergine focus:bg-white"
                >
                  {POSTER_FONT_OPTIONS.map((font) => (
                    <option key={font} value={font} className={textFontClass(font)}>
                      {textFontLabel(font)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm">
                <span className="mb-2 flex items-center justify-between gap-3 text-charcoal">
                  <span>Taille du texte</span>
                  <output className="font-semibold text-aubergine">
                    {Math.round(poster.headlineFontSizePx)} px
                  </output>
                </span>
                <input
                  type="range"
                  min={24}
                  max={84}
                  step={1}
                  value={poster.headlineFontSizePx}
                  onChange={(event) =>
                    updatePoster({ headlineFontSizePx: Number(event.target.value) })
                  }
                  className="w-full cursor-pointer accent-aubergine"
                  aria-label="Taille du texte principal"
                  aria-describedby={premiumHeadlineLayout?.adjusted ? "poster-headline-fit" : undefined}
                />
                {premiumHeadlineLayout?.adjusted ? <span id="poster-headline-fit" role="status" className="mt-2 block text-xs text-charcoal">
                  Taille ajustée à {Math.round(premiumHeadlineLayout.size / getPosterTemplate(poster.templateId, poster.backgroundMotif).headlineSizeMultiplier)} px pour conserver le titre dans l’affiche. Raccourcissez le texte pour l’agrandir davantage.
                </span> : null}
              </label>
            </div>

            <fieldset className="md:col-span-2 rounded-[var(--okado-radius-card)] border border-border p-4">
              <legend className="px-1 text-sm font-semibold text-charcoal">Texte secondaire</legend>
              <div className="space-y-4">
                <label className="flex items-start gap-3 rounded-[12px] border border-border bg-soft-white px-3 py-3 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(poster.posterSubtitleEnabled)}
                    onChange={(event) => updatePoster({ posterSubtitleEnabled: event.target.checked })}
                    aria-describedby="poster-secondary-display-help"
                    className="mt-0.5 h-4 w-4 accent-aubergine"
                  />
                  <span>
                    <span className="block font-medium text-charcoal">Afficher le texte secondaire sur l&apos;affiche</span>
                    <span id="poster-secondary-display-help" className="mt-1 block text-xs leading-5 text-ash">
                      Désactivé par défaut. Le texte saisi reste enregistré et peut être réactivé à tout moment.
                    </span>
                  </span>
                </label>
                <label className="block text-sm">
                  <span className="mb-2 block text-charcoal">Texte secondaire</span>
                  <textarea
                    rows={3}
                    maxLength={MAX_CAMPAIGN_SUBTITLE_LENGTH}
                    value={posterSubtitle}
                    onChange={(event) => setPosterSubtitle(limitCampaignSubtitleLines(event.target.value))}
                    aria-describedby="poster-secondary-text-help"
                    className="w-full rounded-[var(--okado-radius-control)] border border-border bg-soft-white px-4 py-3 outline-none transition focus:border-aubergine focus:bg-white"
                  />
                  <span id="poster-secondary-text-help" className="mt-2 block text-xs leading-5 text-ash">
                    Affiché entre le texte principal et le visuel lorsque l&apos;option est activée. Un texte vide masque également ce bloc.
                  </span>
                  <span className="mt-1 block text-xs text-ash">
                    {posterSubtitle.length}/{MAX_CAMPAIGN_SUBTITLE_LENGTH} caractères · 3 lignes maximum.
                  </span>
                </label>
              </div>
            </fieldset>

            {getPosterTemplate(poster.templateId, poster.backgroundMotif).colorsCustomizable !== false ? (
              <label className="text-sm">
                <span className="mb-2 block text-charcoal">Couleur du texte</span>
                <input
                  type="color"
                  value={poster.headlineTextColor}
                  onChange={(event) => updatePoster({ headlineTextColor: event.target.value })}
                  className="h-14 w-full rounded-[12px] border border-fog bg-white px-2 py-2 outline-none focus:border-aubergine focus:ring-4 focus:ring-aubergine/15"
                />
              </label>
            ) : null}

          </div>
        </section>


        {getPosterTemplate(poster.templateId, poster.backgroundMotif).colorsCustomizable !== false ? (
        <section className="okado-card p-6 md:p-8">
            <p className="okado-label">Couleur de l&apos;affiche</p>
            <h2 className="okado-section-title mt-2">
              Personnalisez la couleur principale de l&apos;affiche
            </h2>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="text-sm">
                <span className="mb-2 block text-charcoal">Couleur principale</span>
                <input
                  type="color"
                  value={draftWinColor}
                  onChange={(event) => setDraftWinColor(event.target.value)}
                  onBlur={() => updateWheel("winColor", draftWinColor)}
                  className="h-14 w-full rounded-[12px] border border-fog bg-white px-2 py-2 outline-none focus:border-aubergine focus:ring-4 focus:ring-aubergine/15"
                />
              </label>
            </div>
        </section>
        ) : null}
      </div>

      <aside className="xl:sticky xl:top-6 xl:h-[calc(100dvh-144px)]" data-testid="poster-preview-panel">
        <div className="okado-card flex h-full min-h-0 flex-col p-5">
          <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
            <div>
              <p className="okado-label">Prévisualisation</p>
              <h2 className="okado-section-title mt-1">Affiche A4 / A5</h2>
            </div>
            <button
              type="button"
              aria-busy={isDownloading || isRenderingPreview}
              aria-label={
                isDownloading
                  ? "Téléchargement du PNG en cours"
                  : isRenderingPreview
                    ? "Prévisualisation en cours"
                    : undefined
              }
              disabled={isDownloading || isRenderingPreview || !previewIsReady}
              onClick={handleDownloadClick}
              className="okado-filled-action gap-2 px-4 text-sm disabled:cursor-wait disabled:opacity-70"
            >
              {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              <span>
                {isDownloading
                  ? "Téléchargement…"
                  : isRenderingPreview
                    ? "Préparation…"
                    : "Télécharger le PNG"}
              </span>
            </button>
          </div>

          <div
            className="poster-preview-viewport flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden rounded-[var(--okado-radius-card)] bg-[var(--okado-surface-muted)] p-2 sm:p-4"
            data-testid="poster-preview-viewport"
          >
            <div className="poster-preview-artwork relative aspect-[794/1123] w-full max-w-[470px] overflow-hidden rounded-[var(--okado-radius-control)] border border-[var(--okado-border-control)] bg-white shadow-[var(--shadow-product-card)] xl:h-full xl:w-auto xl:max-h-[664px] xl:max-w-full" data-testid="poster-preview-frame" data-headline-size={premiumHeadlineLayout?.size} data-headline-line-count={premiumHeadlineLayout?.lines.length} data-headline-x={premiumHeadlineLayout?.x} data-headline-top={premiumHeadlineLayout?.top} data-headline-last-baseline={headlineLastBaseline} data-subtitle-x={posterSubtitleLayout?.x} data-subtitle-first-baseline={subtitleFirstBaseline} data-subtitle-last-baseline={subtitleLastBaseline} data-subtitle-headline-gap={posterSubtitleLayout?.headlineGap} data-subtitle-max-width={posterSubtitleLayout?.maxWidth} data-subtitle-rendered-width={posterSubtitleLayout?.maxRenderedLineWidth}>
              {previewPng && !currentPreviewError ? (
                <Image
                  src={previewPng.url}
                  alt="Prévisualisation affiche"
                  fill
                  unoptimized
                  className="object-contain"
                />
              ) : (
                <div className="flex h-full items-center justify-center px-6 text-center text-sm text-ash" aria-live="polite">
                  {currentPreviewError ?? "Préparation de la prévisualisation…"}
                </div>
              )}
              {previewPng && isRenderingPreview ? <div role="status" className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-2 rounded bg-white/95 px-3 py-2 text-xs text-charcoal shadow-sm">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Mise à jour de l’aperçu…
              </div> : null}
            </div>
          </div>
        </div>
      </aside>
    </div>
    <ValidationDialog
      open={pendingNavigation !== null}
      title="Quitter l’éditeur ?"
      description="Vous avez des modifications non enregistrées. Voulez-vous les sauvegarder avant de quitter ?"
      ctaLabel={isSavingBeforeNavigation ? "Enregistrement…" : "Enregistrer et quitter"}
      secondaryCtaLabel="Quitter sans enregistrer"
      cancelLabel="Annuler"
      actionDisabled={isSavingBeforeNavigation}
      secondaryActionDisabled={isSavingBeforeNavigation}
      onAction={() => void saveAndLeave()}
      onSecondaryAction={leaveWithoutSaving}
      onClose={() => {
        if (!isSavingBeforeNavigation) setPendingNavigation(null);
      }}
      onCancel={() => {
        if (!isSavingBeforeNavigation) setPendingNavigation(null);
      }}
    />
    <ValidationDialog
      open={downloadConfirmationOpen}
      title="Enregistrer avant le téléchargement ?"
      description="Cette affiche contient des modifications non enregistrées. Elles doivent être sauvegardées avant de télécharger le PNG."
      ctaLabel="Enregistrer et télécharger"
      cancelLabel="Annuler"
      actionDisabled={isSaving || isDownloading}
      onAction={() => {
        setDownloadConfirmationOpen(false);
        void downloadPoster();
      }}
      onClose={() => setDownloadConfirmationOpen(false)}
      onCancel={() => setDownloadConfirmationOpen(false)}
    />
    <DownloadFeedbackDialog state={downloadTask.state} title="Affiche A4 / A5" onClose={downloadTask.close} onRetry={() => void downloadPoster()} />
    </div>
  );
}
