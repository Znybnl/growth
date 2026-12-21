import { BEAUTY_WHEEL_THEMES } from "@/lib/beauty-wheel-themes";
import { BEAUTY_SCRATCH_TEMPLATES } from "@/lib/beauty-scratch-templates";
import { CHRISTMAS_WHEEL_THEMES } from "@/lib/christmas-wheel-themes";
import { CHRISTMAS_SCRATCH_TEMPLATES, christmasScratchTemplate } from "@/lib/christmas-scratch-templates";
import { HALLOWEEN_SCRATCH_TEMPLATE } from "@/lib/halloween-scratch-template";
import { TRAVEL_WHEEL_THEMES } from "@/lib/travel-wheel-themes";
import { TRAVEL_SCRATCH_THEMES } from "@/lib/travel-scratch-themes";
import { isHiddenScratchTemplate } from "@/lib/beauty-scratch-templates";
import type { GamePageTemplateId, GameType } from "@/lib/types";

export type TemplateGalleryCategory = "signature" | "beauty" | "general" | "seasonal" | "thematic";

export const TEMPLATE_GALLERY_CATEGORIES: ReadonlyArray<{ id: TemplateGalleryCategory; label: string }> = [
  { id: "signature", label: "Signature" },
  { id: "beauty", label: "Beauté" },
  { id: "general", label: "Généralistes" },
  { id: "seasonal", label: "Saisonniers" },
  { id: "thematic", label: "Thématiques" },
];

export type TemplateGalleryOption = {
  id: GamePageTemplateId;
  label: string;
  description: string;
  category: TemplateGalleryCategory;
};

const SIGNATURE_TEMPLATE_IDS = new Set<GamePageTemplateId>([
  "restaurant-pop",
  "signature-glossy",
  "rose-institut",
  "beauty-scratch-noir-or",
]);

const THEMATIC_TEMPLATE_IDS = new Set<GamePageTemplateId>([
  "cosmic-orbit",
  "sunburst-festival",
  "scratch-confetti",
  "scratch-sunburst",
]);

export function templateGalleryCategory(templateId: GamePageTemplateId): TemplateGalleryCategory {
  if (templateId.includes("christmas") || templateId.includes("halloween")) return "seasonal";
  if (SIGNATURE_TEMPLATE_IDS.has(templateId)) return "signature";
  if (templateId.startsWith("beauty-")) return "beauty";
  if (templateId.startsWith("travel-") || THEMATIC_TEMPLATE_IDS.has(templateId)) return "thematic";
  return "general";
}

const WHEEL_GENERAL_TEMPLATES: ReadonlyArray<Omit<TemplateGalleryOption, "category">> = [
  { id: "halloween-gold", label: "Halloween doré", description: "Roses noires et dorures. Décor et palette fixes." },
  { id: "cocorico-wheel", label: "Moderne", description: "Une roue bleue et blanche avec des cadeaux et un message très visible." },
  { id: "cocorico-duo-wheel", label: "Bicolore", description: "Une roue bleue et jaune avec des cadeaux." },
  { id: "rose-institut", label: "Signature Éclat", description: "Une roue lumineuse et personnalisable." },
  { id: "classic", label: "Dynamique", description: "Un fond rayonnant et une grande roue spectaculaire." },
  { id: "restaurant-pop", label: "Signature", description: "Une roue flat épurée avec une bordure et des séparateurs épais." },
  { id: "signature-glossy", label: "Signature Glossy", description: "La finition lumineuse et en relief du modèle Glossy." },
];

const SCRATCH_GENERAL_TEMPLATES: ReadonlyArray<Omit<TemplateGalleryOption, "category">> = [
  { id: "scratch-nude-classic", label: "Nude", description: "Un fond doux et neutre, personnalisable avec votre image." },
  { id: "scratch-vault", label: "Coffre néon", description: "Un univers nocturne avec une illustration de coffre-fort." },
  { id: "scratch-coral", label: "Corail", description: "Une carte claire et chaleureuse, inspirée des tickets cadeaux." },
  { id: "scratch-lilac", label: "Cadeau lilas", description: "Un univers lilas doux, avec un cadeau clair et contrasté." },
];

function withCategory(option: Omit<TemplateGalleryOption, "category">): TemplateGalleryOption {
  return { ...option, category: templateGalleryCategory(option.id) };
}

function wheelGeneralTemplates(): Omit<TemplateGalleryOption, "category">[] {
  return [
    ...CHRISTMAS_WHEEL_THEMES.map(({ id, name, description }) => ({ id, label: name, description })),
    ...WHEEL_GENERAL_TEMPLATES,
  ];
}

function scratchSeasonalTemplates(): Omit<TemplateGalleryOption, "category">[] {
  return [
    { id: HALLOWEEN_SCRATCH_TEMPLATE.id, label: HALLOWEEN_SCRATCH_TEMPLATE.name, description: HALLOWEEN_SCRATCH_TEMPLATE.description },
    ...CHRISTMAS_SCRATCH_TEMPLATES.map((template) => {
      const theme = christmasScratchTemplate(template.id)!;
      return { id: template.id, label: theme.name, description: theme.description };
    }),
  ];
}

function scratchGeneralTemplates(): Omit<TemplateGalleryOption, "category">[] {
  return [
    ...scratchSeasonalTemplates(),
    ...SCRATCH_GENERAL_TEMPLATES,
  ];
}

/**
 * Returns the same models already offered by the guided wizard, retaining its
 * per-industry and per-mechanic availability rules while removing duplicate IDs.
 */
export function getTemplateGalleryOptions(gameType: GameType, industry?: string | null): TemplateGalleryOption[] {
  const isBeauty = (industry ?? "").trim().toLocaleLowerCase("fr") === "beauté";
  const isTravel = industry === "Agences de voyage";
  const isFlorist = (industry ?? "").trim().toLocaleLowerCase("fr") === "fleuriste";
  const specialized: Omit<TemplateGalleryOption, "category">[] = gameType === "wheel"
    ? isBeauty
      ? [
          ...BEAUTY_WHEEL_THEMES.map(({ id, name, tagline }) => ({ id, label: name, description: tagline })),
          { id: "christmas-rose", label: "Noël rose poudré", description: "Boules roses et douceur nacrée." },
          { id: "rose-institut", label: "Signature Éclat", description: "Lumineux et personnalisable." },
          { id: "travel-sunset-drive", label: "Sunset Drive", description: "Promenade au soleil couchant et roue corail." },
        ]
      : isTravel
        ? TRAVEL_WHEEL_THEMES.map(({ id, name, description }) => ({ id, label: name, description }))
        : [
            ...(isFlorist ? BEAUTY_WHEEL_THEMES.filter(({ id }) => id === "beauty-botanical").map(({ id, name, tagline }) => ({ id, label: name, description: tagline })) : []),
            { id: "travel-sunset-drive", label: "Sunset Drive", description: "Promenade au soleil couchant et roue corail." },
          ]
    : isBeauty
      ? [
          ...BEAUTY_SCRATCH_TEMPLATES.map(({ id, name, description }) => ({ id, label: name, description })),
          { id: "travel-scratch-sunset-drive", label: "Sunset Drive", description: "Promenade au soleil couchant et ticket corail." },
        ]
      : isTravel
        ? TRAVEL_SCRATCH_THEMES.map(({ id, name, description }) => ({ id, label: name, description }))
        : [{ id: "travel-scratch-sunset-drive", label: "Sunset Drive", description: "Promenade au soleil couchant et ticket corail." }];

  const generic = gameType === "wheel" ? wheelGeneralTemplates() : scratchGeneralTemplates();
  const combined = [...specialized, ...generic];
  const available = new Map<GamePageTemplateId, TemplateGalleryOption>();

  for (const option of combined) {
    if (gameType === "wheel" && (option.id === "cosmic-orbit" || option.id === "sunburst-festival")) continue;
    if (gameType === "scratch" && isHiddenScratchTemplate(option.id)) continue;
    if (isBeauty && (option.id === "christmas-rose" || option.id === "scratch-christmas-rose" || option.id === "rose-institut")) {
      // These remain available in the Beauty-specific gallery above.
      if (!specialized.some((candidate) => candidate.id === option.id)) continue;
    }
    if (!available.has(option.id)) available.set(option.id, withCategory(option));
  }

  return [...available.values()];
}
