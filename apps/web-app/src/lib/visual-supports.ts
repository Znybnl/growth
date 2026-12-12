import type {
  Campaign,
  CampaignVisualSupports,
  VisualSupportSettings,
  VisualSupportTemplateId,
} from "@/lib/types";

export const VISUAL_SUPPORT_FORMATS = {
  story: { label: "Story", detail: "Vertical · 9:16", width: 1080, height: 1920 },
  portrait: { label: "Portrait", detail: "Publication · 4:5", width: 1080, height: 1350 },
  square: { label: "Carré", detail: "Publication · 1:1", width: 1080, height: 1080 },
} as const;

export const VISUAL_SUPPORT_TEMPLATES: Array<{
  id: VisualSupportTemplateId;
  label: string;
  description: string;
  backgroundColor: string;
  primaryColor: string;
  accentColor: string;
}> = [
  {
    id: "signature",
    label: "Signature",
    description: "Ivoire chaleureux, vert profond et détails dorés.",
    backgroundColor: "#fff8ed",
    primaryColor: "#174b3a",
    accentColor: "#d2a449",
  },
  {
    id: "botanical",
    label: "Botanique",
    description: "Vert sauge, crème et motifs organiques.",
    backgroundColor: "#f0f3e9",
    primaryColor: "#314d3d",
    accentColor: "#899c73",
  },
  {
    id: "pop",
    label: "Pop",
    description: "Lavande lumineuse, prune et rose vif.",
    backgroundColor: "#f3eafa",
    primaryColor: "#5c286d",
    accentColor: "#e982a6",
  },
  {
    id: "minimal",
    label: "Minimal",
    description: "Fond clair, contraste net et touche corail.",
    backgroundColor: "#fbf8f2",
    primaryColor: "#26343a",
    accentColor: "#dc7652",
  },
];

const MAX_HEADLINE_LENGTH = 100;
const MAX_SUBTITLE_LENGTH = 180;
const MAX_CTA_LENGTH = 42;
const MAX_LOGO_TEXT_LENGTH = 80;

export function createDefaultVisualSupportSettings(
  campaign: Campaign,
  templateId: VisualSupportTemplateId = "signature",
): VisualSupportSettings {
  const template = VISUAL_SUPPORT_TEMPLATES.find((item) => item.id === templateId)
    ?? VISUAL_SUPPORT_TEMPLATES[0];

  return {
    templateId,
    backgroundColor: template.backgroundColor,
    primaryColor: template.primaryColor,
    accentColor: template.accentColor,
    fontFamily: "sans",
    logoMode: campaign.logoUrl ? "image" : campaign.logoText ? "text" : "none",
    logoText: campaign.logoText ?? "",
    headline: campaign.title,
    subtitle: campaign.subtitle,
    ctaText: "SCANNER POUR JOUER",
    showQr: true,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function normalizeVisualSupportSettings(value: unknown): VisualSupportSettings | null {
  if (!isRecord(value)) return null;

  const templateIds = VISUAL_SUPPORT_TEMPLATES.map((template) => template.id);
  const isColor = (candidate: unknown): candidate is string =>
    typeof candidate === "string" && /^#[\da-f]{6}$/i.test(candidate);
  const isText = (candidate: unknown, maximum: number, allowEmpty = true): candidate is string =>
    typeof candidate === "string" && candidate.length <= maximum && (allowEmpty || candidate.trim().length > 0);

  if (
    typeof value.templateId !== "string" || !templateIds.includes(value.templateId as VisualSupportTemplateId) ||
    !isColor(value.backgroundColor) || !isColor(value.primaryColor) || !isColor(value.accentColor) ||
    !["sans", "serif", "display"].includes(String(value.fontFamily)) ||
    !["none", "image", "text"].includes(String(value.logoMode)) ||
    !isText(value.logoText, MAX_LOGO_TEXT_LENGTH) ||
    !isText(value.headline, MAX_HEADLINE_LENGTH, false) ||
    !isText(value.subtitle, MAX_SUBTITLE_LENGTH) ||
    !isText(value.ctaText, MAX_CTA_LENGTH, false) ||
    typeof value.showQr !== "boolean"
  ) {
    return null;
  }

  return {
    templateId: value.templateId as VisualSupportTemplateId,
    backgroundColor: value.backgroundColor,
    primaryColor: value.primaryColor,
    accentColor: value.accentColor,
    fontFamily: value.fontFamily as VisualSupportSettings["fontFamily"],
    logoMode: value.logoMode as VisualSupportSettings["logoMode"],
    logoText: value.logoText,
    headline: value.headline.trim(),
    subtitle: value.subtitle.trim(),
    ctaText: value.ctaText.trim(),
    showQr: value.showQr,
  };
}

export function normalizeCampaignVisualSupports(value: unknown): CampaignVisualSupports {
  if (!isRecord(value)) return {};
  const result: CampaignVisualSupports = {};
  for (const format of Object.keys(VISUAL_SUPPORT_FORMATS) as Array<keyof typeof VISUAL_SUPPORT_FORMATS>) {
    const settings = normalizeVisualSupportSettings(value[format]);
    if (settings) result[format] = settings;
  }
  return result;
}
