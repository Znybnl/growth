import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { BEAUTY_WHEEL_THEMES, beautyWheelDefaultBackground, beautyWheelLogoColor, beautyWheelLegibleText } from "../src/lib/beauty-wheel-themes";
import { beautyScratchTemplate } from "../src/lib/beauty-scratch-templates";
import { buildBeautyWheelSegmentColors } from "../src/lib/beauty-wheel-segments";
import { wheelPaletteForTemplate } from "../src/lib/campaign-defaults";
import { parseCampaignSetupInput } from "../src/lib/merchant-input";

test("le packaging Vercel inclut le nouveau fond Rose malgré l’exclusion globale WebP", () => {
  const ignore = readFileSync(resolve(process.cwd(), "../../.vercelignore"), "utf8");
  expect(ignore).toContain("*.webp");
  expect(ignore).toContain("!apps/web-app/public/images/wheel-templates/beauty-rose-satin.webp");
  expect(ignore).toContain("!apps/web-app/public/images/scratch-templates/*.webp");
  expect(readFileSync(resolve(process.cwd(), "public/images/wheel-templates/beauty-rose-satin.webp")).byteLength).toBe(53056);
});

test("Noir & Or remplace Éditorial chic sans changer son identifiant, le ticket ni les données sources", () => {
  const theme = BEAUTY_WHEEL_THEMES.find((item) => item.id === "beauty-editorial")!;
  expect(theme.name).toBe("Noir & Or");
  expect(BEAUTY_WHEEL_THEMES).toHaveLength(6);
  expect(theme.text).toBe("#e4c17c");
  expect(beautyWheelLogoColor(theme.id)).toBe("#f6e7c6");
  const scratch = beautyScratchTemplate("beauty-scratch-noir-or")!;
  expect(beautyWheelDefaultBackground(theme.id, { mode: "color", color: theme.background })).toBe(scratch.background);
  expect(scratch.name).toBe("Noir & Or Signature");
  expect(beautyWheelDefaultBackground(theme.id, { mode: "color", color: "#f4f0e8" })).toBeNull();
  const current = parseCampaignSetupInput({ title: "Test", gameType: "wheel", accent: {}, rewardRules: {}, presentation: { logo: {}, background: {}, heading: {}, button: {}, layout: {}, wheel: {}, poster: { wheel: {} }, email: {} } }, "fixture").presentation.wheel;
  const saved = { ...current };
  expect(wheelPaletteForTemplate(theme.id, current).rimColor).toBe("#b99a68");
  expect(current).toEqual(saved);
  for (let count = 2; count <= 8; count += 1) {
    const palette = buildBeautyWheelSegmentColors(theme.id, count, theme.primary, theme.secondary);
    expect(new Set(palette).size).toBeLessThanOrEqual(3);
    for (let index = 0; index < count; index += 1) {
      expect(palette[index]).not.toBe(palette[(index + 1) % count]);
      expect(beautyWheelLegibleText(palette[index], theme.text)).not.toBe(palette[index]);
    }
  }
});

for (const mode of ["preview", "public"]) {
  for (const width of [320, 390]) {
    test(`Noir & Or ${mode} ${width}px : titre or, logo ivoire, lots contrastés, roue centrée`, async ({ page }) => {
      await page.route("**/api/public/campaign/fixture-wheel-backgrounds?*", (route) => route.fulfill({ json: { campaign: { actions: [] } } }));
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/dev/beauty-wheel-backgrounds?template=beauty-editorial&mode=${mode}`);
      const surface = page.locator('[data-template-id="beauty-editorial"]');
      await expect(surface.getByRole("heading", { name: "Tournez la roue et tentez de gagner !" })).toHaveCSS("color", "rgb(228, 193, 124)");
      await expect(surface.getByText("VOTRE ÉTABLISSEMENT", { exact: true })).toHaveCSS("color", "rgb(246, 231, 198)");
      await expect(surface.getByTestId("beauty-wheel-rim")).toHaveCount(0);
      const noirRim = surface.getByTestId("noir-gold-wheel-rim");
      await expect(noirRim.locator("circle")).toHaveCount(5);
      await expect(noirRim.locator('[id$="-gold"] stop').nth(1)).toHaveAttribute("stop-color", "#b99a68");
      await expect(surface.getByTestId("noir-gold-wheel-pointer").locator("path").first()).toHaveAttribute("stroke-width", "2.4");
      const button = surface.getByRole("button", { name: "Jouer à la roue" });
      await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
      await expect(button.locator("svg")).toHaveCount(0);
      const surfaceBox = (await surface.boundingBox())!;
      const center = (await button.boundingBox())!;
      expect(center.x + center.width / 2).toBeCloseTo(surfaceBox.x + surfaceBox.width / 2, 0);
      const labels = surface.locator("svg text");
      expect(await labels.allTextContents()).toContain("-10%PROCHAINEVISITE");
      for (const label of await labels.all()) {
        const colors = await label.evaluate((node) => ({ text: node.getAttribute("fill"), segment: node.parentElement!.querySelector("path")!.getAttribute("fill") }));
        expect(colors.text).toBe(beautyWheelLegibleText(colors.segment!, "#e4c17c"));
      }
    });
  }
  test(`une campagne Éditorial chic enregistrée conserve son fond et ses couleurs explicites (${mode})`, async ({ page }) => {
    await page.route("**/api/public/campaign/fixture-wheel-backgrounds?*", (route) => route.fulfill({ json: { campaign: { actions: [] } } }));
    await page.goto(`/dev/beauty-wheel-backgrounds?template=beauty-editorial&mode=${mode}&background=legacy`);
    const surface = page.locator('[data-template-id="beauty-editorial"]');
    await expect(surface.locator("img[data-template-art]")).toHaveCount(0);
    await expect(surface.getByRole("heading", { name: "Tournez la roue et tentez de gagner !" })).toHaveCSS("color", "rgb(23, 22, 20)");
    await expect(surface.getByText("VOTRE ÉTABLISSEMENT", { exact: true })).toHaveCSS("color", "rgb(23, 22, 20)");
  });
}

for (const mode of ["preview", "public"]) {
  test(`Noir & Or reprend le contour et le pointeur de Noël traditionnel (${mode})`, async ({ page }) => {
    await page.route("**/api/public/campaign/fixture-wheel-backgrounds?*", (route) => route.fulfill({ json: { campaign: { actions: [] } } }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/dev/beauty-wheel-backgrounds?template=beauty-editorial&mode=${mode}`);
    const noirRim = page.getByTestId("noir-gold-wheel-rim");
    const noirPointer = page.getByTestId("noir-gold-wheel-pointer");
    await expect(noirRim).toBeVisible();
    await expect(noirPointer).toBeVisible();
    await expect(noirRim.locator("circle")).toHaveCount(5);
    await expect(noirRim.locator('[id$="-gold"] stop').nth(1)).toHaveAttribute("stop-color", "#b99a68");
    const noirSignature = await readGoldHardware(noirRim, noirPointer, '[data-testid="game-wheel-frame"]');
    expect(await noirRim.evaluate((node) => node.closest('[data-testid="noir-gold-wheel-rotor"]'))).toBeNull();
    expect(await noirPointer.evaluate((node) => node.closest('[data-testid="noir-gold-wheel-rotor"]'))).toBeNull();

    await page.goto(`/dev/christmas-wheels?template=christmas-traditional&mode=${mode}`);
    const christmasRim = page.getByTestId("christmas-wheel-rim");
    const christmasPointer = page.getByTestId("christmas-wheel-pointer");
    await expect(christmasRim.locator("circle")).toHaveCount(7);
    const christmasSignature = await readGoldHardware(christmasRim, christmasPointer, '[data-testid="christmas-wheel"]');

    expect(noirSignature.outerCircles).toEqual(christmasSignature.outerCircles);
    expect(noirSignature.rimHighlights).toEqual(christmasSignature.rimHighlights);
    expect(noirSignature.pointerPaths).toEqual(christmasSignature.pointerPaths);
    expect(noirSignature.pointerBounds).toEqual(christmasSignature.pointerBounds);
    expect(noirSignature.rimGradientStops).toEqual(christmasSignature.rimGradientStops);
    expect(noirSignature.pointerGradientStops).toEqual(christmasSignature.pointerGradientStops);
  });
}

async function readGoldHardware(rim: import("@playwright/test").Locator, pointer: import("@playwright/test").Locator, wheelSelector: string) {
  const outerCircles = await rim.locator("circle").evaluateAll((nodes) => nodes.slice(0, 5).map((node) => {
    const circle = node as SVGCircleElement;
    return [circle.getAttribute("cx"), circle.getAttribute("cy"), circle.getAttribute("r"), circle.getAttribute("stroke-width"), circle.getAttribute("stroke-opacity")];
  }));
  const rimHighlights = await rim.locator("path").evaluateAll((nodes) => nodes.map((node) => {
    const path = node as SVGPathElement;
    return [path.getAttribute("d"), path.getAttribute("stroke"), path.getAttribute("stroke-width"), path.getAttribute("opacity")];
  }));
  const rimGradientStops = await rim.locator('[id$="-gold"] stop').evaluateAll((nodes) => nodes.map((node) => (node as SVGStopElement).getAttribute("offset")));
  const pointerGradientStops = await rim.locator('[id$="-pointer"] stop').evaluateAll((nodes) => nodes.map((node) => (node as SVGStopElement).getAttribute("offset")));
  const pointerPaths = await pointer.locator("path").evaluateAll((nodes) => nodes.map((node) => {
    const path = node as SVGPathElement;
    return [path.getAttribute("d"), path.getAttribute("stroke"), path.getAttribute("stroke-width"), path.getAttribute("opacity")];
  }));
  const pointerBounds = await pointer.evaluate((node, selector) => {
    const wheel = node.closest(selector);
    if (!wheel) throw new Error(`Roue introuvable pour ${selector}`);
    const wheelBox = wheel.getBoundingClientRect();
    const pointerBox = node.getBoundingClientRect();
    return [
      Number(((pointerBox.x - wheelBox.x) / wheelBox.width).toFixed(3)),
      Number(((pointerBox.y - wheelBox.y) / wheelBox.height).toFixed(3)),
      Number((pointerBox.width / wheelBox.width).toFixed(3)),
      Number((pointerBox.height / wheelBox.height).toFixed(3)),
    ];
  }, wheelSelector);
  return { outerCircles, rimHighlights, rimGradientStops, pointerGradientStops, pointerPaths, pointerBounds };
}

test("miniatures Rose et Noir & Or : noms et fonds fidèles sans doublon", async ({ page }) => {
  await page.goto("/dev/beauty-wheel-backgrounds?mode=gallery");
  await expect(page.getByRole("button", { name: /Noir & Or/ })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Éditorial chic/ })).toHaveCount(0);
  const noir = page.getByRole("button", { name: /Noir & Or/ });
  await expect(noir.getByTestId("beauty-thumbnail-logo")).toHaveCSS("color", "rgb(246, 231, 198)");
  await expect(noir.locator("img")).toHaveAttribute("src", /beauty-noir-or/);
  await expect(page.getByRole("button", { name: /Rose poudré/ }).locator("img")).toHaveAttribute("src", /beauty-rose-satin/);
});
