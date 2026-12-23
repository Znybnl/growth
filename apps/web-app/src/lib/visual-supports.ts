import type {
  CampaignVisualSupports,
  VisualSupportFormat,
  VisualSupportSettings,
  VisualSupportTemplateId,
} from "@/lib/types";

export const VISUAL_SUPPORT_FORMATS = {
  portrait: { label: "Portrait", detail: "PLV portrait", width: 1024, height: 1453, assetPath: "/visual-supports/plv-personnalisable.svg" },
  square: { label: "Carré", detail: "PLV carrée", width: 1024, height: 1024, assetPath: "/visual-supports/plv-carre.svg" },
} as const;

export type VisualSupportTemplate = {
  id: VisualSupportTemplateId;
  label: string;
  assetPath: string;
  maxHeadlineLines: number;
  maxHeadlineCharacters: number;
  maxHeadlineTotalCharacters?: number;
  autoWrapHeadline?: boolean;
  defaultHeadline: string;
  showPrizeLabels: boolean;
  defaultPrimaryColor: string;
  defaultSecondaryColor: string;
  usesSecondaryColor: boolean;
  supportsImageCustomization: boolean;
  defaultImagePath?: string;
};

export const VISUAL_SUPPORT_TEMPLATES: Record<VisualSupportFormat, readonly VisualSupportTemplate[]> = {
  portrait: [
    {
      id: "plv-personnalisable",
      label: "PLV portrait personnalisable",
      assetPath: VISUAL_SUPPORT_FORMATS.portrait.assetPath,
      maxHeadlineLines: 4,
      maxHeadlineCharacters: 12,
      maxHeadlineTotalCharacters: 150,
      autoWrapHeadline: true,
      defaultHeadline: "JOUEZ POUR\nGAGNER DES\nGOODIES",
      showPrizeLabels: true,
      defaultPrimaryColor: "#0401AD",
      defaultSecondaryColor: "#000000",
      usesSecondaryColor: false,
      supportsImageCustomization: false,
    },
    {
      id: "flyer-poke-graisse-700",
      label: "Flyer Poké",
      assetPath: "/visual-supports/flyer-poke-graisse-700.svg",
      maxHeadlineLines: 2,
      maxHeadlineCharacters: 16,
      maxHeadlineTotalCharacters: 50,
      autoWrapHeadline: true,
      defaultHeadline: "GAGNEZ VOTRE\nPIZZA",
      showPrizeLabels: false,
      defaultPrimaryColor: "#0401AD",
      defaultSecondaryColor: "#FFFFFF",
      usesSecondaryColor: true,
      supportsImageCustomization: true,
      defaultImagePath: "/visual-supports/pizza-flyer.webp",
    },
    {
      id: "flyer-repas-okado-g700-assombri",
      label: "Flyer repas",
      assetPath: "/visual-supports/flyer-repas-okado-g700-assombri.svg",
      maxHeadlineLines: 2,
      maxHeadlineCharacters: 12,
      maxHeadlineTotalCharacters: 50,
      autoWrapHeadline: true,
      defaultHeadline: "GAGNEZ DES\nCADEAUX",
      showPrizeLabels: false,
      defaultPrimaryColor: "#0401AD",
      defaultSecondaryColor: "#000000",
      usesSecondaryColor: false,
      supportsImageCustomization: true,
      defaultImagePath: "/visual-supports/flyer-repas-okado-header.webp",
    },
    {
      id: "affiche-cadeau-v9",
      label: "Affiche cadeau",
      assetPath: "/visual-supports/affiche-cadeau-v9.svg",
      maxHeadlineLines: 4,
      maxHeadlineCharacters: 15,
      maxHeadlineTotalCharacters: 60,
      autoWrapHeadline: true,
      defaultHeadline: "JOUEZ POUR GAGNER UNE SURPRISE",
      showPrizeLabels: false,
      defaultPrimaryColor: "#143F3C",
      defaultSecondaryColor: "#FFFFFF",
      usesSecondaryColor: false,
      supportsImageCustomization: false,
    },
    ...([
      ["affiche-botanique", "Botanique", "#405237"],
      ["affiche-elegance", "Élégance", "#806047"],
    ] as const).map(([id, label, defaultPrimaryColor]) => ({
      id, label, assetPath: `/visual-supports/${id}.svg`,
      maxHeadlineLines: id === "affiche-botanique" ? 4 : 3, maxHeadlineCharacters: 20,
      maxHeadlineTotalCharacters: id === "affiche-botanique" ? 80 : 60, autoWrapHeadline: true,
      defaultHeadline: id === "affiche-botanique" ? "JOUEZ POUR GAGNER UNE SURPRISE" : "SCANNEZ, JOUEZ, RÉCUPÉREZ VOTRE CADEAU !",
      showPrizeLabels: false, defaultPrimaryColor,
      defaultSecondaryColor: "#FFFFFF", usesSecondaryColor: false,
      supportsImageCustomization: false,
    })),
    {
      id: "affiche-jeu-ticket", label: "Affiche jeu ticket",
      assetPath: "/visual-supports/affiche-jeu-ticket.svg",
      maxHeadlineLines: 2, maxHeadlineCharacters: 34,
      defaultHeadline: "TIRAGE IMMÉDIAT · REPAS OFFERT,\nGOODIES & SURPRISES",
      showPrizeLabels: false, defaultPrimaryColor: "#10243B",
      defaultSecondaryColor: "#D5FA40", usesSecondaryColor: true,
      supportsImageCustomization: false,
    },
    {
      id: "affiche-basique", label: "Affiche basique",
      assetPath: "/visual-supports/affiche-basique.svg",
      maxHeadlineLines: 4, maxHeadlineCharacters: 20, maxHeadlineTotalCharacters: 150,
      autoWrapHeadline: true,
      defaultHeadline: "JOUEZ POUR GAGNER UNE SURPRISE",
      showPrizeLabels: false, defaultPrimaryColor: "#000000",
      defaultSecondaryColor: "#FFFFFF", usesSecondaryColor: false,
      supportsImageCustomization: false,
    },
  ],
  square: [
    {
      id: "plv-personnalisable",
      label: "PLV carrée personnalisable",
      assetPath: VISUAL_SUPPORT_FORMATS.square.assetPath,
      maxHeadlineLines: 4,
      maxHeadlineCharacters: 12,
      maxHeadlineTotalCharacters: 150,
      autoWrapHeadline: true,
      defaultHeadline: "JOUEZ POUR\nGAGNER DES\nGOODIES",
      showPrizeLabels: true,
      defaultPrimaryColor: "#0401AD",
      defaultSecondaryColor: "#000000",
      usesSecondaryColor: false,
      supportsImageCustomization: false,
    },
    {
      id: "flyer-poke-carre-v2",
      label: "Flyer Poké carré",
      assetPath: "/visual-supports/flyer-poke-carre-v2.svg",
      maxHeadlineLines: 2,
      maxHeadlineCharacters: 16,
      defaultHeadline: "GAGNEZ VOTRE\nPIZZA",
      showPrizeLabels: false,
      defaultPrimaryColor: "#0401AD",
      defaultSecondaryColor: "#FFFFFF",
      usesSecondaryColor: true,
      supportsImageCustomization: true,
      defaultImagePath: "/visual-supports/pizza-flyer.webp",
    },
  ],
};

const DEFAULT_MAX_HEADLINE_LINE_LENGTH = 12;
const MAX_LABEL_LINES = 2;
const MAX_LABEL_LINE_LENGTH = 14;
const LEGACY_PLV_PRIMARY_COLOR = "#29628F";

export function createDefaultVisualSupportSettings(
  format: VisualSupportFormat = "portrait",
  templateId: VisualSupportTemplateId = VISUAL_SUPPORT_TEMPLATES[format][0].id,
): VisualSupportSettings {
  const template = VISUAL_SUPPORT_TEMPLATES[format].find((item) => item.id === templateId)
    ?? VISUAL_SUPPORT_TEMPLATES[format][0];
  return {
    templateId: template.id,
    primaryColor: template.defaultPrimaryColor,
    templateColors: { [template.id]: template.defaultPrimaryColor },
    templateSecondaryColors: { [template.id]: template.defaultSecondaryColor },
    templateHeadlines: { [template.id]: template.defaultHeadline },
    templateImageUrls: {},
    secondaryColor: template.defaultSecondaryColor,
    backgroundImageUrl: "",
    headline: template.defaultHeadline,
    bubbleText: "De jolis\ncadeaux\nà gagner !",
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

export function wrapVisualSupportHeadline(
  value: string,
  format: VisualSupportFormat,
  templateId?: VisualSupportTemplateId,
  editorialFontSize?: number,
) {
  if (templateId === "flyer-poke-graisse-700" || templateId === "flyer-repas-okado-g700-assombri") {
    const paragraphs = value.replaceAll("\r", "").split("\n").map(line => line.trim().toLocaleUpperCase("fr-FR")).filter(Boolean);
    if (paragraphs.length !== 1) return paragraphs;
    const line = paragraphs[0];
    if (!line || line.length <= (templateId === "flyer-poke-graisse-700" ? 16 : 12)) return paragraphs;
    const spaces = [...line.matchAll(/\s+/g)].map(match => match.index!);
    if (!spaces.length) return [line];
    const split = spaces.reduce((best, index) => Math.abs(index - line.length / 2) < Math.abs(best - line.length / 2) ? index : best);
    return [line.slice(0, split).trim(), line.slice(split).trim()];
  }
  const isEditorialPoster = templateId === "affiche-botanique" || templateId === "affiche-elegance";
  const isBasicPoster = templateId === "affiche-basique";
  const isGiftPoster = templateId === "affiche-cadeau-v9" || isEditorialPoster;
  const fontSize = isEditorialPoster ? editorialFontSize ?? getEditorialHeadlineFontSize(value, format, templateId) : isBasicPoster ? 100 : isGiftPoster ? 92 : format === "square" ? 96 : 125;
  const letterSpacing = templateId === "plv-personnalisable" ? 0 : -2;
  const maxWidth = isEditorialPoster ? 560 : isBasicPoster ? 694 : isGiftPoster ? 690 : VISUAL_SUPPORT_FORMATS[format].width * 0.95;
  const glyphWidths: Record<string, number> = {
    A: 0.667, B: 0.667, C: 0.722, D: 0.722, E: 0.611, F: 0.556, G: 0.778,
    H: 0.722, I: 0.278, J: 0.5, K: 0.667, L: 0.556, M: 0.833, N: 0.722,
    O: 0.778, P: 0.611, Q: 0.778, R: 0.667, S: 0.556, T: 0.611, U: 0.722,
    V: 0.667, W: 0.944, X: 0.667, Y: 0.667, Z: 0.611, " ": 0.278,
    À: 0.667, Â: 0.667, Ä: 0.667, Ç: 0.667, È: 0.611, É: 0.611, Ê: 0.611,
    Ë: 0.611, Î: 0.278, Ï: 0.278, Ô: 0.778, Ö: 0.778, Ù: 0.722, Û: 0.722,
    Ü: 0.722, Ÿ: 0.667, "'": 0.278, "’": 0.278, "-": 0.333, ".": 0.278,
    ",": 0.278, "!": 0.333, "?": 0.611, ":": 0.278, ";": 0.278,
    "0": 0.556, "1": 0.556, "2": 0.556, "3": 0.556, "4": 0.556, "5": 0.556,
    "6": 0.556, "7": 0.556, "8": 0.556, "9": 0.556,
  };
  const estimatedWidth = (text: string) => {
    const characters = Array.from(text);
    if (isBasicPoster) return characters.length * fontSize * 0.38;
    if (isGiftPoster) return characters.length * fontSize * 0.49;
    const glyphWidth = characters.reduce((width, character) => width + (glyphWidths[character] ?? 0.722), 0);
    return glyphWidth * fontSize + Math.max(0, characters.length - 1) * letterSpacing;
  };
  const wrapped: string[] = [];

  for (const paragraph of value.replaceAll("\r", "").split("\n")) {
    const words = paragraph.trim().toLocaleUpperCase("fr-FR").split(/\s+/).filter(Boolean);
    let line = "";
    for (const word of words) {
      if (estimatedWidth(word) > maxWidth) {
        if (line) wrapped.push(line);
        line = "";
        let segment = "";
        for (const character of word) {
          if (segment && estimatedWidth(segment + character) > maxWidth) {
            wrapped.push(segment);
            segment = character;
          } else {
            segment += character;
          }
        }
        line = segment;
      } else if (line && estimatedWidth(`${line} ${word}`) > maxWidth) {
        wrapped.push(line);
        line = word;
      } else {
        line = line ? `${line} ${word}` : word;
      }
    }
    if (line) wrapped.push(line);
  }

  return wrapped;
}

/** Enlarge the default title while keeping previously saved longer titles visible. */
export function getEditorialHeadlineFontSize(value: string, format: VisualSupportFormat, templateId: VisualSupportTemplateId) {
  for (let size = 72; size > 40; size -= 2) {
    if (wrapVisualSupportHeadline(value, format, templateId, size).length <= (templateId === "affiche-botanique" ? 4 : 3)) return size;
  }
  return 40;
}

function normalizeHeadline(
  value: unknown,
  template: VisualSupportTemplate | undefined,
  format: VisualSupportFormat,
  required = false,
) {
  if (!template?.autoWrapHeadline) {
    return normalizeTextLines(
      value,
      template?.maxHeadlineLines ?? 0,
      template?.maxHeadlineCharacters ?? DEFAULT_MAX_HEADLINE_LINE_LENGTH,
      required,
    );
  }
  if (typeof value !== "string") return null;

  const lines = value.replaceAll("\r", "").split("\n").map((line) => line.trim()).filter(Boolean);
  const normalized = lines.join("\n");
  const characterCount = lines.reduce((total, line) => total + line.length, 0);
  if (
    lines.length > template.maxHeadlineLines ||
    characterCount > (template.maxHeadlineTotalCharacters ?? template.maxHeadlineLines * template.maxHeadlineCharacters) ||
    (template.id !== "plv-personnalisable" && template.id !== "affiche-basique" && wrapVisualSupportHeadline(normalized, format, template.id).length > template.maxHeadlineLines) ||
    (required && !normalized)
  ) {
    return null;
  }
  return normalized;
}

export function normalizeVisualSupportSettings(
  value: unknown,
  format: VisualSupportFormat = "portrait",
): VisualSupportSettings | null {
  if (!isRecord(value)) return null;

  const template = VISUAL_SUPPORT_TEMPLATES[format].find((item) => item.id === value.templateId);
  const isColor = (candidate: unknown): candidate is string =>
    typeof candidate === "string" && /^#[\da-f]{6}$/i.test(candidate);
  const normalizeImageUrl = (candidate: unknown) => {
    if (candidate === undefined || candidate === "") return "";
    if (typeof candidate !== "string" || candidate.length > 2048) return null;
    try {
      const url = new URL(candidate);
      return url.protocol === "https:" && !url.username && !url.password ? candidate : null;
    } catch {
      return null;
    }
  };
  const headline = normalizeHeadline(value.headline, template, format, true);
  const secondaryColor = value.secondaryColor === undefined
    ? template?.defaultSecondaryColor ?? null
    : isColor(value.secondaryColor) ? value.secondaryColor.toUpperCase() : null;
  const legacyBackgroundImageUrl = normalizeImageUrl(value.backgroundImageUrl);
  const leftLabel = normalizeTextLines(value.leftLabel, MAX_LABEL_LINES, MAX_LABEL_LINE_LENGTH);
  const rightLabel = normalizeTextLines(value.rightLabel, MAX_LABEL_LINES, MAX_LABEL_LINE_LENGTH);
  const bottomLabel = normalizeTextLines(value.bottomLabel, MAX_LABEL_LINES, MAX_LABEL_LINE_LENGTH);
  const bubbleText = normalizeTextLines(value.bubbleText ?? "De jolis\ncadeaux\nà gagner !", 3, 18);

  if (
    !template ||
    !isColor(value.primaryColor) ||
    secondaryColor === null ||
    legacyBackgroundImageUrl === null ||
    headline === null ||
    leftLabel === null ||
    rightLabel === null ||
    bottomLabel === null
    || bubbleText === null
  ) {
    return null;
  }

  const rawPrimaryColor = value.primaryColor.toUpperCase();
  const primaryColor = template.id === "plv-personnalisable" && rawPrimaryColor === LEGACY_PLV_PRIMARY_COLOR
    ? template.defaultPrimaryColor
    : rawPrimaryColor;
  const templateColors: Partial<Record<VisualSupportTemplateId, string>> = {};
  if (isRecord(value.templateColors)) {
    for (const availableTemplate of VISUAL_SUPPORT_TEMPLATES[format]) {
      const color = value.templateColors[availableTemplate.id];
      if (isColor(color)) {
        const normalizedColor = color.toUpperCase();
        templateColors[availableTemplate.id] = availableTemplate.id === "plv-personnalisable" && normalizedColor === LEGACY_PLV_PRIMARY_COLOR
          ? availableTemplate.defaultPrimaryColor
          : normalizedColor;
      }
    }
  }
  // The active color is authoritative for older saved settings and keeps this
  // template's color independent from the other templates in the same format.
  templateColors[template.id] = primaryColor;

  const templateSecondaryColors: Partial<Record<VisualSupportTemplateId, string>> = {};
  if (isRecord(value.templateSecondaryColors)) {
    for (const availableTemplate of VISUAL_SUPPORT_TEMPLATES[format]) {
      const color = value.templateSecondaryColors[availableTemplate.id];
      if (isColor(color)) templateSecondaryColors[availableTemplate.id] = color.toUpperCase();
    }
  }
  templateSecondaryColors[template.id] = secondaryColor;

  const templateHeadlines: Partial<Record<VisualSupportTemplateId, string>> = {};
  if (isRecord(value.templateHeadlines)) {
    for (const availableTemplate of VISUAL_SUPPORT_TEMPLATES[format]) {
      const savedHeadline = normalizeHeadline(value.templateHeadlines[availableTemplate.id], availableTemplate, format);
      if (savedHeadline !== null) templateHeadlines[availableTemplate.id] = savedHeadline;
    }
  }
  templateHeadlines[template.id] = headline;

  const templateImageUrls: Partial<Record<VisualSupportTemplateId, string>> = {};
  if (isRecord(value.templateImageUrls)) {
    for (const availableTemplate of VISUAL_SUPPORT_TEMPLATES[format]) {
      const imageUrl = normalizeImageUrl(value.templateImageUrls[availableTemplate.id]);
      if (imageUrl === null) return null;
      if (imageUrl !== "") templateImageUrls[availableTemplate.id] = imageUrl;
    }
  }
  const legacyImageTemplate = format === "portrait" ? "flyer-poke-graisse-700" : "flyer-poke-carre-v2";
  if (legacyBackgroundImageUrl && !templateImageUrls[legacyImageTemplate]) {
    templateImageUrls[legacyImageTemplate] = legacyBackgroundImageUrl;
  }
  const backgroundImageUrl = template.supportsImageCustomization
    ? templateImageUrls[template.id] ?? ""
    : "";
  if (template.supportsImageCustomization && backgroundImageUrl) {
    templateImageUrls[template.id] = backgroundImageUrl;
  }

  return {
    templateId: template.id,
    primaryColor,
    templateColors,
    templateSecondaryColors,
    templateHeadlines,
    templateImageUrls,
    secondaryColor,
    backgroundImageUrl,
    headline,
    bubbleText,
    leftLabel,
    rightLabel,
    bottomLabel,
  };
}

export function normalizeCampaignVisualSupports(value: unknown): CampaignVisualSupports {
  if (!isRecord(value)) return {};
  const result: CampaignVisualSupports = {};
  for (const format of Object.keys(VISUAL_SUPPORT_FORMATS) as Array<keyof typeof VISUAL_SUPPORT_FORMATS>) {
    const settings = normalizeVisualSupportSettings(value[format], format);
    if (settings) result[format] = settings;
  }
  return result;
}
