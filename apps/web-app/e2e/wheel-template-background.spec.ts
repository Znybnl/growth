import { expect, test } from "@playwright/test";
import { enforceMinimumWheelPrizeLabelFontSize, fittedWheelLabelFontSize } from "../src/lib/wheel-labels";

import {
  DEFAULT_COCORICO_DUO_YELLOW,
  DEFAULT_COCORICO_DUO_BLUE,
  wheelBackgroundAfterPrimaryColorChange,
  DEFAULT_CLASSIC_WHEEL_PRIMARY_COLOR,
  DEFAULT_ROSE_INSTITUT_BACKGROUND_COLOR,
  campaignWheelBlockSpacingPx,
  deriveLighterHex,
  dynamicWheelLightSegmentColor,
  wheelPaletteForTemplate,
  wheelBackgroundForTemplate,
  wheelBackgroundForTemplateSelection,
  wheelHeadingColorForTemplateSelection,
  wheelHeadingFontForTemplateSelection,
  wheelLogoColorForTemplateSelection,
} from "../src/lib/campaign-defaults";

test("un espacement réglé à zéro garde un dégagement structurel avant la roue", () => {
  expect(campaignWheelBlockSpacingPx(0)).toBe(24);
  expect(campaignWheelBlockSpacingPx(12)).toBe(24);
  expect(campaignWheelBlockSpacingPx(24)).toBe(24);
  expect(campaignWheelBlockSpacingPx(25)).toBe(25);
  expect(campaignWheelBlockSpacingPx(80)).toBe(80);
});

test("la taille de référence des libellés de roue reste au minimum 25 px avant ajustement local", () => {
  for (const currentSize of [17, 20, 22, 23, 24, 25]) {
    expect(enforceMinimumWheelPrizeLabelFontSize(currentSize)).toBe(25);
  }
  expect(enforceMinimumWheelPrizeLabelFontSize(26)).toBe(26);
  expect(enforceMinimumWheelPrizeLabelFontSize(30)).toBe(30);
});

test("seul un libellé trop large réduit sa police, sans agrandissement ni étirement", () => {
  const size = (width: number, height = 20) => fittedWheelLabelFontSize(25, width, height, 194, 100.8, 304, 45);
  expect(size(80)).toBe(25);
  expect(size(120)).toBe(25);
  expect(size(190, 64)).toBeLessThan(25);
  expect(size(190, 64)).toBeGreaterThan(20);
  expect(size(0)).toBe(25);
  expect(fittedWheelLabelFontSize(30,80,20,194,100.8,304,45)).toBe(30);
});

test("Dynamique ne reprend pas le fond jaune de Bicolore à sa première sélection", () => {
  expect(wheelBackgroundForTemplateSelection("classic", DEFAULT_COCORICO_DUO_YELLOW)).toBe("#ffffff");
  expect(wheelBackgroundForTemplateSelection("classic", "#2563eb")).toBe("#ffffff");
});

test("Dynamique éclaircit ses segments clairs par défaut sans écraser une couleur secondaire choisie", () => {
  const primary = DEFAULT_CLASSIC_WHEEL_PRIMARY_COLOR;
  const legacyLight = deriveLighterHex(primary);
  const updatedLight = deriveLighterHex(primary, 0.7);
  expect(wheelPaletteForTemplate("classic", {
    rimColor: legacyLight,
    winColor: "#ffffff",
    alternateWinColor: "#ffffff",
    loseColor: primary,
    alternateLoseColor: legacyLight,
  }).alternateLoseColor).toBe(updatedLight);
  expect(dynamicWheelLightSegmentColor(primary, legacyLight)).toBe(updatedLight);
  expect(dynamicWheelLightSegmentColor(primary, updatedLight)).toBe(updatedLight);
  expect(dynamicWheelLightSegmentColor(primary, "#f0dcbb")).toBe("#f0dcbb");
});

test("Signature démarre sur un fond neutre et chaque modèle a sa couleur de titre", () => {
  expect(wheelBackgroundForTemplateSelection("restaurant-pop", "#003cb9")).toBe("#fffdfa");
  expect(wheelBackgroundForTemplateSelection("signature-glossy", "#003cb9")).toBe("#fffdfa");
  expect(wheelPaletteForTemplate("restaurant-pop", {
    rimColor: "#ffffff", winColor: "#ffffff", alternateWinColor: "#ffffff",
    loseColor: "#003cb9", alternateLoseColor: "#ffffff",
  }).winColor).toBe("#faf9f7");
  expect(wheelPaletteForTemplate("signature-glossy", {
    rimColor: "#ffffff", winColor: "#ffffff", alternateWinColor: "#ffffff",
    loseColor: "#003cb9", alternateLoseColor: "#ffffff",
  }).winColor).toBe("#faf9f7");
  expect(wheelHeadingColorForTemplateSelection("classic", "#1b2842")).toBe("#ffffff");
  expect(wheelHeadingColorForTemplateSelection("restaurant-pop", "#ffffff")).toBe("#1b2842");
  expect(wheelHeadingColorForTemplateSelection("signature-glossy", "#ffffff")).toBe("#1b2842");
  expect(wheelBackgroundForTemplate("restaurant-pop", "#ced9e8")).toBe("#ced9e8");
});

test("Moderne utilise un logo blanc et Dynamique démarre avec Poppins", () => {
  expect(wheelLogoColorForTemplateSelection("cocorico-wheel", "#1b2842")).toBe("#ffffff");
  expect(wheelLogoColorForTemplateSelection("cocorico-duo-wheel", "#1b2842")).toBe("#1b2842");
  expect(wheelHeadingFontForTemplateSelection("classic", "fredoka")).toBe("poppins");
  expect(wheelHeadingFontForTemplateSelection("cocorico-wheel", "fredoka")).toBe("fredoka");
});

test("Éclat initialise son fond rose après un template sombre", () => {
  expect(wheelBackgroundForTemplateSelection("rose-institut", "#171126")).toBe(
    DEFAULT_ROSE_INSTITUT_BACKGROUND_COLOR,
  );
  expect(wheelBackgroundForTemplateSelection("rose-institut", "#24183a")).toBe(
    DEFAULT_ROSE_INSTITUT_BACKGROUND_COLOR,
  );
});

test("les fonds personnalisés enregistrés restent inchangés au chargement", () => {
  expect(wheelBackgroundForTemplate("classic", DEFAULT_COCORICO_DUO_YELLOW)).toBe(DEFAULT_COCORICO_DUO_YELLOW);
  expect(wheelBackgroundForTemplate("classic", "#aabbcc")).toBe("#aabbcc");
  expect(wheelBackgroundForTemplateSelection("cocorico-duo-wheel", "#ffffff")).toBe(DEFAULT_COCORICO_DUO_BLUE);
});

test("Bicolore lie son fond par défaut à sa couleur principale et conserve les fonds personnalisés", () => {
  expect(wheelBackgroundForTemplate("cocorico-duo-wheel", DEFAULT_COCORICO_DUO_YELLOW, "#125634")).toBe("#125634");
  expect(wheelBackgroundForTemplate("cocorico-duo-wheel", "#ffffff", "#125634")).toBe("#125634");
  expect(wheelBackgroundForTemplate("cocorico-duo-wheel", "#e8dccc", "#125634")).toBe("#e8dccc");
  expect(wheelBackgroundForTemplateSelection("cocorico-duo-wheel", "#fffdfa", "#125634")).toBe("#125634");
  expect(wheelBackgroundAfterPrimaryColorChange("cocorico-duo-wheel", "#125634", "#125634", "#456789")).toBe("#456789");
  expect(wheelBackgroundAfterPrimaryColorChange("cocorico-duo-wheel", "#e8dccc", "#125634", "#456789")).toBe("#e8dccc");
  expect(wheelBackgroundAfterPrimaryColorChange("classic", "#125634", "#125634", "#456789")).toBe("#125634");
});
