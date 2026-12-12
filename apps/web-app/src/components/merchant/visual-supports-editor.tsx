"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Download, Image as ImageIcon, Loader2, Printer, QrCode, Save, Sparkles, Square, Type } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";

import { PageHeader } from "@/components/ui/workspace";
import { Campaign, Prize, VisualSupportFormat, VisualSupportSettings } from "@/lib/types";
import { buildVisualSupportSvg } from "@/lib/visual-support-render";
import { createDefaultVisualSupportSettings, normalizeCampaignVisualSupports, normalizeVisualSupportSettings, VISUAL_SUPPORT_FORMATS, VISUAL_SUPPORT_TEMPLATES } from "@/lib/visual-supports";

type VisualSupportsEditorProps = {
  campaign: Campaign;
  prizes: Prize[];
  settingsEndpoint?: string;
  returnHref: string;
  adminMode?: boolean;
};

type PreviewImage = { blob: Blob; url: string; key: string };
type LoadedLogo = { imageUrl: string; dataUrl?: string; error?: string };
type RenderFailure = { svg: string; message: string };
type VisualSupportStage = 1 | 2 | 3;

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

const actionClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-aubergine px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#56205f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine disabled:cursor-not-allowed disabled:opacity-50";
const secondaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--okado-border-control)] bg-white px-4 py-2.5 text-sm font-semibold text-charcoal transition hover:bg-[var(--okado-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine disabled:cursor-not-allowed disabled:opacity-50";
const fieldClass = "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--okado-border-control)] bg-white px-3 py-2 text-sm text-charcoal outline-none focus:border-aubergine focus:ring-2 focus:ring-aubergine/15";

export function VisualSupportsEditor({ campaign, prizes, settingsEndpoint, returnHref, adminMode = false }: VisualSupportsEditorProps) {
  const endpoint = settingsEndpoint ?? `/api/campaigns/${encodeURIComponent(campaign.id)}/visual-supports`;
  const [stage, setStage] = useState<VisualSupportStage>(1);
  const [format, setFormat] = useState<VisualSupportFormat>("story");
  const [drafts, setDrafts] = useState<Partial<Record<VisualSupportFormat, VisualSupportSettings>>>(
    () => normalizeCampaignVisualSupports(campaign.presentation.visualSupports),
  );
  const [saved, setSaved] = useState<Partial<Record<VisualSupportFormat, VisualSupportSettings>>>(
    () => normalizeCampaignVisualSupports(campaign.presentation.visualSupports),
  );
  const [qrDataUrl, setQrDataUrl] = useState<string | undefined>();
  const [qrError, setQrError] = useState<string | null>(null);
  const [loadedLogo, setLoadedLogo] = useState<LoadedLogo | null>(null);
  const [preview, setPreview] = useState<PreviewImage | null>(null);
  const [renderFailure, setRenderFailure] = useState<RenderFailure | null>(null);
  const [saveMessage, setSaveMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const defaultSettings = useMemo(() => createDefaultVisualSupportSettings(campaign), [campaign]);
  const settings = drafts[format] ?? defaultSettings;
  const savedSettings = saved[format] ?? defaultSettings;
  const isDirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);
  const dimensions = VISUAL_SUPPORT_FORMATS[format];
  const selectedTemplate = VISUAL_SUPPORT_TEMPLATES.find((template) => template.id === settings.templateId)
    ?? VISUAL_SUPPORT_TEMPLATES[0];
  const logoDataUrl = campaign.logoUrl?.startsWith("data:image/")
    ? campaign.logoUrl
    : loadedLogo && loadedLogo.imageUrl === campaign.logoUrl ? loadedLogo.dataUrl : undefined;
  const logoMessage = loadedLogo && loadedLogo.imageUrl === campaign.logoUrl ? loadedLogo.error : undefined;

  const svg = useMemo(() => {
    if (settings.logoMode === "image" && campaign.logoUrl && !logoDataUrl) return null;
    if (settings.showQr && !qrDataUrl && !qrError) return null;
    return buildVisualSupportSvg({
      format,
      campaign,
      prizes,
      settings,
      qrDataUrl,
      logoDataUrl: settings.logoMode === "image" ? logoDataUrl : undefined,
    });
  }, [format, campaign, prizes, settings, qrDataUrl, qrError, logoDataUrl]);
  const previewIsCurrent = Boolean(svg && preview?.key === svg);
  const renderMessage = qrError ?? (svg && renderFailure?.svg === svg ? renderFailure.message : null);

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(`${window.location.origin}/campaign/${campaign.id}`, {
      width: 360,
      margin: 0,
      errorCorrectionLevel: "H",
      color: { dark: "#15212b", light: "#ffffff" },
    }).then((dataUrl) => { if (active) setQrDataUrl(dataUrl); })
      .catch(() => { if (active) setQrError("Le QR code n’a pas pu être préparé."); });
    return () => { active = false; };
  }, [campaign.id]);

  useEffect(() => {
    if (settings.logoMode !== "image" || !campaign.logoUrl || campaign.logoUrl.startsWith("data:image/")) return;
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
  }, [adminMode, campaign.id, campaign.logoUrl, settings.logoMode]);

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

  function chooseFormat(nextFormat: VisualSupportFormat) {
    setFormat(nextFormat);
    setStage(2);
    setSaveMessage(null);
  }

  function chooseTemplate(templateId: VisualSupportSettings["templateId"]) {
    const template = VISUAL_SUPPORT_TEMPLATES.find((item) => item.id === templateId)!;
    updateSettings({
      templateId,
      backgroundColor: template.backgroundColor,
      primaryColor: template.primaryColor,
      accentColor: template.accentColor,
    });
    setStage(3);
  }

  async function saveSettings() {
    if (isSaving) return;
    const validated = normalizeVisualSupportSettings(settings);
    if (!validated) {
      setSaveMessage({ kind: "error", text: "Certains paramètres ne sont pas valides." });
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
      if (!response.ok) throw new Error(payload.error ?? "Le support n’a pas pu être enregistré.");
      setSaved((current) => ({ ...current, [format]: validated }));
      setDrafts((current) => ({ ...current, [format]: validated }));
      setSaveMessage({ kind: "success", text: "Personnalisation enregistrée pour ce format." });
    } catch (error) {
      setSaveMessage({ kind: "error", text: error instanceof Error ? error.message : "Le support n’a pas pu être enregistré." });
    } finally {
      setIsSaving(false);
    }
  }

  function downloadPng() {
    if (!preview || !previewIsCurrent) return;
    saveBlob(preview.blob, `${campaign.id}-${format}-1080x${dimensions.height}.png`);
  }

  const steps = ["Format", "Modèle", "Personnaliser"] as const;
  return (
    <div className="space-y-6" data-testid="visual-supports-editor">
      <PageHeader
        eyebrow="Supports visuels"
        title="Créez un visuel prêt à partager"
        description="Choisissez le format, personnalisez votre composition et téléchargez un PNG aux dimensions adaptées. Vos réglages de jeu restent inchangés."
        actions={<Link href={returnHref} prefetch={false} className={secondaryClass}><ArrowLeft size={16} aria-hidden="true" /> Retour au jeu</Link>}
      />

      <nav aria-label="Étapes de création" className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--okado-border-subtle)] bg-white p-2 sm:gap-3 sm:p-3">
        {steps.map((label, index) => {
          const number = (index + 1) as VisualSupportStage;
          const active = stage === number;
          const complete = stage > number;
          return <button key={label} type="button" onClick={() => number <= stage && setStage(number)} disabled={number > stage}
            aria-current={active ? "step" : undefined}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold transition sm:justify-start sm:px-4 ${active ? "bg-aubergine text-white" : complete ? "bg-[#f3edf6] text-aubergine" : "text-ash"}`}>
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs ${active ? "bg-white/20" : complete ? "bg-white" : "bg-[var(--okado-surface-muted)]"}`}>{complete ? <Check size={14} /> : index + 1}</span>
            <span>{label}</span>
          </button>;
        })}
      </nav>

      {stage === 1 ? <section className="space-y-5 rounded-2xl border border-[var(--okado-border-subtle)] bg-white p-4 shadow-sm sm:p-6">
        <div><p className="text-xs font-bold uppercase tracking-[.12em] text-aubergine">Étape 1</p><h2 className="mt-1 text-xl font-semibold text-charcoal">Où souhaitez-vous partager ce visuel ?</h2><p className="mt-1 text-sm text-ash">Chaque composition est créée à la bonne taille pour éviter les recadrages.</p></div>
        <div className="grid gap-3 md:grid-cols-3">
          {(Object.entries(VISUAL_SUPPORT_FORMATS) as Array<[VisualSupportFormat, (typeof VISUAL_SUPPORT_FORMATS)[VisualSupportFormat]]>).map(([id, item]) => {
            const Icon = id === "story" ? ImageIcon : id === "portrait" ? Printer : Square;
            return <button key={id} type="button" onClick={() => chooseFormat(id)} className="group min-h-44 rounded-2xl border border-[var(--okado-border-control)] bg-gradient-to-br from-white to-[#faf6fb] p-5 text-left transition hover:-translate-y-0.5 hover:border-aubergine hover:shadow-md focus-visible:outline-2 focus-visible:outline-aubergine">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#f1e7f4] text-aubergine"><Icon size={22} aria-hidden="true" /></span>
              <span className="mt-5 block text-lg font-semibold text-charcoal">{item.label}</span>
              <span className="mt-1 block text-sm text-ash">{item.detail} · {item.width} × {item.height}</span>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-aubergine">Choisir <ArrowRight size={15} aria-hidden="true" /></span>
            </button>;
          })}
        </div>
        <Link href={`${adminMode ? "/admin" : ""}/campaigns/${encodeURIComponent(campaign.id)}/poster`} className="flex min-h-16 flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--okado-border-control)] bg-[#fffdfa] px-4 py-3 transition hover:border-aubergine">
          <span className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-[#f4eee8] text-[#81532d]"><Printer size={19} aria-hidden="true" /></span><span><span className="block font-semibold text-charcoal">Affiche imprimable A4 / A5</span><span className="block text-sm text-ash">Ouvrir l’éditeur d’affiche existant et ses modèles.</span></span></span>
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-aubergine">Accéder <ArrowRight size={16} aria-hidden="true" /></span>
        </Link>
      </section> : null}

      {stage === 2 ? <section className="space-y-5 rounded-2xl border border-[var(--okado-border-subtle)] bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.12em] text-aubergine">Étape 2 · {dimensions.label}</p><h2 className="mt-1 text-xl font-semibold text-charcoal">Choisissez une direction visuelle</h2><p className="mt-1 text-sm text-ash">Les compositions s’adaptent à {dimensions.detail.toLowerCase()}.</p></div><button type="button" className={secondaryClass} onClick={() => setStage(1)}><ArrowLeft size={16} aria-hidden="true" /> Formats</button></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {VISUAL_SUPPORT_TEMPLATES.map((template) => {
            const selected = settings.templateId === template.id;
            return <button key={template.id} type="button" onClick={() => chooseTemplate(template.id)} aria-pressed={selected}
              className={`rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-aubergine ${selected ? "border-aubergine bg-[#fbf6fc] ring-2 ring-aubergine/15" : "border-[var(--okado-border-control)] bg-white"}`}>
              <span className="relative block h-28 overflow-hidden rounded-xl border border-black/5" style={{ backgroundColor: template.backgroundColor }}>
                <span className="absolute inset-x-5 top-5 h-2 rounded-full opacity-90" style={{ backgroundColor: template.primaryColor }} />
                <span className="absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px]" style={{ borderColor: template.accentColor, backgroundColor: template.primaryColor }} />
                <span className="absolute bottom-3 left-1/2 h-2 w-20 -translate-x-1/2 rounded-full" style={{ backgroundColor: template.accentColor }} />
                {selected ? <span className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-aubergine text-white"><Check size={15} /></span> : null}
              </span>
              <span className="mt-3 block font-semibold text-charcoal">{template.label}</span><span className="mt-1 block min-h-10 text-sm leading-5 text-ash">{template.description}</span>
            </button>;
          })}
        </div>
      </section> : null}

      {stage === 3 ? <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(300px,.78fr)]">
        <section className="min-w-0 space-y-5 rounded-2xl border border-[var(--okado-border-subtle)] bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.12em] text-aubergine">Étape 3 · {dimensions.label} · {selectedTemplate.label}</p><h2 className="mt-1 text-xl font-semibold text-charcoal">Ajustez votre composition</h2><p className="mt-1 text-sm text-ash">Les modifications s’appliquent uniquement à ce format.</p></div><button type="button" className={secondaryClass} onClick={() => setStage(2)}><ArrowLeft size={16} aria-hidden="true" /> Modèles</button></div>

          <fieldset className="space-y-4 rounded-xl border border-[var(--okado-border-subtle)] p-4"><legend className="px-1 text-sm font-semibold text-charcoal"><span className="inline-flex items-center gap-2"><Sparkles size={16} className="text-aubergine" aria-hidden="true" /> Couleurs et style</span></legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {([["backgroundColor", "Fond"], ["primaryColor", "Couleur principale"], ["accentColor", "Accent"]] as const).map(([field, label]) => <label key={field} className="min-w-0 text-sm font-medium text-charcoal">{label}<span className="mt-1.5 flex h-11 items-center gap-2 rounded-xl border border-[var(--okado-border-control)] p-1.5"><input type="color" aria-label={label} value={settings[field]} onChange={(event) => updateSettings({ [field]: event.target.value })} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0" /><span className="text-xs uppercase text-ash">{settings[field]}</span></span></label>)}
            </div>
            <label className="block text-sm font-medium text-charcoal"><span className="inline-flex items-center gap-2"><Type size={16} className="text-aubergine" aria-hidden="true" /> Typographie</span><select className={fieldClass} value={settings.fontFamily} onChange={(event) => updateSettings({ fontFamily: event.target.value as VisualSupportSettings["fontFamily"] })}><option value="sans">Sans serif · moderne</option><option value="serif">Sérif · éditoriale</option><option value="display">Condensée · impact</option></select></label>
          </fieldset>

          <fieldset className="space-y-3 rounded-xl border border-[var(--okado-border-subtle)] p-4"><legend className="px-1 text-sm font-semibold text-charcoal">Logo</legend>
            <label className="block text-sm font-medium text-charcoal">Affichage du logo<select className={fieldClass} value={settings.logoMode} onChange={(event) => updateSettings({ logoMode: event.target.value as VisualSupportSettings["logoMode"] })}><option value="none">Sans logo</option><option value="text">Nom de l’établissement</option><option value="image" disabled={!campaign.logoUrl}>Logo image du jeu</option></select></label>
            {settings.logoMode === "text" ? <label className="block text-sm font-medium text-charcoal">Texte du logo<input className={fieldClass} maxLength={80} value={settings.logoText} onChange={(event) => updateSettings({ logoText: event.target.value })} /></label> : null}
            {logoMessage ? <p role="status" className="text-sm text-[var(--okado-status-danger-text)]">{logoMessage}</p> : null}
          </fieldset>

          <fieldset className="space-y-3 rounded-xl border border-[var(--okado-border-subtle)] p-4"><legend className="px-1 text-sm font-semibold text-charcoal">Textes</legend>
            <label className="block text-sm font-medium text-charcoal">Titre<input className={fieldClass} maxLength={100} value={settings.headline} onChange={(event) => updateSettings({ headline: event.target.value })} /></label>
            <label className="block text-sm font-medium text-charcoal">Texte secondaire<textarea className={`${fieldClass} min-h-20 resize-y`} maxLength={180} value={settings.subtitle} onChange={(event) => updateSettings({ subtitle: event.target.value })} /></label>
            <label className="block text-sm font-medium text-charcoal">Appel à l’action<input className={fieldClass} maxLength={42} value={settings.ctaText} onChange={(event) => updateSettings({ ctaText: event.target.value })} /></label>
          </fieldset>

          <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--okado-border-subtle)] px-4 py-3 text-sm font-medium text-charcoal"><span className="flex items-center gap-2"><QrCode size={18} className="text-aubergine" aria-hidden="true" /> Inclure le QR code de diffusion</span><input type="checkbox" checked={settings.showQr} onChange={(event) => updateSettings({ showQr: event.target.checked })} className="size-5 accent-aubergine" /></label>

          {saveMessage ? <p role={saveMessage.kind === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${saveMessage.kind === "error" ? "bg-[#fff1f0] text-[var(--okado-status-danger-text)]" : "bg-[#ecf8f0] text-[#166239]"}`}>{saveMessage.text}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--okado-border-subtle)] pt-4"><span className="text-sm text-ash">{isDirty ? "Modifications non enregistrées" : "Personnalisation enregistrée"}</span><button type="button" className={actionClass} onClick={() => void saveSettings()} disabled={!isDirty || isSaving}>{isSaving ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}{isSaving ? "Enregistrement…" : "Enregistrer"}</button></div>
        </section>

        <aside className="min-w-0 rounded-2xl border border-[var(--okado-border-subtle)] bg-[#f8f4fa] p-4 shadow-sm sm:p-5 xl:sticky xl:top-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.12em] text-aubergine">Aperçu en direct</p><h2 className="mt-1 font-semibold text-charcoal">{dimensions.label} · {dimensions.width} × {dimensions.height}</h2><p className="mt-1 flex items-center gap-1.5 text-xs text-ash"><span className="size-2 rounded-full bg-[#2c9b5b]" />{campaign.gameType === "wheel" ? "Roue" : "Ticket à gratter"} · le jeu reste inchangé</p></div><button type="button" className={secondaryClass} onClick={downloadPng} disabled={!previewIsCurrent}><Download size={16} aria-hidden="true" /> PNG</button></div>
          <div className="mt-4 flex min-h-[360px] items-center justify-center overflow-hidden rounded-2xl border border-white bg-[#ebe3ef] p-3 sm:min-h-[480px] xl:min-h-[560px]">
            <div className="relative max-h-[560px] w-full max-w-[330px] overflow-hidden rounded-lg bg-white shadow-xl" style={{ aspectRatio: `${dimensions.width} / ${dimensions.height}` }}>
              {previewIsCurrent && preview ? <Image src={preview.url} alt={`Prévisualisation du support ${dimensions.label}`} fill unoptimized className="object-contain" data-testid="visual-support-preview" /> : <div className="absolute inset-0 flex items-center justify-center p-5 text-center text-sm text-ash" role={renderMessage ? "alert" : "status"}>{renderMessage ?? "Préparation de l’aperçu…"}</div>}
            </div>
          </div>
          <button type="button" className={`${actionClass} mt-4 w-full`} onClick={downloadPng} disabled={!previewIsCurrent}><Download size={17} aria-hidden="true" /> Télécharger le PNG</button>
          <p className="mt-3 text-center text-xs leading-5 text-ash">Fichier 1080 × {dimensions.height} px · le QR code renvoie vers la page du jeu.</p>
        </aside>
      </div> : null}
    </div>
  );
}
