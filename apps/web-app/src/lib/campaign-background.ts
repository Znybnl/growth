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
