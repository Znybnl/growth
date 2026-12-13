import type { VisualSupportSettings } from "@/lib/types";
import { VISUAL_SUPPORT_FORMATS } from "@/lib/visual-supports";

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function lines(value: string, maximum: number) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, maximum);
}

function splitLogoText(value: string) {
  const text = value.trim().replace(/\s+/g, " ").slice(0, 28);
  if (text.length <= 12) return text ? [text] : [];

  const words = text.split(" ");
  let bestIndex = -1;
  let bestDifference = Number.POSITIVE_INFINITY;
  let left = "";
  for (let index = 1; index < words.length; index += 1) {
    const candidateLeft = words.slice(0, index).join(" ");
    const candidateRight = words.slice(index).join(" ");
    const difference = Math.abs(candidateLeft.length - candidateRight.length);
    if (Math.max(candidateLeft.length, candidateRight.length) <= 12 && difference < bestDifference) {
      bestIndex = index;
      bestDifference = difference;
      left = candidateLeft;
    }
  }

  if (bestIndex !== -1) return [left, words.slice(bestIndex).join(" ")];
  return [text.slice(0, 12), text.slice(12, 24)];
}

function textLength(value: string, fontSize: number, maximum: number) {
  return Math.min(maximum, Math.max(fontSize * 0.5, Math.round(value.length * fontSize * 0.49)));
}

function replaceTextElement(svg: string, id: string, value: string, y: number, fontSize: number, maxWidth: number) {
  const pattern = new RegExp(`(<text\\b[^>]*\\bid="${id}"[^>]*>)[\\s\\S]*?(</text>)`);
  const match = svg.match(pattern);
  if (!match) throw new Error(`Le modèle PLV ne contient pas le texte ${id}.`);

  let openingTag = match[1].replace(/\s+textLength="[\d.]+"/, ` textLength="${textLength(value, fontSize, maxWidth)}"`);
  openingTag = openingTag.replace(/\s+y="[\d.]+"/, ` y="${y}"`);
  if (!value) openingTag = openingTag.replace(">", ' display="none">');
  const content = escapeXml(value.toLocaleUpperCase("fr-FR"));
  return svg.replace(pattern, () => `${openingTag}${content}${match[2]}`);
}

function replaceTextElementWithLines(
  svg: string,
  id: string,
  values: string[],
  baselines: number[],
  fontSize: number,
  maxWidth: number,
) {
  const pattern = new RegExp(`(<text\\b[^>]*\\bid="${id}"[^>]*>)[\\s\\S]*?(</text>)`);
  const match = svg.match(pattern);
  if (!match) throw new Error(`Le modèle PLV ne contient pas le texte ${id}.`);

  let openingTag = match[1].replace(/\s+textLength="[\d.]+"/, "");
  openingTag = openingTag.replace(/\s+y="[\d.]+"/, ` y="${baselines[0] ?? 0}"`);
  const x = openingTag.match(/\bx="([\d.]+)"/)?.[1];
  if (!x) throw new Error(`Le modèle PLV ne contient pas la position du texte ${id}.`);
  if (!values.length) openingTag = openingTag.replace(">", ' display="none">');

  const content = values.map((value, index) => {
    const text = escapeXml(value.toLocaleUpperCase("fr-FR"));
    return `<tspan x="${x}" y="${baselines[index]}" textLength="${textLength(value, fontSize, maxWidth)}" lengthAdjust="spacingAndGlyphs">${text}</tspan>`;
  }).join("");
  return svg.replace(pattern, () => `${openingTag}${content}${match[2]}`);
}

function templateY(svg: string, id: string) {
  const pattern = new RegExp(`(<text\\b[^>]*\\bid="${id}"[^>]*>)`);
  const openingTag = svg.match(pattern)?.[1];
  const y = openingTag?.match(/\by="([\d.]+)"/)?.[1];
  if (!y) throw new Error(`Le modèle PLV ne contient pas la position du texte ${id}.`);
  return Number(y);
}

function positionsForLineCount(svg: string, ids: string[], lineCount: number) {
  const baseline = ids.map((id) => templateY(svg, id));
  if (lineCount >= baseline.length) return baseline;
  if (lineCount === 1) {
    if (baseline.length === 1) return baseline;
    if (baseline.length === 2) return [(baseline[0] + baseline[1]) / 2];
    return [baseline[1]];
  }
  if (baseline.length === 3) {
    return [(baseline[0] + baseline[1]) / 2, (baseline[1] + baseline[2]) / 2];
  }
  return baseline.slice(0, lineCount);
}

export function buildVisualSupportSvg(input: {
  format: "portrait" | "square";
  templateSvg: string;
  settings: VisualSupportSettings;
  qrDataUrl: string;
  logoDataUrl?: string;
  logoText?: string;
}) {
  const dimensions = VISUAL_SUPPORT_FORMATS[input.format];
  const { settings } = input;
  const headlineFontSize = input.format === "square" ? 108 : 144;
  const headlineLines = lines(settings.headline, 3);
  const leftLines = lines(settings.leftLabel, 2);
  const rightLines = lines(settings.rightLabel, 2);
  const bottomLines = lines(settings.bottomLabel, 2);

  let svg = input.templateSvg.replace(
    /(<title\b[^>]*>)[\s\S]*?(<\/title>)/,
    (_match, opening: string, closing: string) => `${opening}${escapeXml(headlineLines.join(" ").toLocaleUpperCase("fr-FR"))}${closing}`,
  );
  svg = svg.replace(/style="color:[^"]+"/, `style="color:${settings.primaryColor}"`);

  const headlineIds = ["headline-1", "headline-2", "headline-3"];
  const headlineY = positionsForLineCount(svg, headlineIds, headlineLines.length);
  for (let index = 0; index < 3; index += 1) {
    svg = replaceTextElement(svg, headlineIds[index], headlineLines[index] ?? "", headlineY[index] ?? 389, headlineFontSize, 740);
  }

  if (leftLines.length > 1) {
    const centerY = templateY(svg, "label-left");
    const lineHeight = templateY(svg, "label-right-2") - templateY(svg, "label-right-1");
    const baselines = [centerY - lineHeight / 2, centerY + lineHeight / 2];
    svg = replaceTextElementWithLines(svg, "label-left", leftLines, baselines, 43, 205);
  } else {
    svg = replaceTextElement(svg, "label-left", settings.leftLabel, templateY(svg, "label-left"), 43, 205);
  }
  const rightIds = ["label-right-1", "label-right-2"];
  const rightY = positionsForLineCount(svg, rightIds, rightLines.length);
  for (let index = 0; index < 2; index += 1) {
    svg = replaceTextElement(svg, rightIds[index], rightLines[index] ?? "", rightY[index] ?? 971, 43, 180);
  }
  const bottomIds = ["label-bottom-1", "label-bottom-2"];
  const bottomY = positionsForLineCount(svg, bottomIds, bottomLines.length);
  for (let index = 0; index < 2; index += 1) {
    svg = replaceTextElement(svg, bottomIds[index], bottomLines[index] ?? "", bottomY[index] ?? 1248, 43, 220);
  }

  const circlePattern = /(<circle id="top-circle"[^>]*\/>)/;
  const circleTag = svg.match(circlePattern)?.[1];
  if (!circleTag) throw new Error("Le modèle PLV ne contient pas l’emplacement du logo.");
  const circleAttributes = Object.fromEntries([...circleTag.matchAll(/([\w-]+)="([^"]*)"/g)].map((match) => [match[1], match[2]]));
  const circleX = Number(circleAttributes.cx);
  const circleY = Number(circleAttributes.cy);
  const circleRadius = Number(circleAttributes.r);
  if (![circleX, circleY, circleRadius].every(Number.isFinite) || circleRadius <= 0) {
    throw new Error("Les dimensions de l’emplacement du logo sont invalides.");
  }
  const logoInset = circleRadius * 0.08;
  const logoSize = circleRadius * 2 - logoInset * 2;
  const logoTextLines = input.logoText ? splitLogoText(input.logoText) : [];
  const logoFontSize = circleRadius * 0.28;
  const logoMarkup = input.logoDataUrl
    ? `<image id="merchant-logo" href="${escapeXml(input.logoDataUrl)}" x="${circleX - circleRadius + logoInset}" y="${circleY - circleRadius + logoInset}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet"/>`
    : logoTextLines.length
      ? `<text id="merchant-logo" x="${circleX}" y="${circleY + (logoTextLines.length === 1 ? logoFontSize * 0.35 : -logoFontSize * 0.15)}" text-anchor="middle" fill="currentColor" font-family="Anton, Impact, 'Arial Narrow', sans-serif" font-size="${logoFontSize}" font-weight="700">${logoTextLines.map((line, index) => `<tspan x="${circleX}" dy="${index === 0 ? 0 : logoFontSize * 1.15}" textLength="${textLength(line, logoFontSize, circleRadius * 1.7)}" lengthAdjust="spacingAndGlyphs">${escapeXml(line.toLocaleUpperCase("fr-FR"))}</tspan>`).join("")}</text>`
      : "";
  svg = svg.replace(circlePattern, (match) => `${match}${logoMarkup}`);

  const qrPattern = /(<svg id="qr-viewport"[^>]*>)[\s\S]*?(<\/svg>)/;
  const qrImage = `<image id="qr-image" href="${escapeXml(input.qrDataUrl)}" x="0" y="0" width="33" height="33" preserveAspectRatio="none"/>`;
  if (!qrPattern.test(svg)) throw new Error("Le modèle PLV ne contient pas la zone QR.");
  svg = svg.replace(qrPattern, (_match, opening: string, closing: string) => `${opening}${qrImage}${closing}`);

  if (!svg.includes(`width="${dimensions.width}" height="${dimensions.height}"`)) {
    throw new Error(`Les dimensions du modèle PLV ne correspondent pas au format ${input.format}.`);
  }
  return svg;
}
