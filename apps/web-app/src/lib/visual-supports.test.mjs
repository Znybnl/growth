import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { layoutPlvText } from "./plv-typographie.ts";
import { buildVisualSupportSvg } from "./visual-support-render.ts";
import {
  createDefaultVisualSupportSettings,
  normalizeCampaignVisualSupports,
  normalizeVisualSupportSettings,
  VISUAL_SUPPORT_FORMATS,
  VISUAL_SUPPORT_TEMPLATES,
} from "./visual-supports.ts";

const templates = Object.fromEntries(await Promise.all(
  Object.entries(VISUAL_SUPPORT_FORMATS).map(async ([format, item]) => [
    format,
    await readFile(new URL(`../../public${item.assetPath}`, import.meta.url), "utf8"),
  ]),
));

const measure = (text, size) => ({ width: text.length * size * 0.5, ascent: size * 0.7, descent: size * 0.1 });
const settings = createDefaultVisualSupportSettings();
const qrDataUrl = "data:image/png;base64,ZmFrZQ==";
const giftTemplate = await readFile(new URL("../../public/visual-supports/affiche-cadeau-v9.svg", import.meta.url), "utf8");

test("les retours manuels sont conservés dans les modèles PLV et basique", async () => {
  for (const id of ["plv-personnalisable", "affiche-basique"]) {
    const asset = id === "plv-personnalisable" ? templates.portrait : await readFile(new URL("../../public/visual-supports/affiche-basique.svg", import.meta.url), "utf8");
    const draft = { ...createDefaultVisualSupportSettings("portrait", id), headline: "JOUEZ POUR\nGAGNER\nDES\nGOODIES" };
    assert.ok(normalizeVisualSupportSettings(draft));
    const svg = buildVisualSupportSvg({ format: "portrait", templateSvg: asset, settings: draft, qrDataUrl, plvMeasure: measure });
    assert.match(svg, /id="headline-1"[^>]*>JOUEZ POUR<\/text>/);
    assert.match(svg, /id="headline-4"[^>]*>GOODIES<\/text>/);
  }
});

test("les flyers acceptent 50 caractères et le SVG Poké reste valide avec une seule ligne", async () => {
  for (const id of ["flyer-poke-graisse-700", "flyer-repas-okado-g700-assombri"]) {
    const templateSvg = await readFile(new URL(`../../public/visual-supports/${id}.svg`, import.meta.url), "utf8");
    for (const headline of ["GAGNEZ VOTRE PIZZA", "A".repeat(50), "PIZZA"]) {
      const settings = { ...createDefaultVisualSupportSettings("portrait", id), headline };
      assert.ok(normalizeVisualSupportSettings(settings));
      const svg = buildVisualSupportSvg({ format: "portrait", templateSvg, settings, qrDataUrl });
      assert.doesNotMatch(svg, /\/\s+display="none"\s*>/);
    }
  }
});

test("les modèles cadeau et Botanique affichent quatre lignes", async () => {
  for (const id of ["affiche-cadeau-v9", "affiche-botanique"]) {
    const templateSvg = await readFile(new URL(`../../public/visual-supports/${id}.svg`, import.meta.url), "utf8");
    const settings = { ...createDefaultVisualSupportSettings("portrait", id), headline: "JOUEZ\nET GAGNEZ\nUN BEAU\nCADEAU" };
    assert.ok(normalizeVisualSupportSettings(settings));
    const svg = buildVisualSupportSvg({ format: "portrait", templateSvg, settings, qrDataUrl });
    assert.match(svg, /id="headline-4"[^>]*>CADEAU<\/text>/);
  }
});

test("l’affiche basique conserve l’encre et le QR et personnalise son contour et son logo", async () => {
  const templateSvg = await readFile(new URL("../../public/visual-supports/affiche-basique.svg", import.meta.url), "utf8");
  const defaults = createDefaultVisualSupportSettings("portrait", "affiche-basique");
  assert.equal(defaults.primaryColor, "#000000");
  const settings = { ...defaults, primaryColor: "#A02538", headline: "JOUEZ\nET GAGNEZ" };
  assert.ok(normalizeVisualSupportSettings(settings));
  const svg = buildVisualSupportSvg({ format: "portrait", templateSvg, settings, qrDataUrl, logoText: "Votre enseigne", plvMeasure: measure });
  assert.match(svg, /id="cadre-qr"[^>]*stroke="#A02538"/);
  assert.match(svg, /style="color:#171717"/);
  assert.match(svg, /id="merchant-logo"/);
  assert.match(svg, /id="qr-image" href="data:image\/png;base64,ZmFrZQ=="/);
  assert.match(svg, /JOUEZ/);
  assert.match(svg, /Okado Oswald/);
  assert.doesNotMatch(svg, /L'Institut|id="qr-modules"/);
});

test("l’affiche basique partage le médaillon et la typographie du modèle 1, avec un titre centré entre logo et QR", async () => {
  const templateSvg = await readFile(new URL("../../public/visual-supports/affiche-basique.svg", import.meta.url), "utf8");
  const settings = { ...createDefaultVisualSupportSettings("portrait", "affiche-basique"), headline: "JOUEZ POUR GAGNER DE TRÈS BEAUX CADEAUX EN BOUTIQUE" };
  const svg = buildVisualSupportSvg({ format: "portrait", templateSvg, settings, qrDataUrl, logoText: "Votre enseigne", plvMeasure: measure });
  assert.ok(normalizeVisualSupportSettings(settings));
  assert.match(svg, /text:not\(#merchant-logo\)/);
  assert.match(svg, /id="top-circle" cx="397" cy="109\.35" r="58\.15"/);
  assert.ok(Math.abs(58.15 / 794 - 75 / 1024) < 0.0001);
  assert.match(svg, /id="merchant-logo"[^>]*font-family="Anton, Impact/);
  const headline = [...svg.matchAll(/<text id="headline-\d"[^>]*>/g)].map((item) => item[0]).filter((tag) => !tag.includes('display="none"'));
  assert.ok(headline.length >= 2 && headline.length <= 4);
  assert.ok(headline.every((tag) => /font-family:Impact/.test(tag) && /font-weight:500/.test(tag) && !/textLength|lengthAdjust/.test(tag)));
  const ys = headline.map((tag) => Number(tag.match(/\by="([\d.]+)"/)[1]));
  const fontSize = Number(headline[0].match(/font-size:([\d.]+)px/)[1]);
  const centerY = (ys[0] - fontSize * 0.7 + ys.at(-1) + fontSize * 0.1) / 2;
  assert.ok(Math.abs(centerY - (167.5 + 637) / 2) < 0.001);
  const imageSvg = buildVisualSupportSvg({ format: "portrait", templateSvg, settings, qrDataUrl, logoDataUrl: "data:image/png;base64,ZmFrZQ==", plvMeasure: measure });
  assert.match(imageSvg, /<image id="merchant-logo"[^>]*clip-path="url\(#merchant-logo-clip\)"/);
  const noLogoSvg = buildVisualSupportSvg({ format: "portrait", templateSvg, settings, qrDataUrl, plvMeasure: measure });
  assert.doesNotMatch(noLogoSvg, /id="merchant-logo"/);
});

test("l’affiche ticket personnalise son texte, ses couleurs et le QR de la campagne", async () => {
  const templateSvg = await readFile(new URL("../../public/visual-supports/affiche-jeu-ticket.svg", import.meta.url), "utf8");
  const draft = { ...createDefaultVisualSupportSettings("portrait", "affiche-jeu-ticket"), headline: "UN REPAS OFFERT\nET DES CADEAUX", primaryColor: "#112233", secondaryColor: "#AABBCC", templateSecondaryColors: { "affiche-jeu-ticket": "#AABBCC" } };
  const saved = normalizeVisualSupportSettings(draft);
  assert.equal(saved.templateSecondaryColors["affiche-jeu-ticket"], "#AABBCC");
  const svg = buildVisualSupportSvg({ format: "portrait", templateSvg, settings: saved, qrDataUrl });
  assert.match(svg, /style="color:#112233"/);
  assert.match(svg, /id="panneau"[^>]*fill="#AABBCC"/);
  assert.match(svg, /UN REPAS OFFERT/);
  assert.match(svg, /ET DES CADEAUX/);
  assert.match(svg, /id="qr-image" href="data:image\/png;base64,ZmFrZQ=="/);
  assert.doesNotMatch(svg, /À TABLE|id="qr-modules"/);
  assert.match(svg, /LE QR CODE/);
  const withLogo = buildVisualSupportSvg({ format: "portrait", templateSvg, settings: saved, qrDataUrl, logoText: "Votre enseigne", logoDataUrl: "data:image/png;base64,ZmFrZQ==" });
  assert.doesNotMatch(withLogo, /id="(?:merchant-logo|logo-image|logo-background)"/);
});

test("Botanique et Élégance conservent le logo et la bulle est enregistrable", async () => {
  for (const id of ["affiche-botanique", "affiche-elegance"]) {
    const templateSvg = await readFile(new URL(`../../public/visual-supports/${id}.svg`, import.meta.url), "utf8");
    const draft = { ...createDefaultVisualSupportSettings("portrait", id), bubbleText: "Votre\nCADEAU & VOUS" };
    const saved = normalizeVisualSupportSettings(draft);
    assert.equal(saved.bubbleText, draft.bubbleText);
    assert.equal(normalizeVisualSupportSettings({ ...draft, bubbleText: "x".repeat(19) }), null);
    const svg = buildVisualSupportSvg({ format: "portrait", templateSvg, settings: saved, qrDataUrl, logoText: "Ma boutique" });
    assert.match(svg, /id="merchant-logo"/);
    assert.equal(svg.match(/<svg\b[^>]*id="qr-viewport"[^>]*>/)?.[0], giftTemplate.match(/<svg\b[^>]*id="qr-viewport"[^>]*>/)?.[0]);
    if (id === "affiche-elegance") assert.match(svg, /id="qr-card" transform="translate\(-190 0\)"/);
    else assert.match(svg, /<g id="qr-card">/);
    assert.match(svg, /id="headline-text"[^>]*style="font-size:72px"/);
    assert.match(svg, /id="qr-image" href="data:image\/png;base64,ZmFrZQ=="/);
    assert.match(svg, /id="footer-bg" x="0" y="938"/);
    if (id === "affiche-botanique") {
      assert.match(svg, /CADEAU &amp; VOUS/);
      assert.match(svg, /font-size="32" text-anchor="middle"><text id="bubble-1"/);
    }
  }
});

test("l’affiche cadeau centre chaque ligne du titre", () => {
  assert.match(giftTemplate, /id="headline-text"[^>]*text-anchor="middle"/);
  for (const id of [1, 2, 3]) assert.match(giftTemplate, new RegExp(`<text id="headline-${id}" x="397"`));
});

test("les titres longs des deux modèles restent enregistrables et tiennent sur trois lignes", async () => {
  for (const id of ["affiche-botanique", "affiche-elegance"]) {
    const templateSvg = await readFile(new URL(`../../public/visual-supports/${id}.svg`, import.meta.url), "utf8");
    const draft = { ...createDefaultVisualSupportSettings("portrait", id), headline: "UN MERVEILLEUX CADEAU POUR TOUS LES CLIENTS DE LA BOUTIQUE" };
    const saved = normalizeVisualSupportSettings(draft);
    assert.ok(saved);
    const svg = buildVisualSupportSvg({ format: "portrait", templateSvg, settings: saved, qrDataUrl });
    assert.match(svg, /BOUTIQUE/);
  }
});

test("les paramètres valident les textes, les limites et la couleur principale", () => {
  assert.deepEqual(normalizeVisualSupportSettings(settings), settings);
  assert.equal(normalizeVisualSupportSettings({ ...settings, primaryColor: "\" onload=\"alert(1)" }), null);
  assert.equal(normalizeVisualSupportSettings({ ...settings, headline: "A".repeat(151) }), null);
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
      plvMeasure: measure,
      logoText: "Maison & Fils",
    });

    assert.match(svg, new RegExp(`width="${dimensions.width}" height="${dimensions.height}"`));
    assert.match(svg, /style="color:#0401AD"/);
    assert.match(svg, /<text id="headline-1"[^>]*>JOUEZ POUR/);
    assert.match(svg, /<text id="label-right-1"[^>]*>BATTERIE<\/text>/);
    assert.match(svg, /<text id="label-bottom-2"[^>]*>SURPRISES<\/text>/);
    assert.match(svg, /<image id="qr-image" href="data:image\/png;base64,ZmFrZQ=="/);
    assert.match(templates[format], /\.plv-headline[^}]*font-weight: 500; letter-spacing: 0px;/);
    assert.doesNotMatch(svg.match(/<text id="headline-1"[^>]*>/)?.[0] ?? "", /textLength|lengthAdjust/);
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
    plvMeasure: measure,
  });

  assert.match(svg, /A \$&amp;/);
  assert.match(svg, /TENTEZ/);
  assert.match(svg, /GAGNEZ/);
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

test("les modèles avec logo appliquent la même taille et le même masque", async () => {
  for (const [format, entries] of Object.entries(VISUAL_SUPPORT_TEMPLATES)) {
    for (const template of entries) {
      if (template.id === "affiche-jeu-ticket") continue;
      const source = await readFile(new URL(`../../public${template.assetPath}`, import.meta.url), "utf8");
      const base = createDefaultVisualSupportSettings(format, template.id);
      const withText = buildVisualSupportSvg({ format, templateSvg: source, settings: base, qrDataUrl, logoText: "Votre enseigne", plvMeasure: measure });
      const textLogo = withText.match(/<text id="merchant-logo"[^>]*>([\s\S]*?)<\/text>/)?.[0];
      assert.ok(textLogo, `${template.id}/${format} doit afficher le logo texte`);
      assert.match(textLogo, /font-weight="700"/);
      assert.doesNotMatch(textLogo, /textLength|lengthAdjust/);
      const withImage = buildVisualSupportSvg({ format, templateSvg: source, settings: base, qrDataUrl, logoDataUrl: "data:image/png;base64,ZmFrZQ==", plvMeasure: measure });
      const imageLogo = withImage.match(/<image id="(?:merchant-logo|logo-image)"[^>]*>/)?.[0];
      assert.ok(imageLogo, `${template.id}/${format} doit afficher le logo image`);
      assert.match(imageLogo, /clip-path="url\(#merchant-logo-clip\)"/);
    }
  }
});


test("une mesure de titre impossible ne provoque pas de plantage", () => {
  const result = layoutPlvText("TITRE", () => ({width: 10000, ascent: 1, descent: 0}), {width: 100, centerY: 100, nominalSize: 125, maxLines: 4});
  assert.equal(result.tooSmall, true);
  assert.deepEqual(result.lines, []);
});
