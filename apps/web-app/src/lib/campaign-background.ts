import type { BackgroundGradientDirection, CampaignBackgroundSettings } from "@/lib/types";

const GRADIENT_DIRECTIONS = new Set<BackgroundGradientDirection>([
  "horizontal",
  "vertical",
  "diagonal-up",
  "diagonal-down",
]);

const GRADIENT_ANGLES: Record<BackgroundGradientDirection, string> = {
  horizontal: "to right",
  vertical: "to bottom",
  "diagonal-up": "to top right",
  "diagonal-down": "to bottom right",
};

export const DEFAULT_BACKGROUND_GRADIENT = {
  primaryColor: "#f4e9ff",
  secondaryColor: "#ffffff",
  direction: "diagonal-down" as const,
};

export function normalizeBackgroundGradient(value: unknown) {
  const gradient = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const color = (candidate: unknown, fallback: string) =>
    typeof candidate === "string" && /^#[\da-f]{6}$/i.test(candidate) ? candidate.toLowerCase() : fallback;

  return {
    primaryColor: color(gradient.primaryColor, DEFAULT_BACKGROUND_GRADIENT.primaryColor),
    secondaryColor: color(gradient.secondaryColor, DEFAULT_BACKGROUND_GRADIENT.secondaryColor),
    direction: typeof gradient.direction === "string" && GRADIENT_DIRECTIONS.has(gradient.direction as BackgroundGradientDirection)
      ? gradient.direction as BackgroundGradientDirection
      : DEFAULT_BACKGROUND_GRADIENT.direction,
  };
}

export function userBackgroundGradientStyle(
  gradient: CampaignBackgroundSettings["gradient"] | undefined,
) {
  const safeGradient = normalizeBackgroundGradient(gradient);
  return `linear-gradient(${GRADIENT_ANGLES[safeGradient.direction]}, ${safeGradient.primaryColor} 0%, ${safeGradient.secondaryColor} 100%)`;
}

export function clampBackgroundDarkenPercent(value: number | undefined) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value ?? 0)));
}

/** Render user-selected backgrounds without changing their original image. */
export function userBackgroundImageStyle(imageUrl: string, darkenPercent = 0) {
  const image = `url("${imageUrl}")`;
  const opacity = clampBackgroundDarkenPercent(darkenPercent) / 100;
  if (opacity === 0) return image;
  return `linear-gradient(rgba(0, 0, 0, ${opacity}), rgba(0, 0, 0, ${opacity})), ${image}`;
}

export function userBackgroundImageFilter(darkenPercent: number | undefined) {
  const opacity = clampBackgroundDarkenPercent(darkenPercent) / 100;
  return opacity > 0 ? `brightness(${1 - opacity})` : undefined;
}
