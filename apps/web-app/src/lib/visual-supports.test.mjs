import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { buildVisualSupportSvg } from "./visual-support-render.ts";
import {
  createDefaultVisualSupportSettings,
  normalizeCampaignVisualSupports,
  normalizeVisualSupportSettings,
  VISUAL_SUPPORT_FORMATS,
} from "./visual-supports.ts";

const templates = Object.fromEntries(await Promise.all(
  Object.entries(VISUAL_SUPPORT_FORMATS).map(async ([format, item]) => [
    format,
    await readFile(new URL(`../../public${item.assetPath}`, import.meta.url), "utf8"),
  ]),
));

const settings = createDefaultVisualSupportSettings();
const qrDataUrl = "data:image/png;base64,ZmFrZQ==";
const giftTemplate = await readFile(new URL("../../public/visual-supports/affiche-cadeau-v9.svg", import.meta.url), "utf8");

test("les paramètres valident les textes, les limites et la couleur principale", () => {
  assert.deepEqual(normalizeVisualSupportSettings(settings), settings);
  assert.equal(normalizeVisualSupportSettings({ ...settings, primaryColor: "\" onload=\"alert(1)" }), null);
  assert.equal(normalizeVisualSupportSettings({ ...settings, headline: "UN TITRE BEAUCOUP TROP LONG POUR VALIDER LA LIMITE" }), null);
  assert.equal(normalizeVisualSupportSettings({ ...settings, rightLabel: "LIGNE UNE\nLIGNE DEUX\nLIGNE TROIS" }), null);

  const legacy = normalizeCampaignVisualSupports({ portrait: settings, square: settings, story: settings });
  assert.deepEqual(legacy, { portrait: settings, square: settings });
});

test("les SVG portrait et carré conservent leurs dimensions et reçoivent le QR réel", () => {
  for (const [format, dimensions] of Object.entries(VISUAL_SUPPORT_FORMATS)) {
    const svg = buildVisualSupportSvg({
      format,
      templateSvg: templates[format],
      settings,
      qrDataUrl,
      logoText: "Maison & Fils",
    });

    assert.match(svg, new RegExp(`width="${dimensions.width}" height="${dimensions.height}"`));
    assert.match(svg, /style="color:#0401AD"/);
    assert.match(svg, /<text id="headline-1"[^>]*>JOUEZ POUR<\/text>/);
    assert.match(svg, /<text id="label-right-1"[^>]*>BATTERIE<\/text>/);
    assert.match(svg, /<text id="label-bottom-2"[^>]*>SURPRISES<\/text>/);
    assert.match(svg, /<image id="qr-image" href="data:image\/png;base64,ZmFrZQ=="/);
    assert.match(templates[format], /\.plv-headline[^}]*font-weight: 600; letter-spacing: 0px;/);
    assert.match(svg, new RegExp(`<text id="headline-1"[^>]*textLength="${Math.round(dimensions.width * 0.95)}" lengthAdjust="spacingAndGlyphs">`));
    assert.match(svg, /MAISON/);
    assert.match(svg, /&amp; FILS/);
    assert.doesNotMatch(svg, /example\.com|qr-modules/);
  }
});

test("les textes sont échappés et les lignes absentes sont masquées sans injecter de markup", () => {
  const safeSettings = {
    ...settings,
    primaryColor: "#7b2a88",
    headline: "A $&\nTENTEZ\nGAGNEZ",
    leftLabel: "",
    rightLabel: "UNE LIGNE",
    bottomLabel: "A&B",
  };
  const svg = buildVisualSupportSvg({
    format: "square",
    templateSvg: templates.square,
    settings: safeSettings,
    qrDataUrl,
  });

  assert.match(svg, /<text id="headline-1"[^>]*>A \$&amp;<\/text>/);
  assert.match(svg, /<text id="headline-2"[^>]*>TENTEZ<\/text>/);
  assert.match(svg, /<text id="label-left"[^>]*display="none"><\/text>/);
  assert.match(svg, /<text id="label-right-1"[^>]*>UNE LIGNE<\/text>/);
  assert.match(svg, /<text id="label-bottom-1"[^>]*>A&amp;B<\/text>/);
  assert.doesNotMatch(svg, /A \$A|<script/);
});

test("l’affiche cadeau utilise la zone image du SVG comme emplacement du logo", () => {
  const svg = buildVisualSupportSvg({
    format: "portrait",
    templateSvg: giftTemplate,
    settings: createDefaultVisualSupportSettings("portrait", "affiche-cadeau-v9"),
    qrDataUrl,
    logoText: "Votre enseigne",
  });

  assert.match(svg, /<image id="logo-image"[^>]*visibility="hidden"/);
  assert.match(svg, /<rect id="background"[^>]*fill="#F8F5EC"/);
  assert.match(svg, /<image id="photo"[^>]*opacity="0\.65"/);
  assert.match(svg, /<text id="merchant-logo"[^>]*x="397"[^>]*>[\s\S]*>VOTRE<\/tspan><tspan[^>]*>ENSEIGNE<\/tspan><\/text>/);
  assert.match(svg, /<image id="qr-image" href="data:image\/png;base64,ZmFrZQ=="/);
});
