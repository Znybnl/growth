import {
  ActionKind,
  ButtonSize,
  GameType,
  GoalType,
  LeadStatus,
  RewardEmailDeliveryStatus,
  TextAlign,
  TextFont,
} from "@/lib/types";
import { getPosterSubtitleFont } from "@/lib/poster-fonts";

export function formatPercent(value: number) {
  return `${value}%`;
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

export function goalLabel(goalType: GoalType | null) {
  switch (goalType) {
    case "lead_capture":
      return "Collecte email";
    case "review_prompt":
      return "Avis Google";
    case "social_follow":
      return "Social / trafic";
    default:
      return "Campagne";
  }
}

export function goalDescription(goalType: GoalType | null) {
  switch (goalType) {
    case "review_prompt":
      return "Drive-to-review conforme, sans bloquer le jeu.";
    case "social_follow":
      return "Visite du canal social puis participation.";
    case "lead_capture":
      return "E-mail et consentement collectés avant le jeu.";
    default:
      return "Campagne locale.";
  }
}

export function gameTypeLabel(gameType: GameType) {
  switch (gameType) {
    case "wheel":
      return "Roue de la fortune";
    case "scratch":
      return "Ticket à gratter";
    default:
      return "Jeu";
  }
}

export function leadStatusLabel(status: LeadStatus | null) {
  switch (status) {
    case null:
      return "";
    case "claimed":
      return "À retirer";
    case "redeemed":
      return "Retiré";
    case "expired":
      return "Expiré";
    case "lost":
      return "Perdu";
    default:
      return status;
  }
}

export function shortPrizeLabel(label: string) {
  const compact = label
    .replace("signature", "")
    .replace("offert", "")
    .replace(" du jour", "")
    .replace(" upgrade", "")
    .replace(" capsule", "")
    .trim();

  return compact.length > 16 ? `${compact.slice(0, 14)}...` : compact;
}

export function sluggy(label: string) {
  return label.toLowerCase().replaceAll(" ", "-");
}

export function actionKindLabel(kind: ActionKind) {
  switch (kind) {
    case "google":
      return "Google";
    case "instagram":
      return "Instagram";
    case "facebook":
      return "Facebook";
    case "tiktok":
      return "TikTok";
    case "tripadvisor":
      return "Tripadvisor";
    case "crm":
      return "Collecte email";
    default:
      return "Personnalisé";
  }
}

export function rewardEmailStatusLabel(status?: RewardEmailDeliveryStatus) {
  switch (status) {
    case "queued":
      return "En file";
    case "sent":
      return "Envoyé";
    case "delivered":
      return "Distribué";
    case "bounced":
      return "Bounce";
    case "complained":
      return "Plainte";
    case "suppressed":
      return "Bloqué";
    case "failed":
      return "Échec";
    default:
      return "Non envoyé";
  }
}

export function actionKindMonogram(kind: ActionKind) {
  switch (kind) {
    case "google":
      return "G";
    case "instagram":
      return "IG";
    case "facebook":
      return "f";
    case "tiktok":
      return "TT";
    case "tripadvisor":
      return "TA";
    case "crm":
      return "CRM";
    default:
      return "LIEN";
  }
}

export function actionKindAccent(kind: ActionKind) {
  switch (kind) {
    case "google":
      return { background: "#fef3c7", text: "#b45309" };
    case "instagram":
      return { background: "#fae8ff", text: "#a21caf" };
    case "facebook":
      return { background: "#dbeafe", text: "#1d4ed8" };
    case "tiktok":
      return { background: "#e5e7eb", text: "#111827" };
    case "tripadvisor":
      return { background: "#dcfce7", text: "#166534" };
    case "crm":
      return { background: "#ede9fe", text: "#6d28d9" };
    default:
      return { background: "#e2e8f0", text: "#334155" };
  }
}

export function actionKindCta(kind: ActionKind) {
  switch (kind) {
    case "google":
      return "Laisser un avis Google";
    case "instagram":
      return "Suivre sur Instagram";
    case "facebook":
      return "Ouvrir Facebook";
    case "tiktok":
      return "Ouvrir TikTok";
    case "tripadvisor":
      return "Laisser un avis Tripadvisor";
    case "crm":
      return "Partager mon e-mail";
    default:
      return "Ouvrir le lien";
  }
}

export function textAlignLabel(align: TextAlign) {
  switch (align) {
    case "left":
      return "Gauche";
    case "center":
      return "Centre";
    case "right":
      return "Droite";
    default:
      return "Centre";
  }
}

export function textFontLabel(font: TextFont) {
  switch (font) {
    case "roboto":
      return "Roboto";
    case "geogrotesque":
      return "Geogrotesque";
    case "comfortaa":
      return "Comfortaa";
    case "days-one":
      return "Days One";
    case "delius-unicase":
      return "Delius Unicase";
    case "lato":
      return "Lato";
    case "lobster":
      return "Lobster";
    case "pacifico":
      return "Pacifico";
    case "syncopate":
      return "Syncopate";
    case "anton":
      return "Anton";
    case "display":
      return "Display";
    case "serif":
      return "Serif";
    case "cormorant":
      return "Cormorant Garamond";
    case "playfair": return "Playfair Display";
    case "dm-sans": return "DM Sans";
    case "poppins": return "Poppins";
    case "bodoni": return "Bodoni Moda";
    case "space-grotesk": return "Space Grotesk";
    case "fredoka":
      return "Fredoka";
    case "inter":
      return "Inter";
    case "bebas":
      return "Bebas Neue";
    case "sans":
      return "Display";
    default:
      return "Display";
  }
}

/** CSS class used consistently in the live game and both editor previews. */
export function textFontClass(font: TextFont) {
  switch (font) {
    case "roboto":
      return "font-roboto";
    case "geogrotesque":
      return "font-geogrotesque";
    case "comfortaa":
      return "font-comfortaa";
    case "days-one":
      return "font-days-one";
    case "delius-unicase":
      return "font-delius-unicase";
    case "lato":
      return "font-lato";
    case "lobster":
      return "font-lobster";
    case "pacifico":
      return "font-pacifico";
    case "syncopate":
      return "font-syncopate";
    case "anton":
      return "font-anton";
    case "serif":
      return "font-serif";
    case "cormorant":
      return "font-cormorant";
    case "playfair": return "font-playfair";
    case "dm-sans": return "font-dm-sans";
    case "poppins": return "font-poppins";
    case "bodoni": return "font-bodoni";
    case "space-grotesk": return "font-space-grotesk";
    case "fredoka":
      return "font-fredoka";
    case "inter":
    case "sans":
      return "font-inter";
    case "bebas":
      return "font-bebas";
    case "display":
    default:
      return "font-display";
  }
}

/** CSS font stack used by the Cocorico headline when the merchant changes the font. */
export function textFontFamily(font: TextFont) {
  switch (font) {
    case "roboto": return 'var(--font-roboto), "Inter Fallback", ui-sans-serif, system-ui, sans-serif';
    case "geogrotesque": return '"Geogrotesque", var(--font-roboto), ui-sans-serif, system-ui, sans-serif';
    case "comfortaa": return 'var(--font-comfortaa), var(--font-roboto), ui-sans-serif, system-ui, sans-serif';
    case "days-one": return 'var(--font-days-one), var(--font-roboto), ui-sans-serif, system-ui, sans-serif';
    case "delius-unicase": return 'var(--font-delius-unicase), var(--font-roboto), ui-sans-serif, system-ui, sans-serif';
    case "lato": return 'var(--font-lato), var(--font-roboto), ui-sans-serif, system-ui, sans-serif';
    case "lobster": return 'var(--font-lobster), var(--font-roboto), cursive';
    case "pacifico": return 'var(--font-pacifico), var(--font-roboto), cursive';
    case "syncopate": return 'var(--font-syncopate), var(--font-roboto), ui-sans-serif, system-ui, sans-serif';
    case "anton": return '"Anton", "Inter", ui-sans-serif, system-ui, sans-serif';
    case "serif": return 'ui-serif, Georgia, serif';
    case "cormorant": return 'var(--font-cormorant-garamond), Georgia, serif';
    case "playfair": return 'var(--font-playfair), Georgia, serif';
    case "dm-sans": return 'var(--font-dm-sans), sans-serif';
    case "poppins": return 'var(--font-poppins), sans-serif';
    case "bodoni": return 'var(--font-bodoni), Georgia, serif';
    case "space-grotesk": return 'var(--font-space-grotesk), sans-serif';
    case "fredoka": return 'var(--font-fredoka), "Inter", ui-sans-serif, system-ui, sans-serif';
    case "bebas": return 'var(--font-bebas-neue), "Anton", ui-sans-serif, system-ui, sans-serif';
    case "inter":
    case "sans":
    case "display":
    default: return 'var(--font-inter), "Inter Fallback", ui-sans-serif, system-ui, sans-serif';
  }
}

/** Keep the optional wheel subtitle visually distinct from the selected headline font. */
export function wheelSubtitleFontFamily(font: TextFont) {
  return textFontFamily(getPosterSubtitleFont(font));
}

export function buttonSizeLabel(size: ButtonSize) {
  switch (size) {
    case "sm":
      return "Petit";
    case "lg":
      return "Grand";
    default:
      return "Moyen";
  }
}
