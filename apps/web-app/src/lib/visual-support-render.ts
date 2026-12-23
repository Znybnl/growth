import { createPlvCanvasMeasure, layoutPlvText, PLV_FONT, PLV_WEIGHT, PLV_MARGIN, PLV_LINE_HEIGHT, type Measure } from "@/lib/plv-typographie";
import type { VisualSupportSettings } from "@/lib/types";
import { getEditorialHeadlineFontSize, VISUAL_SUPPORT_FORMATS, wrapVisualSupportHeadline } from "@/lib/visual-supports";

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

function textPattern(id: string) {
  return new RegExp(`(<text\\b[^>]*\\bid="${id}"[^>]*>)[\\s\\S]*?(</text>)`);
}

function hasText(svg: string, id: string) {
  return textPattern(id).test(svg);
}

function replaceTextElement(svg: string, id: string, value: string, y: number, fontSize: number, maxWidth: number) {
  const pattern = textPattern(id);
  const match = svg.match(pattern);
  if (!match) return svg;

  let openingTag = match[1].replace(/\s+textLength="[\d.]+"/, ` textLength="${textLength(value, fontSize, maxWidth)}"`);
  openingTag = openingTag.replace(/\s+y="[\d.]+"/, ` y="${y}"`);
  openingTag = openingTag.replace(/\s+display="none"/, "");
  if (!value) openingTag = openingTag.replace(">", ' display="none">');
  const content = escapeXml(value.toLocaleUpperCase("fr-FR"));
  return svg.replace(pattern, () => `${openingTag}${content}${match[2]}`);
}

function replaceAutoWrappedTextElement(svg: string, id: string, value: string, y: number, fontSize?: number, maxWidth?: number, targetWidth?: number) {
  const pattern = textPattern(id);
  const match = svg.match(pattern);
  if (!match) return svg;

  let openingTag = match[1]
    .replace(/\s+textLength="[\d.]+"/, "")
    .replace(/\s+lengthAdjust="[^"]*"/, "");
  openingTag = openingTag.replace(/\s+y="[\d.]+"/, ` y="${y}"`);
  openingTag = openingTag.replace(/\s+display="none"/, "");
  if (!value) openingTag = openingTag.replace(">", ' display="none">');
  if (value && targetWidth) {
    openingTag = openingTag.replace(">", ` textLength="${Math.round(targetWidth)}" lengthAdjust="spacingAndGlyphs">`);
  } else if (value && fontSize && maxWidth) {
    openingTag = openingTag.replace(">", ` textLength="${textLength(value, fontSize, maxWidth)}" lengthAdjust="spacingAndGlyphs">`);
  }
  return svg.replace(pattern, () => `${openingTag}${escapeXml(value.toLocaleUpperCase("fr-FR"))}${match[2]}`);
}

function replaceTextElementWithLines(
  svg: string,
  id: string,
  values: string[],
  baselines: number[],
  fontSize: number,
  maxWidth: number,
) {
  const pattern = textPattern(id);
  const match = svg.match(pattern);
  if (!match) return svg;

  let openingTag = match[1].replace(/\s+textLength="[\d.]+"/, "");
  openingTag = openingTag.replace(/\s+y="[\d.]+"/, ` y="${baselines[0] ?? 0}"`);
  openingTag = openingTag.replace(/\s+display="none"/, "");
  const x = openingTag.match(/\bx="([\d.]+)"/)?.[1];
  if (!x) return svg;
  if (!values.length) openingTag = openingTag.replace(">", ' display="none">');

  const content = values.map((value, index) => {
    const text = escapeXml(value.toLocaleUpperCase("fr-FR"));
    return `<tspan x="${x}" y="${baselines[index]}" textLength="${textLength(value, fontSize, maxWidth)}" lengthAdjust="spacingAndGlyphs">${text}</tspan>`;
  }).join("");
  return svg.replace(pattern, () => `${openingTag}${content}${match[2]}`);
}

function templateY(svg: string, id: string) {
  const openingTag = svg.match(new RegExp(`(<text\\b[^>]*\\bid="${id}"[^>]*>)`))?.[1];
  const y = openingTag?.match(/\by="([\d.]+)"/)?.[1];
  return y ? Number(y) : null;
}

function templateX(svg: string, id: string) {
  const openingTag = svg.match(new RegExp(`(<text\\b[^>]*\\bid="${id}"[^>]*>)`))?.[1];
  const x = openingTag?.match(/\bx="([\d.]+)"/)?.[1];
  return x ? Number(x) : null;
}

function setPokeHighlight(
  svg: string,
  id: string,
  line: string,
  centerX: number,
  fontSize: number,
  maxTextWidth: number,
  verticalOffset: number,
) {
  const pattern = new RegExp(`(<rect\\b[^>]*\\bid="${id}"[^>]*?)(/?>)`);
  return svg.replace(pattern, (_match, opening: string, closing: string) => {
    let updated = opening.replace(/\s+display="none"/, "");
    if (!line) return `${updated} display="none"${closing}`;

    const originalY = Number(updated.match(/\by="([\d.]+)"/)?.[1] ?? 0);
    const width = Math.min(960, textLength(line, fontSize, maxTextWidth) + 60);
    const x = centerX - width / 2;
    updated = updated.replace(/(\sx=")[^"]*"/, `$1${x}"`);
    updated = updated.replace(/(\sy=")[^"]*"/, `$1${originalY + verticalOffset}"`);
    updated = updated.replace(/(\swidth=")[^"]*"/, `$1${width}"`);
    return `${updated}${closing}`;
  });
}

function positionsForLineCount(baselines: number[], lineCount: number) {
  if (!lineCount) return [];
  if (lineCount >= baselines.length) return baselines;
  if (lineCount === 1) {
    if (baselines.length === 1) return baselines;
    if (baselines.length === 2) return [(baselines[0] + baselines[1]) / 2];
    return [baselines[1]];
  }
  if (baselines.length === 3) {
    return [(baselines[0] + baselines[1]) / 2, (baselines[1] + baselines[2]) / 2];
  }
  return baselines.slice(0, lineCount);
}

function mixColors(background: string, foreground: string, amount: number) {
  const backgroundRgb = background.match(/[\da-f]{2}/gi)?.map((part) => Number.parseInt(part, 16));
  const foregroundRgb = foreground.match(/[\da-f]{2}/gi)?.map((part) => Number.parseInt(part, 16));
  if (backgroundRgb?.length !== 3 || foregroundRgb?.length !== 3) return foreground;
  return `#${backgroundRgb.map((channel, index) => Math.round(channel * (1 - amount) + (foregroundRgb[index] ?? 0) * amount).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function tintBackground(svg: string, color: string, useExactColor: boolean, tintAmount = 0.06) {
  const fill = useExactColor ? color : mixColors("#FFFFFF", color, tintAmount);
  return svg.replace(/(<rect\b[^>]*\bid="background"[^>]*\bfill=")(#[\da-f]{6})("[^>]*\/?\s*>)/i, (_match, before: string, base: string, after: string) => {
    void base;
    return `${before}${fill}${after}`;
  });
}

function setElementOpacity(svg: string, id: string, opacity: number) {
  const pattern = new RegExp(`(<(?:image|rect)\\b[^>]*\\bid="${id}"[^>]*?)(/?>)`);
  return svg.replace(pattern, (_match, opening: string, closing: string) => {
    const updated = /\sopacity="[^"]*"/.test(opening)
      ? opening.replace(/\sopacity="[^"]*"/, ` opacity="${opacity}"`)
      : `${opening} opacity="${opacity}"`;
    return `${updated}${closing}`;
  });
}

function setElementFill(svg: string, id: string, color: string, attributes = ["fill"]) {
  const pattern = new RegExp(`(<(?:g|rect)\\b[^>]*\\bid="${id}"[^>]*>)`);
  return svg.replace(pattern, (tag) => attributes.reduce((updated, attribute) => {
    const colorAttribute = new RegExp(`(\\s${attribute}=")[^"]*"`);
    return colorAttribute.test(updated)
      ? updated.replace(colorAttribute, `$1${color}"`)
      : updated.replace(/>$/, ` ${attribute}="${color}">`);
  }, tag));
}

function setPokeFlyerColors(svg: string, settings: VisualSupportSettings) {
  svg = setElementFill(svg, "headline-text", settings.primaryColor, ["fill", "stroke"]);
  svg = setElementFill(svg, "highlight", settings.secondaryColor);
  svg = setElementFill(svg, "qr-frame", settings.secondaryColor);
  return setElementFill(svg, "qr-background", settings.secondaryColor);
}

function setPhoto(svg: string, imageDataUrl?: string) {
  if (!imageDataUrl) return svg;
  return svg.replace(/(<image\b[^>]*\bid="photo"[^>]*\bhref=")[^"]*("[^>]*\/?\s*>)/, (_match, before: string, after: string) => `${before}${escapeXml(imageDataUrl)}${after}`);
}

function setRootAttributes(svg: string, width: number, height: number, color: string) {
  return svg.replace(/<svg\b([^>]*)>/, (_match, attributes: string) => {
    let updated = attributes
      .replace(/\s+width="[^"]*"/, ` width="${width}"`)
      .replace(/\s+height="[^"]*"/, ` height="${height}"`);
    if (/\s+style="[^"]*"/.test(updated)) {
      updated = updated.replace(/\s+style="[^"]*"/, ` style="color:${color}"`);
    } else {
      updated += ` style="color:${color}"`;
    }
    return `<svg${updated}>`;
  });
}

function setHeadline(svg: string, settings: VisualSupportSettings, format: "portrait" | "square") {
  if (settings.templateId === "affiche-jeu-ticket") {
    const textLines = lines(settings.headline, 2);
    for (let index = 0; index < 2; index += 1) {
      svg = replaceAutoWrappedTextElement(svg, `headline-${index + 1}`, textLines[index] ?? "", 831 + (index - (textLines.length - 1) / 2) * 40, 38, 559);
    }
    return svg;
  }
  const isPokeFlyer = settings.templateId.startsWith("flyer-poke-");
  const isMealFlyer = settings.templateId === "flyer-repas-okado-g700-assombri";
  const isBasicPoster = settings.templateId === "affiche-basique";
  const isEditorialPoster = settings.templateId === "affiche-botanique" || settings.templateId === "affiche-elegance";
  const isFourLinePoster = settings.templateId === "affiche-cadeau-v9" || settings.templateId === "affiche-botanique";
  const isGiftPoster = settings.templateId === "affiche-cadeau-v9" || isEditorialPoster || isBasicPoster;
  const autoWrapHeadline = settings.templateId === "plv-personnalisable" || isGiftPoster;
  const headlineLines = autoWrapHeadline || isPokeFlyer && format === "portrait" || isMealFlyer
    ? wrapVisualSupportHeadline(settings.headline, format, settings.templateId).slice(0, isFourLinePoster ? 4 : isPokeFlyer || isMealFlyer ? 2 : 3)
    : lines(settings.headline, isPokeFlyer || isMealFlyer ? 2 : 3);
  const headlineIds = ["headline-1", "headline-2", "headline-3", ...(isFourLinePoster ? ["headline-4"] : [])].filter((id) => hasText(svg, id));
  const baselineValues = headlineIds.map((id) => templateY(svg, id)).filter((value): value is number => value !== null);
  const fontSize = isEditorialPoster ? getEditorialHeadlineFontSize(settings.headline, format, settings.templateId) : isBasicPoster ? 100 : isGiftPoster ? 92 : autoWrapHeadline ? format === "square" ? 96 : 125 : isMealFlyer ? 180 : isPokeFlyer ? format === "square" ? 126 : 157 : format === "square" ? 108 : 144;
  if (isEditorialPoster) svg = svg.replace(/(<g id="headline-text"[^>]*)(>)/, `$1 style="font-size:${fontSize}px"$2`);
  const baseLineCenter = baselineValues.length
    ? baselineValues.reduce((total, baseline) => total + baseline, 0) / baselineValues.length
    : 0;
  const baseLineHeight = isEditorialPoster ? fontSize * 1.06 : isBasicPoster ? 105 : isGiftPoster ? 92 : fontSize * 0.94;
  const baselines = autoWrapHeadline
    ? headlineLines.map((_line, index) => baseLineCenter + (index - (headlineLines.length - 1) / 2) * baseLineHeight)
    : positionsForLineCount(baselineValues, headlineLines.length);
  const maxWidth = isMealFlyer ? [896, 896] : isPokeFlyer ? 900 : isEditorialPoster ? 560 : isBasicPoster ? 694 : isGiftPoster ? 690 : VISUAL_SUPPORT_FORMATS[format].width * 0.95;
  const verticalOffset = isPokeFlyer ? format === "portrait" ? -30 : -24 : 0;

  for (let index = 0; index < headlineIds.length; index += 1) {
    const line = headlineLines[index] ?? "";
    const originalBaseline = baselineValues[index] ?? 0;
    const baseline = (isPokeFlyer || isMealFlyer) && headlineLines.length === 1
      ? originalBaseline
      : baselines[index] ?? originalBaseline;
    const y = baseline + verticalOffset;
    const lineMaxWidth = Array.isArray(maxWidth) ? maxWidth[index] ?? maxWidth[maxWidth.length - 1] ?? 740 : maxWidth;
    svg = autoWrapHeadline
      ? replaceAutoWrappedTextElement(
        svg,
        headlineIds[index],
        line,
        y,
        isGiftPoster ? fontSize : undefined,
        isGiftPoster ? lineMaxWidth : undefined,
        settings.templateId === "plv-personnalisable" ? lineMaxWidth : undefined,
      )
      : replaceTextElement(svg, headlineIds[index], line, y, fontSize, lineMaxWidth);
    if (isPokeFlyer) {
      const highlightId = `highlight-${index + 1}`;
      const centerX = templateX(svg, headlineIds[index]) ?? VISUAL_SUPPORT_FORMATS[format].width / 2;
      svg = setPokeHighlight(svg, highlightId, line, centerX, fontSize, lineMaxWidth, verticalOffset);
    }
  }
  return svg;
}

function setLabels(svg: string, settings: VisualSupportSettings) {
  const leftLines = lines(settings.leftLabel, 2);
  const rightLines = lines(settings.rightLabel, 2);
  const bottomLines = lines(settings.bottomLabel, 2);

  if (hasText(svg, "label-left")) {
    if (leftLines.length > 1) {
      const centerY = templateY(svg, "label-left");
      const rightFirst = templateY(svg, "label-right-1");
      const rightSecond = templateY(svg, "label-right-2");
      const lineHeight = rightFirst !== null && rightSecond !== null ? rightSecond - rightFirst : 40;
      const baselines = centerY === null ? [0, lineHeight] : [centerY - lineHeight / 2, centerY + lineHeight / 2];
      svg = replaceTextElementWithLines(svg, "label-left", leftLines, baselines, 43, 205);
    } else {
      svg = replaceTextElement(svg, "label-left", settings.leftLabel, templateY(svg, "label-left") ?? 0, 43, 205);
    }
  }

  const rightIds = ["label-right-1", "label-right-2"].filter((id) => hasText(svg, id));
  const rightY = positionsForLineCount(rightIds.map((id) => templateY(svg, id) ?? 0), rightLines.length);
  for (let index = 0; index < rightIds.length; index += 1) {
    svg = replaceTextElement(svg, rightIds[index], rightLines[index] ?? "", rightY[index] ?? templateY(svg, rightIds[index]) ?? 0, 43, 180);
  }

  const bottomIds = ["label-bottom-1", "label-bottom-2"].filter((id) => hasText(svg, id));
  const bottomY = positionsForLineCount(bottomIds.map((id) => templateY(svg, id) ?? 0), bottomLines.length);
  for (let index = 0; index < bottomIds.length; index += 1) {
    svg = replaceTextElement(svg, bottomIds[index], bottomLines[index] ?? "", bottomY[index] ?? templateY(svg, bottomIds[index]) ?? 0, 43, 220);
  }
  return svg;
}

function setLogo(svg: string, logoDataUrl?: string, logoText?: string, logoScale = 1) {
  const circleId = hasText(svg, "headline-1") && /id="logo-background"/.test(svg) ? "logo-background" : "top-circle";
  const circlePattern = new RegExp(`(<circle\\b[^>]*\\bid="${circleId}"[^>]*\\/?>)`);
  const circleTag = svg.match(circlePattern)?.[1];
  const existingImagePattern = /<image\b[^>]*\bid="logo-image"[^>]*\/?\s*>/;
  const existingImageTag = svg.match(existingImagePattern)?.[0];
  const logoRegionTag = circleTag ?? existingImageTag;
  if (!logoRegionTag) return svg;

  const logoRegionAttributes = Object.fromEntries([...logoRegionTag.matchAll(/([\w-]+)="([^"]*)"/g)].map((match) => [match[1], match[2]]));
  const regionWidth = Number(logoRegionAttributes.width);
  const regionHeight = Number(logoRegionAttributes.height);
  const circleX = circleTag ? Number(logoRegionAttributes.cx) : Number(logoRegionAttributes.x) + regionWidth / 2;
  const circleY = circleTag ? Number(logoRegionAttributes.cy) : Number(logoRegionAttributes.y) + regionHeight / 2;
  const circleRadius = circleTag ? Number(logoRegionAttributes.r) : Math.min(regionWidth, regionHeight) / 2;
  if (![circleX, circleY, circleRadius].every(Number.isFinite) || circleRadius <= 0) {
    throw new Error("Les dimensions de l’emplacement du logo sont invalides.");
  }

  // Toutes les créations utilisent la même zone circulaire, qu’il s’agisse
  // d’un SVG avec emplacement de logo ou du macaron de la PLV.
  const clipId = "merchant-logo-clip";
  const clipPath = `<clipPath id="${clipId}"><circle cx="${circleX}" cy="${circleY}" r="${circleRadius * 1.1}"/></clipPath>`;
  if (!new RegExp(`<clipPath\\b[^>]*\\bid="${clipId}"`).test(svg)) {
    svg = svg.replace(/<\/defs>/, `${clipPath}</defs>`);
  }

  if (existingImagePattern.test(svg)) {
    svg = svg.replace(existingImagePattern, (imageTag) => {
      if (!logoDataUrl) {
        return /\s+visibility="[^"]*"/.test(imageTag)
          ? imageTag.replace(/\s+visibility="[^"]*"/, ' visibility="hidden"')
          : imageTag.replace(/\/?\s*>$/, ' visibility="hidden"/>');
      }
      const hrefPattern = /\s+(?:xlink:)?href="[^"]*"/;
      let updated = hrefPattern.test(imageTag)
        ? imageTag.replace(hrefPattern, ` href="${escapeXml(logoDataUrl)}"`)
        : imageTag.replace(/\/?\s*>$/, ` href="${escapeXml(logoDataUrl)}"/>`);
      updated = updated.replace(/\s+visibility="[^"]*"/, "");
      const imageSize = circleRadius * 2 * logoScale;
      updated = updated.replace(/(\sx=")[^"]*"/, `$1${circleX - imageSize / 2}"`);
      updated = updated.replace(/(\sy=")[^"]*"/, `$1${circleY - imageSize / 2}"`);
      updated = updated.replace(/(\swidth=")[^"]*"/, `$1${imageSize}"`);
      updated = updated.replace(/(\sheight=")[^"]*"/, `$1${imageSize}"`);
      updated = /\s+clip-path="[^"]*"/.test(updated)
        ? updated.replace(/\s+clip-path="[^"]*"/, ` clip-path="url(#${clipId})"`)
        : updated.replace(/\/?\s*>$/, ` clip-path="url(#${clipId})"/>`);
      return updated;
    });
  } else if (logoDataUrl) {
    const logoSize = circleRadius * 2 * logoScale;
    const logoMarkup = `<image id="merchant-logo" href="${escapeXml(logoDataUrl)}" x="${circleX - logoSize / 2}" y="${circleY - logoSize / 2}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" clip-path="url(#${clipId})"/>`;
    svg = svg.replace(circlePattern, (match) => `${match}${logoMarkup}`);
  }

  if (!logoDataUrl && logoText?.trim()) {
    const logoTextLines = splitLogoText(logoText);
    const maximumTextWidth = circleRadius * 1.8 * 1.1;
    const largestLineLength = Math.max(...logoTextLines.map((line) => textLength(line, 1, Number.MAX_SAFE_INTEGER)), 1);
    const logoFontSize = Math.min(circleRadius * 0.36 * logoScale, maximumTextWidth / largestLineLength);
    const logoMarkup = `<text id="merchant-logo" x="${circleX}" y="${circleY + (logoTextLines.length === 1 ? logoFontSize * 0.35 : -logoFontSize * 0.15)}" text-anchor="middle" fill="currentColor" font-family="Anton, Impact, 'Arial Narrow', sans-serif" font-size="${logoFontSize}" font-weight="700">${logoTextLines.map((line, index) => `<tspan x="${circleX}" dy="${index === 0 ? 0 : logoFontSize * 1.15}">${escapeXml(line.toLocaleUpperCase("fr-FR"))}</tspan>`).join("")}</text>`;
    const insertionPattern = circleTag ? circlePattern : existingImagePattern;
    if (!/id="merchant-logo"/.test(svg)) svg = svg.replace(insertionPattern, (match) => `${match}${logoMarkup}`);
  }
  return svg;
}

function setQrCode(svg: string, qrDataUrl: string, insetPx: number) {
  const pattern = /(<svg\b[^>]*\bid="qr-viewport"[^>]*>)[\s\S]*?(<\/svg>)/;
  const match = svg.match(pattern);
  if (!match) throw new Error("Le modèle PLV ne contient pas la zone QR.");
  const opening = match[1];
  const attributes = Object.fromEntries([...opening.matchAll(/([\w-]+)="([^"]*)"/g)].map((item) => [item[1], item[2]]));
  const viewBox = attributes.viewBox?.split(/[ ,]+/).map(Number);
  const width = Number(attributes.width);
  const height = Number(attributes.height);
  const boxWidth = viewBox?.[2] ?? Number.NaN;
  const boxHeight = viewBox?.[3] ?? Number.NaN;
  if (![width, height, boxWidth, boxHeight].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new Error("Les dimensions de la zone QR sont invalides.");
  }
  const insetX = insetPx * boxWidth / width;
  const insetY = insetPx * boxHeight / height;
  const image = `<image id="qr-image" href="${escapeXml(qrDataUrl)}" x="${insetX}" y="${insetY}" width="${boxWidth - insetX * 2}" height="${boxHeight - insetY * 2}" preserveAspectRatio="none"/>`;
  const cleanedSvg = svg.replace(/<image\b[^>]*\bid="qr-image"[^>]*\/>/, "");
  return cleanedSvg.replace(pattern, (_match, start: string, end: string) => `${start}${image}${end}`);
}

/** Titres PLV et basique : mesurer les glyphes, puis composer sans étirement. */
function setNaturalPlvText(svg: string, settings: VisualSupportSettings, format: "portrait" | "square", measure: Measure) {
  const root = svg.match(/<svg\b[^>]*>/)?.[0] ?? "";
  const vb = root.match(/\bviewBox="([^"]+)"/)?.[1].trim().split(/[ ,]+/).map(Number);
  if (!vb || vb.length !== 4 || vb.some(v => !Number.isFinite(v)) || vb[2] <= PLV_MARGIN * 2 || vb[3] <= 0) {
    throw new Error("viewBox PLV invalide");
  }
  const [vx, vy, width] = vb;
  const centerX = vx + width / 2;
  const isBasicPoster = settings.templateId === "affiche-basique";
  const nominalSize = isBasicPoster ? 125 * width / 1024 : format === "square" ? 96 : 125;
  const layout = layoutPlvText(settings.headline, measure, {
    width: width - 2 * (isBasicPoster ? PLV_MARGIN * width / 1024 : PLV_MARGIN),
    // Basique : milieu entre le bas du médaillon (167,5) et le cadre QR (637).
    centerY: isBasicPoster ? (167.5 + 637) / 2 : vy + (format === "square" ? 300 : 480) * width / 1024,
    nominalSize, maxLines: 4, lineHeight: PLV_LINE_HEIGHT,
  });
  function write(id: string, values: string[], ys: number[], size: number, x?: number) {
    const pattern = textPattern(id);
    const match = svg.match(pattern);
    if (!match) throw new Error(`Texte PLV manquant : ${id}`);
    const tagX = x ?? Number(match[1].match(/\bx="([^"]+)"/)?.[1]);
    if (!Number.isFinite(tagX)) throw new Error(`Position PLV invalide : ${id}`);
    let tag = match[1].replace(/\s+(?:textLength|lengthAdjust|display|font-size|font-weight|font-family|text-anchor|letter-spacing|style|x|y)="[^"]*"/g, "");
    // Style inline : prime sur les anciennes classes du template (y compris carré).
    const style = `font-family:${PLV_FONT};font-weight:${PLV_WEIGHT};font-size:${size}px;text-anchor:middle;letter-spacing:0px`;
    tag = tag.replace(/>$/, ` x="${tagX}" y="${ys[0] ?? 0}" style="${escapeXml(style)}"${values.length ? "" : ' display="none"'}>`);
    const content = values.length > 1
      ? values.map((value, i) => `<tspan x="${tagX}" y="${ys[i]}">${escapeXml(value)}</tspan>`).join("")
      : escapeXml(values[0] ?? "");
    svg = svg.replace(pattern, () => `${tag}${content}${match[2]}`);
  }
  if (!hasText(svg, "headline-4")) {
    svg = svg.replace(textPattern("headline-3"), (match) => `${match}${match.replace('id="headline-3"', 'id="headline-4"')}`);
  }
  for (let i = 0; i < 4; i++) {
    write(`headline-${i + 1}`, layout.lines[i] ? [layout.lines[i]] : [], [layout.baselines[i]], layout.fontSize, centerX);
  }
  // Reprendre les positions des libellés du template, sans modifier les flèches.
  const groups = [
    { ids: ["label-left"], value: settings.leftLabel, width: 205 },
    { ids: ["label-right-1", "label-right-2"], value: settings.rightLabel, width: 180 },
    { ids: ["label-bottom-1", "label-bottom-2"], value: settings.bottomLabel, width: 220 },
  ];
  const labelSize = format === "square" ? 40 : 43;
  for (const group of groups) {
    if (!group.ids.every(id => hasText(svg, id))) continue;
    const ys = group.ids.map(id => templateY(svg, id) ?? 0);
    const centerY = ys.reduce((a, b) => a + b, 0) / ys.length - labelSize * .32;
    const fitted = layoutPlvText(group.value, measure, {width: group.width, centerY, nominalSize: labelSize, maxLines: 2, lineHeight: .95, minReadableSize: 20});
    if (group.ids.length === 1) write(group.ids[0], fitted.lines, fitted.baselines, fitted.fontSize);
    else group.ids.forEach((id, i) => write(id, fitted.lines[i] ? [fitted.lines[i]] : [], [fitted.baselines[i]], fitted.fontSize));
  }
  return svg;
}

export function buildVisualSupportSvg(input: {
  format: "portrait" | "square";
  templateSvg: string;
  settings: VisualSupportSettings;
  qrDataUrl: string;
  logoDataUrl?: string;
  logoText?: string;
  backgroundImageDataUrl?: string;
  /** Optionnel dans le navigateur (police déjà chargée), obligatoire côté serveur pour la PLV. */
  plvMeasure?: Measure;
}) {
  const dimensions = VISUAL_SUPPORT_FORMATS[input.format];
  const isPokeFlyer = input.settings.templateId.startsWith("flyer-poke-");
  const isMealFlyer = input.settings.templateId === "flyer-repas-okado-g700-assombri";
  const isEditorialPoster = input.settings.templateId === "affiche-botanique" || input.settings.templateId === "affiche-elegance";
  const isGiftPoster = input.settings.templateId === "affiche-cadeau-v9" || isEditorialPoster;
  const isPlv = input.settings.templateId === "plv-personnalisable";
  const isTicketPoster = input.settings.templateId === "affiche-jeu-ticket";
  const isBasicPoster = input.settings.templateId === "affiche-basique";
  const headlineLines = isPlv || isBasicPoster ? [input.settings.headline] : isGiftPoster
    ? wrapVisualSupportHeadline(input.settings.headline, input.format, input.settings.templateId).slice(0, input.settings.templateId === "affiche-cadeau-v9" || input.settings.templateId === "affiche-botanique" ? 4 : 3)
    : lines(input.settings.headline, isPokeFlyer || isMealFlyer ? 2 : 3);
  let svg = input.templateSvg.replace(
    /(<title\b[^>]*>)[\s\S]*?(<\/title>)/,
    (_match, opening: string, closing: string) => `${opening}${escapeXml(headlineLines.join(" ").toLocaleUpperCase("fr-FR"))}${closing}`,
  );
  svg = setRootAttributes(svg, dimensions.width, dimensions.height, isBasicPoster ? "#171717" : input.settings.primaryColor);
  if (isTicketPoster) {
    svg = setElementFill(svg, "panneau", input.settings.secondaryColor);
  } else if (isBasicPoster) {
    svg = setElementFill(svg, "cadre-qr", input.settings.primaryColor, ["stroke"]);
  } else if (isGiftPoster) {
    if (!isEditorialPoster) svg = setElementOpacity(svg, "photo", 0.65);
  } else {
    svg = tintBackground(svg, input.settings.primaryColor, isPokeFlyer);
  }
  if (isPokeFlyer || isMealFlyer) {
    if (isPokeFlyer) svg = setPokeFlyerColors(svg, input.settings);
    svg = setPhoto(svg, input.backgroundImageDataUrl);
  }
  if (isPlv || isBasicPoster) {
    svg = setNaturalPlvText(svg, input.settings, input.format, input.plvMeasure ?? createPlvCanvasMeasure());
  } else {
    svg = setHeadline(svg, input.settings, input.format);
    svg = setLabels(svg, input.settings);
    if (input.settings.templateId === "affiche-botanique") {
      const bubbleLines = lines(input.settings.bubbleText ?? "De jolis\ncadeaux\nà gagner !", 3);
      for (let index = 0; index < 3; index += 1) {
        const id = `bubble-${index + 1}`;
        svg = replaceAutoWrappedTextElement(svg, id, bubbleLines[index] ?? "", 695 + (index - (bubbleLines.length - 1) / 2) * 36, 32, 190);
      }
    }
  }
  if (!isTicketPoster) svg = setLogo(svg, input.logoDataUrl, input.logoText, 1.15 * 1.1);
  svg = setQrCode(svg, input.qrDataUrl, input.settings.templateId === "plv-personnalisable" ? 12 : 5);
  return svg;
}
