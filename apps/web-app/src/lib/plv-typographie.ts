/** Mise en page PLV. Toutes les mesures sont en unités du viewBox, pas en pixels écran. */
export const PLV_FONT = 'Impact, "Arial Narrow", Arial, sans-serif';
export const PLV_WEIGHT = 500;
export const PLV_MARGIN = 50;
export const PLV_LINE_HEIGHT = 0.95;
export type InkMetrics = { width: number; ascent: number; descent: number };
export type Measure = (text: string, size: number) => InkMetrics;
export type Layout = { lines: string[]; fontSize: number; baselines: number[]; tooSmall: boolean };

/** Le découpage conserve les retours manuels et adapte les paragraphes à la largeur. */
export function layoutPlvText(value: string, measure: Measure, opts: {
  width: number; centerY: number; nominalSize: number; maxLines: number;
  lineHeight?: number; minReadableSize?: number;
}): Layout {
  const {width, centerY, nominalSize, maxLines, lineHeight = PLV_LINE_HEIGHT, minReadableSize = 60} = opts;
  let paragraphs = value.replaceAll('\r', '').toLocaleUpperCase('fr-FR').split('\n').map(line => line.trim().split(/\s+/u).filter(Boolean)).filter(words => words.length);
  if (!paragraphs.length) return {lines: [], fontSize: nominalSize, baselines: [], tooSmall: false};
  function wrap(size: number): string[] | null {
    const result: string[] = [];
    for (const words of paragraphs) {
      let line = '';
      for (const word of words) {
        if (measure(word, size).width > width) return null;
        const candidate = line ? `${line} ${word}` : word;
        if (measure(candidate, size).width <= width) line = candidate;
        else { result.push(line); line = word; if (result.length >= maxLines) return null; }
      }
      if (line) result.push(line);
      if (result.length > maxLines) return null;
    }
    return result.length <= maxLines ? result : null;
  }
  // Un texte temporairement invalide ne doit jamais faire planter l’aperçu.
  if (paragraphs.length > maxLines) paragraphs = [paragraphs.flat()];
  let size = nominalSize, lines = wrap(size);
  if (!lines) {
    // Recherche de la plus grande taille compatible. Pas de taille réduite si la taille nominale tient.
    let low = 0, high = nominalSize;
    for (let i = 0; i < 24; i++) {
      const middle = (low + high) / 2;
      if (wrap(middle)) low = middle; else high = middle;
    }
    size = Math.floor(low * 10) / 10;
    // Une mesure impossible ne doit pas interrompre le rendu de l'éditeur.
    lines = size > 0 ? wrap(size) : null;
    if (!lines) return {lines: [], fontSize: nominalSize, baselines: [], tooSmall: true};
  }
  const metrics = lines.map(line => measure(line, size));
  const offsets = [0];
  for (let i = 1; i < lines.length; i++) {
    offsets.push(offsets[i - 1] + Math.max(size * lineHeight, metrics[i - 1].descent + metrics[i].ascent + size * .055));
  }
  const top = Math.min(...metrics.map((m, i) => offsets[i] - m.ascent));
  const bottom = Math.max(...metrics.map((m, i) => offsets[i] + m.descent));
  const shift = centerY - (top + bottom) / 2;
  return {lines, fontSize: size, baselines: offsets.map(y => y + shift), tooSmall: size < minReadableSize};
}

/** Adaptateur navigateur. Charger la police AVANT de mesurer. Le contexte canvas
 * est centré, pour tenir compte des débords des glyphes (accents, etc.). */
export async function createPlvBrowserMeasure(font = PLV_FONT, weight = PLV_WEIGHT): Promise<Measure> {
  await document.fonts.load(`${weight} 125px ${font}`);
  await document.fonts.ready;
  return createPlvCanvasMeasure(font, weight);
}

/** Variante synchrone : appeler après chargement de la police. */
export function createPlvCanvasMeasure(font = PLV_FONT, weight = PLV_WEIGHT): Measure {
  if (typeof document === 'undefined') throw new Error('Mesure PLV côté serveur : fournir un adaptateur Measure.');
  const context = document.createElement('canvas').getContext('2d');
  if (!context) throw new Error('Canvas 2D indisponible');
  context.textAlign = 'center';
  return (text, size) => {
    context.font = `${weight} ${size}px ${font}`;
    const m = context.measureText(text);
    return {width: Math.max(m.width, 2 * m.actualBoundingBoxLeft, 2 * m.actualBoundingBoxRight), ascent: m.actualBoundingBoxAscent, descent: Math.max(0, m.actualBoundingBoxDescent)};
  };
}

/** À appeler sur le template PLV AVANT export, ou sur le résultat du moteur.
 * Ne modifie ni le logo, ni le QR, ni les flèches. N'utilise pas innerHTML. */
export function applyPlvHeadline(svg: SVGSVGElement, headline: string, measure: Measure, options: { margin?: number; lineHeight?: number; nominalSize?: number; centerY?: number; font?: string } = {}): Layout {
  const vb = svg.viewBox.baseVal;
  if (vb.width <= 0 || vb.height <= 0) throw new Error('viewBox invalide');
  const square = Math.abs(vb.width - vb.height) < 1;
  const margin = options.margin ?? PLV_MARGIN;
  if (margin < 0 || margin * 2 >= vb.width) throw new RangeError('Marge latérale invalide');
  const layout = layoutPlvText(headline, measure, {width: vb.width - 2 * margin, centerY: options.centerY ?? vb.y + (square ? 300 : 480) * vb.width / 1024, nominalSize: options.nominalSize ?? (square ? 96 : 125), maxLines: 4, lineHeight: options.lineHeight ?? PLV_LINE_HEIGHT});
  for (let i = 0; i < 4; i++) {
    let node = svg.querySelector<SVGTextElement>(`[id="headline-${i + 1}"]`);
    if (!node && i === 3) {
      const previous = svg.querySelector<SVGTextElement>('[id="headline-3"]');
      if (previous) { node = previous.cloneNode(true) as SVGTextElement; node.id = 'headline-4'; previous.after(node); }
    }
    if (!node) throw new Error(`headline-${i + 1} manquant`);
    node.removeAttribute('textLength'); node.removeAttribute('lengthAdjust');
    node.setAttribute('x', String(vb.x + vb.width / 2));
    node.setAttribute('y', String(layout.baselines[i] ?? 0));
    node.style.fontSize = `${layout.fontSize}px`;
    node.style.fontWeight = String(PLV_WEIGHT);
    node.style.fontFamily = options.font ?? PLV_FONT;
    node.style.letterSpacing = '0px';
    node.style.textAnchor = 'middle';
    node.textContent = layout.lines[i] ?? '';
    node.setAttribute('display', layout.lines[i] ? 'inline' : 'none');
  }
  const title = svg.querySelector('title');
  if (title) title.textContent = headline;
  return layout;
}
