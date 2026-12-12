import assert from "node:assert/strict";
import test from "node:test";

import { buildVisualSupportSvg } from "./visual-support-render.ts";
import { normalizeVisualSupportSettings, VISUAL_SUPPORT_FORMATS } from "./visual-supports.ts";

const settings = {
  templateId: "signature",
  backgroundColor: "#fff8ed",
  primaryColor: "#174b3a",
  accentColor: "#d2a449",
  fontFamily: "sans",
  logoMode: "text",
  logoText: "Maison",
  headline: "Une surprise",
  subtitle: "Jouez et gagnez",
  ctaText: "Scanner pour jouer",
  showQr: true,
};

const campaign = {
  id: "visual-fixture",
  title: "Jeu de test",
  subtitle: "Jouez",
  gameType: "wheel",
  logoText: "Maison",
  logoUrl: undefined,
  presentation: { wheel: { rimColor: "#d2a449" } },
};

test("les paramètres de support valident les champs autorisés et refusent les valeurs injectées", () => {
  assert.deepEqual(normalizeVisualSupportSettings(settings), settings);
  assert.equal(normalizeVisualSupportSettings({ ...settings, backgroundColor: '" onload="alert(1)' }), null);
  assert.equal(normalizeVisualSupportSettings({ ...settings, ctaText: "x".repeat(43) }), null);
  assert.equal(normalizeVisualSupportSettings({ ...settings, showQr: "true" }), null);
});

test("chaque format produit un SVG adapté et embarque la mécanique roue avec son lot", () => {
  for (const [format, dimensions] of Object.entries(VISUAL_SUPPORT_FORMATS)) {
    const svg = buildVisualSupportSvg({
      format,
      campaign,
      prizes: [{ id: "prize-1", label: "Cadeau & joie", probability: 50 }],
      settings,
      qrDataUrl: "data:image/png;base64,ZmFrZQ==",
    });
    assert.match(svg, new RegExp(`width="${dimensions.width}" height="${dimensions.height}"`));
    assert.match(svg, /CADEAU &amp;/);
    assert.match(svg, />JOIE</);
    assert.match(svg, /data:image\/png;base64/);
    assert.match(svg, /SCANNER POUR JOUER/);
  }
});

test("la publication ticket affiche un ticket, pas une roue, et peut masquer le QR", () => {
  const svg = buildVisualSupportSvg({
    format: "portrait",
    campaign: { ...campaign, gameType: "scratch" },
      prizes: [{ id: "prize-1", label: "Un cadeau", probability: 50 }],
    settings: { ...settings, showQr: false },
  });
  assert.match(svg, /TICKET CHANCEUX/);
  assert.match(svg, /GRATTEZ ICI/);
  assert.doesNotMatch(svg, /<image href=/);
});
