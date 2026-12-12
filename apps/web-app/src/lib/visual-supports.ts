import type {
  CampaignVisualSupports,
  VisualSupportSettings,
  VisualSupportTemplateId,
} from "@/lib/types";

export const VISUAL_SUPPORT_FORMATS = {
  portrait: { label: "Portrait", detail: "PLV portrait", width: 1024, height: 1453, assetPath: "/visual-supports/plv-personnalisable.svg" },
  square: { label: "Carré", detail: "PLV carrée", width: 1024, height: 1024, assetPath: "/visual-supports/plv-carre.svg" },
} as const;

export const VISUAL_SUPPORT_TEMPLATES: Record<keyof typeof VISUAL_SUPPORT_FORMATS, {
  id: VisualSupportTemplateId;
  label: string;
  description: string;
}> = {
  portrait: {
    id: "plv-personnalisable",
    label: "PLV portrait personnalisable",
    description: "Le modèle portrait fourni, prêt à afficher en boutique.",
  },
  square: {
    id: "plv-personnalisable",
    label: "PLV carrée personnalisable",
    description: "Le modèle carré fourni, prêt à afficher en boutique.",
  },
};

const MAX_HEADLINE_LINES = 3;
const MAX_HEADLINE_LINE_LENGTH = 12;
const MAX_LABEL_LINES = 2;
const MAX_LABEL_LINE_LENGTH = 14;

export function createDefaultVisualSupportSettings(): VisualSupportSettings {
  return {
    templateId: "plv-personnalisable",
    primaryColor: "#29628F",
    headline: "JOUEZ POUR\nGAGNER DES\nGOODIES",
    leftLabel: "TOTEBAGS",
    rightLabel: "BATTERIE\nEXTERNE",
    bottomLabel: "ET PLEIN DE\nSURPRISES",
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeTextLines(
  value: unknown,
  maxLines: number,
  maxCharacters: number,
  required = false,
): string | null {
  if (typeof value !== "string") return null;
  const lines = value.replaceAll("\r", "").split("\n").map((line) => line.trim());
  if (lines.length > maxLines || lines.some((line) => line.length > maxCharacters)) return null;
  const normalized = lines.filter(Boolean).join("\n");
  if (required && !normalized) return null;
  return normalized;
}

export function normalizeVisualSupportSettings(value: unknown): VisualSupportSettings | null {
  if (!isRecord(value)) return null;

  const isColor = (candidate: unknown): candidate is string =>
    typeof candidate === "string" && /^#[\da-f]{6}$/i.test(candidate);
  const headline = normalizeTextLines(value.headline, MAX_HEADLINE_LINES, MAX_HEADLINE_LINE_LENGTH, true);
  const leftLabel = normalizeTextLines(value.leftLabel, 1, MAX_LABEL_LINE_LENGTH);
  const rightLabel = normalizeTextLines(value.rightLabel, MAX_LABEL_LINES, MAX_LABEL_LINE_LENGTH);
  const bottomLabel = normalizeTextLines(value.bottomLabel, MAX_LABEL_LINES, MAX_LABEL_LINE_LENGTH);

  if (
    value.templateId !== "plv-personnalisable" ||
    !isColor(value.primaryColor) ||
    headline === null ||
    leftLabel === null ||
    rightLabel === null ||
    bottomLabel === null
  ) {
    return null;
  }

  return {
    templateId: value.templateId,
    primaryColor: value.primaryColor.toUpperCase(),
    headline,
    leftLabel,
    rightLabel,
    bottomLabel,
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
