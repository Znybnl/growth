import type { Campaign, Prize, VisualSupportFormat, VisualSupportSettings } from "@/lib/types";
import { getPosterReadableTextColor } from "@/lib/poster-utils";
import { buildWheelVisualSegments, selectWheelVisualSegments } from "@/lib/wheel-segments";
import { VISUAL_SUPPORT_FORMATS } from "@/lib/visual-supports";

const SAFE_FONTS = {
  sans: "Inter, Arial, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  display: "'Arial Narrow', Impact, sans-serif",
} as const;

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrapText(text: string, maxCharacters: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxCharacters || !line) {
      line = candidate;
      continue;
    }
    lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

function multilineText(
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  font: string,
  maxCharacters: number,
  maxLines: number,
  weight = 700,
) {
  return wrapText(text, maxCharacters, maxLines).map((line, index) =>
    `<text x="${x}" y="${y + index * size * 1.12}" text-anchor="middle" fill="${color}" font-family="${font}" font-size="${size}" font-weight="${weight}">${escapeXml(line)}</text>`,
  ).join("");
}

function pointAt(cx: number, cy: number, radius: number, angle: number) {
  return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
}

function wrapSegmentLabel(label: string, maximumCharacters = 9) {
  const words = label.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maximumCharacters || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2).map((value, index, visible) => {
    if (index !== visible.length - 1 || value.length <= maximumCharacters) return value;
    return `${value.slice(0, maximumCharacters - 1)}…`;
  });
}

function wheelMarkup(
  cx: number,
  cy: number,
  radius: number,
  campaign: Campaign,
  prizes: Array<Pick<Prize, "id" | "label" | "probability">>,
  settings: VisualSupportSettings,
) {
  const visualSegments = buildWheelVisualSegments(prizes);
  const visibleSegments = visualSegments.length
    ? selectWheelVisualSegments(visualSegments, visualSegments[0].id, 8)
    : ["À GAGNER", "SURPRISE", "PERDU", "CADEAU", "BONUS", "BRAVO"].map((label, index) => ({
      id: `fallback-${index}`,
      label,
      tone: index % 2 === 0 ? "win" as const : "lose" as const,
    }));
  const count = visibleSegments.length;
  const step = (Math.PI * 2) / count;
  const firstAngle = -Math.PI / 2;
  const sectors = visibleSegments.map((segment, index) => {
    const start = firstAngle + index * step;
    const end = start + step;
    const startPoint = pointAt(cx, cy, radius * 0.92, start);
    const endPoint = pointAt(cx, cy, radius * 0.92, end);
    const fill = segment.tone === "win" ? settings.primaryColor : settings.backgroundColor;
    const textColor = getPosterReadableTextColor(fill);
    const midpoint = start + step / 2;
    const labelPoint = pointAt(cx, cy, radius * 0.59, midpoint);
    const angleDegrees = (midpoint * 180) / Math.PI + 90;
    const lines = wrapSegmentLabel(segment.label);
    const tspans = lines.map((line, lineIndex) => `<tspan x="0" dy="${lineIndex === 0 && lines.length > 1 ? -11 : lineIndex > 0 ? 22 : 0}">${escapeXml(line)}</tspan>`).join("");
    return `<path d="M ${cx} ${cy} L ${startPoint.x.toFixed(2)} ${startPoint.y.toFixed(2)} A ${radius * 0.92} ${radius * 0.92} 0 ${step > Math.PI ? 1 : 0} 1 ${endPoint.x.toFixed(2)} ${endPoint.y.toFixed(2)} Z" fill="${fill}" stroke="${settings.backgroundColor}" stroke-width="5"/><text transform="translate(${labelPoint.x.toFixed(2)} ${labelPoint.y.toFixed(2)}) rotate(${angleDegrees.toFixed(2)})" text-anchor="middle" dominant-baseline="middle" fill="${textColor}" font-family="${SAFE_FONTS.sans}" font-size="${Math.max(20, radius * 0.068)}" font-weight="700">${tspans}</text>`;
  }).join("");
  const rim = campaign.presentation.wheel.rimColor || settings.accentColor;
  return `<g><circle cx="${cx}" cy="${cy}" r="${radius}" fill="${settings.backgroundColor}" stroke="${rim}" stroke-width="${radius * 0.07}"/><circle cx="${cx}" cy="${cy}" r="${radius * 0.92}" fill="${settings.backgroundColor}"/>${sectors}<circle cx="${cx}" cy="${cy}" r="${radius * 0.2}" fill="${settings.accentColor}" stroke="${settings.backgroundColor}" stroke-width="${radius * 0.035}"/><path d="M ${cx} ${cy - radius - 16} l ${radius * 0.11} ${radius * 0.24} h ${-radius * 0.22} Z" fill="${settings.accentColor}" stroke="${settings.backgroundColor}" stroke-width="8" stroke-linejoin="round"/></g>`;
}

function scratchMarkup(cx: number, cy: number, width: number, height: number, settings: VisualSupportSettings) {
  const x = cx - width / 2;
  const y = cy - height / 2;
  const scratchY = y + height * 0.43;
  const scratches = Array.from({ length: 8 }, (_, index) => {
    const sx = x + width * (0.32 + index * 0.06);
    return `<path d="M ${sx} ${scratchY - 55} l 45 70" stroke="#ffffff" stroke-opacity=".64" stroke-width="12" stroke-linecap="round"/>`;
  }).join("");
  return `<g><rect x="${x}" y="${y + 22}" width="${width}" height="${height}" rx="42" fill="#000000" opacity=".1"/><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="42" fill="#fffdf8" stroke="${settings.accentColor}" stroke-width="12"/><text x="${cx}" y="${y + height * 0.22}" text-anchor="middle" fill="${settings.primaryColor}" font-size="32" font-family="${SAFE_FONTS.sans}" font-weight="700" letter-spacing="7">TICKET CHANCEUX</text><rect x="${x + 38}" y="${y + height * 0.31}" width="${width - 76}" height="${height * 0.46}" rx="28" fill="url(#scratchFoil)"/>${scratches}<text x="${cx}" y="${scratchY + 10}" text-anchor="middle" fill="#ffffff" font-size="${Math.min(46, width * 0.105)}" font-family="${SAFE_FONTS.sans}" font-weight="800" letter-spacing="3">GRATTEZ ICI</text><text x="${cx}" y="${y + height * 0.9}" text-anchor="middle" fill="${settings.primaryColor}" font-size="28" font-family="${SAFE_FONTS.sans}" font-weight="700">Une surprise vous attend</text></g>`;
}

export function buildVisualSupportSvg(input: {
  format: VisualSupportFormat;
  campaign: Campaign;
  prizes: Array<Pick<Prize, "id" | "label" | "probability">>;
  settings: VisualSupportSettings;
  qrDataUrl?: string;
  logoDataUrl?: string;
}) {
  const { width, height } = VISUAL_SUPPORT_FORMATS[input.format];
  const { campaign, prizes, settings } = input;
  const font = SAFE_FONTS[settings.fontFamily];
  const cx = width / 2;
  const isSquare = input.format === "square";
  const isPortrait = input.format === "portrait";
  const headlineSize = isSquare ? 64 : isPortrait ? 82 : 94;
  const headlineY = height * (isSquare ? 0.12 : 0.17);
  const headlineLines = wrapText(settings.headline, 20, 2);
  const subtitleLines = wrapText(settings.subtitle, 36, 2);
  const subtitleY = headlineY + headlineSize * (headlineLines.length > 1 ? 2.49 : 1.4);
  const rowY = height - (input.format === "story" ? 260 : isSquare ? 178 : 220);
  const qrSize = input.format === "story" ? 196 : isSquare ? 138 : 168;
  const footerTop = rowY - 18;
  const gameTop = subtitleY + subtitleLines.length * 38 + 62;
  const wheelRadius = Math.min(
    width * (isSquare ? 0.29 : 0.325),
    height * (isSquare ? 0.22 : 0.25),
    Math.max(150, (footerTop - gameTop - 38) / 2),
  );
  const gameCenterY = gameTop + wheelRadius + 22;
  const logoY = height * 0.072;
  const content = campaign.gameType === "wheel"
    ? wheelMarkup(cx, gameCenterY, wheelRadius, campaign, prizes, settings)
    : scratchMarkup(cx, gameCenterY, Math.min(width * 0.58, wheelRadius * 1.85), Math.min(height * 0.36, wheelRadius * 1.9), settings);
  const logo = settings.logoMode === "image" && input.logoDataUrl
    ? `<image href="${escapeXml(input.logoDataUrl)}" x="${cx - 86}" y="${logoY - 48}" width="172" height="96" preserveAspectRatio="xMidYMid meet"/>`
    : settings.logoMode === "text" && settings.logoText.trim()
      ? `<text x="${cx}" y="${logoY}" text-anchor="middle" fill="${settings.primaryColor}" font-family="${font}" font-size="44" font-weight="700">${escapeXml(settings.logoText.trim().slice(0, 80))}</text>`
      : "";
  const headline = multilineText(settings.headline, cx, headlineY, headlineSize, settings.primaryColor, font, 20, 2, 750);
  const subtitle = settings.subtitle.trim()
    ? multilineText(settings.subtitle, cx, subtitleY, 34, settings.primaryColor, font, 36, 2, 500)
    : "";
  const qrX = width * 0.23;
  const qr = settings.showQr && input.qrDataUrl
    ? `<g><rect x="${qrX - 18}" y="${rowY - 18}" width="${qrSize + 36}" height="${qrSize + 36}" rx="28" fill="#ffffff" stroke="${settings.accentColor}" stroke-width="8"/><image href="${escapeXml(input.qrDataUrl)}" x="${qrX}" y="${rowY}" width="${qrSize}" height="${qrSize}"/></g>`
    : "";
  const ctaX = settings.showQr ? width * 0.48 : width * 0.12;
  const ctaWidth = settings.showQr ? width * 0.42 : width * 0.76;
  const ctaHeight = input.format === "story" ? 104 : 92;
  const ctaFontSize = Math.min(input.format === "story" ? 34 : 30, (ctaWidth - 54) / Math.max(1, settings.ctaText.length * 0.57));
  const ctaCenterY = rowY + qrSize / 2;
  const cta = `<g><rect x="${ctaX}" y="${ctaCenterY - ctaHeight / 2 + 10}" width="${ctaWidth}" height="${ctaHeight}" rx="${ctaHeight / 2}" fill="#000000" opacity=".12"/><rect x="${ctaX}" y="${ctaCenterY - ctaHeight / 2}" width="${ctaWidth}" height="${ctaHeight}" rx="${ctaHeight / 2}" fill="${settings.primaryColor}" stroke="${settings.accentColor}" stroke-width="8"/><text x="${ctaX + ctaWidth / 2}" y="${ctaCenterY + 12}" text-anchor="middle" fill="${getPosterReadableTextColor(settings.primaryColor)}" font-family="${font}" font-size="${ctaFontSize.toFixed(1)}" font-weight="800" letter-spacing="1">${escapeXml(settings.ctaText.toLocaleUpperCase("fr-FR"))}</text></g>`;
  const footer = settings.showQr && !input.qrDataUrl
    ? `<text x="${cx}" y="${height - 75}" text-anchor="middle" fill="${settings.primaryColor}" font-family="${font}" font-size="22">QR code indisponible</text>`
    : "";
  const motif = settings.templateId === "botanical"
    ? `<path d="M 40 ${height * 0.36} C 190 ${height * 0.22}, 160 ${height * 0.49}, 300 ${height * 0.34} M ${width - 40} ${height * 0.68} C ${width - 190} ${height * 0.56}, ${width - 180} ${height * 0.82}, ${width - 310} ${height * 0.67}" fill="none" stroke="${settings.accentColor}" stroke-width="7" stroke-linecap="round" opacity=".3"/>`
    : `<circle cx="${width * 0.12}" cy="${height * 0.33}" r="${width * 0.15}" fill="${settings.accentColor}" opacity=".08"/><circle cx="${width * 0.88}" cy="${height * 0.71}" r="${width * 0.17}" fill="${settings.primaryColor}" opacity=".06"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="paper" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${settings.backgroundColor}"/><stop offset="1" stop-color="${settings.backgroundColor}"/></linearGradient><linearGradient id="scratchFoil" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${settings.accentColor}"/><stop offset=".48" stop-color="#d8d6cc"/><stop offset="1" stop-color="${settings.accentColor}"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#paper)"/>${motif}<path d="M 62 138 Q ${cx} 50 ${width - 62} 138" fill="none" stroke="${settings.accentColor}" stroke-width="5" opacity=".7"/>${logo}<circle cx="${cx}" cy="${logoY + 38}" r="5" fill="${settings.accentColor}" opacity=".8"/>${headline}${subtitle}<path d="M ${cx - 70} ${subtitleY + 80} H ${cx + 70}" stroke="${settings.accentColor}" stroke-width="6" stroke-linecap="round"/>${content}${qr}${cta}${footer}</svg>`;
}
