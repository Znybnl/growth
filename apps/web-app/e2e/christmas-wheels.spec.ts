import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CHRISTMAS_WHEEL_THEMES } from "../src/lib/christmas-wheel-themes";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import { selectWizardStep } from "./helpers/wizard-step";
import { openWizardPreviewFrame } from "./helpers/wizard-preview";

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { campaign: { actions: [] }, suggestions: [], items: [], assets: {}, emailCount: 0 } }));
});

test("les six assets Noël sont servis et prévus dans le package Vercel", async ({ request }) => {
  for (const theme of CHRISTMAS_WHEEL_THEMES) {
    for (const suffix of ["", "-thumb"]) {
      const response = await request.get(`/images/wheel-templates/${theme.id}${suffix}.webp`);
      expect(response.ok()).toBe(true);
      expect(response.headers()["content-type"]).toContain("image/webp");
      expect((await response.body()).length).toBeLessThan(suffix ? 25_000 : 300_000);
    }
  }
  expect(readFileSync(resolve(__dirname, "../../../.vercelignore"), "utf8")).toContain("!apps/web-app/public/images/wheel-templates/christmas-*.webp");
});

for (const theme of CHRISTMAS_WHEEL_THEMES) {
  for (const width of [320, 390]) {
    test(`${theme.name} : vraie page mobile ${width}px et aperçu intégré`, async ({ page }, info) => {
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (/hydration|hydrated/i.test(message.text())) errors.push(message.text()); });
      await page.setViewportSize({ width, height: 740 });
      await page.goto(`/dev/christmas-wheels?template=${theme.id}&mode=public`);
      await expect(page.locator('[data-fixture-ready="true"]')).toHaveCount(1);
      const scene = page.getByTestId("christmas-wheel-scene");
      const experience = page.locator(".okado-public-experience");
      const artwork = experience.locator(`img[data-template-art="${theme.id}"]`);
      await expect(artwork).toHaveJSProperty("complete", true);
      expect(await artwork.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      const experienceBounds = (await experience.boundingBox())!;
      const artworkBounds = (await artwork.boundingBox())!;
      expect(artworkBounds.x).toBeCloseTo(experienceBounds.x, 0);
      expect(artworkBounds.y).toBeCloseTo(experienceBounds.y, 0);
      expect(artworkBounds.width).toBeCloseTo(experienceBounds.width, 0);
      expect(artworkBounds.height).toBeCloseTo(experienceBounds.height, 0);
      await expect(scene.locator(`img[data-template-art="${theme.id}"]`)).toHaveCount(0);
      await expect(scene.getByRole("heading")).toHaveText("JOUEZ & GAGNEZ");
      const button = scene.getByRole("button", { name: "Jouer à la roue" });
      await expect(button).toBeInViewport();
      await expect(button.locator("svg")).toHaveCount(0);
      const labelIds = await scene.locator("[data-segment-id]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-segment-id")));
      for (let i = 0; i < 4; i++) expect(labelIds).toContain(`christmas-prize-${i}`);
      const subtitle = (await scene.getByTestId("christmas-wheel-subtitle").boundingBox())!;
      const pointer = (await scene.getByTestId("christmas-wheel-pointer").boundingBox())!;
      expect(pointer.y).toBeGreaterThan(subtitle.y + subtitle.height);
      await assertNoPageOverflow(page);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: info.outputPath(`${theme.id}-public-${width}.png`), fullPage: true, caret: "initial" });
      const publicHeadingFont = await scene.getByRole("heading").evaluate(node => parseFloat(getComputedStyle(node).fontSize) / node.closest("section")!.clientWidth);
      await page.goto(`/dev/christmas-wheels?template=${theme.id}`);
      await expect(page.locator('[data-fixture-ready="true"]')).toHaveCount(1);
      await expect(page.locator(`img[data-template-art="${theme.id}"]`)).toHaveJSProperty("complete", true);
      const previewHeadingFont = await page.getByTestId("christmas-wheel-scene").getByRole("heading").evaluate(node => parseFloat(getComputedStyle(node).fontSize) / node.closest("section")!.clientWidth);
      expect(previewHeadingFont).toBeCloseTo(publicHeadingFont, 3);
      await page.getByTestId("wizard-phone-preview").screenshot({ path: info.outputPath(`${theme.id}-embedded-${width}.png`), caret: "initial" });
      expect(errors).toEqual([]);
    });
  }

  test(`${theme.name} : un seul tirage, disque animé et contour/pointeur fixes`, async ({ page }) => {
    await page.goto(`/dev/christmas-wheels?template=${theme.id}&mode=interaction`);
    await expect(page.locator('[data-fixture-ready="true"]')).toHaveCount(1);
    const button = page.getByRole("button", { name: "Jouer à la roue" });
    await button.click();
    await expect(page.getByTestId("action-count")).toHaveText("1");
    await button.click();
    await expect(button).toBeDisabled();
    await expect(page.getByTestId("christmas-wheel-rotor")).not.toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    for (const testId of ["christmas-wheel-rim", "christmas-wheel-pointer"]) {
      await expect(page.getByTestId(testId)).toHaveCSS("transform", "none");
      expect(await page.getByTestId(testId).evaluate(node => node.closest('[data-testid="christmas-wheel-rotor"]'))).toBeNull();
    }
    await expect(page.getByTestId("result-count")).toHaveText("1", { timeout: 7000 });
    await expect(page.getByTestId("action-count")).toHaveText("1");
  });
}

test("personnalisation texte/logo et remplacement du fond natif sans fuite entre templates", async ({ page }) => {
  await page.goto("/dev/christmas-wheels");
  await expect(page.locator('[data-fixture-ready="true"]')).toHaveCount(1);
  const scene = page.getByTestId("christmas-wheel-scene");
  await page.getByLabel("Titre de test").fill("Une belle surprise\npour vous");
  await page.getByLabel("Nom de test").fill("Maison Camille");
  await expect(scene.getByRole("heading")).toHaveText("Une belle surprise pour vous");
  await expect(scene).toContainText("Maison Camille");
  await page.getByLabel("Logo de test").selectOption("image");
  await expect(scene.locator("header img")).toHaveJSProperty("complete", true);
  await expect(scene.locator("header span")).toHaveCount(0);
  await page.getByLabel("Fond de test").selectOption("image");
  await expect(scene.locator("img[data-template-art]")).toHaveCount(0);
  await page.getByLabel("Modèle de test").selectOption("christmas-traditional");
  await expect(scene.locator("img[data-template-art]")).toHaveCount(0);
  await page.getByLabel("Fond de test").selectOption("native");
  await expect(scene.locator('img[data-template-art="christmas-traditional"]')).toHaveCount(1);
  await page.getByLabel("Couleur du titre").fill("#134e4a");
  await expect(scene.getByRole("heading")).toHaveCSS("color", "rgb(19, 78, 74)");
  await expect(scene.getByRole("heading")).toHaveCSS("-webkit-text-fill-color", "rgb(19, 78, 74)");
  await page.getByLabel("Fond de test").selectOption("color");
  await expect(scene.locator("img")).toHaveCount(1); // Logo only.
  await expect(scene).toHaveCSS("background-color", "rgb(224, 242, 254)");
});

test("#960 les descendantes du titre restent visibles dans les aperçus et sur la page publique", async ({ page }, info) => {
  test.setTimeout(90_000);
  type Issue960Case = {
    theme: (typeof CHRISTMAS_WHEEL_THEMES)[number];
    width: number;
    copy: "descenders" | "all-descenders" | "short";
    mode: "public" | "wizard";
  };
  const cases: Issue960Case[] = [];
  for (const theme of CHRISTMAS_WHEEL_THEMES) {
    const targetTemplate = theme.id === "christmas-traditional";
    const widths = targetTemplate ? [320, 390] : [390];
    const copies: Issue960Case["copy"][] = targetTemplate ? ["descenders", "all-descenders", "short"] : ["descenders"];
    const modes: Issue960Case["mode"][] = targetTemplate ? ["public", "wizard"] : ["public"];
    for (const width of widths) for (const copy of copies) for (const mode of modes) cases.push({ theme, width, copy, mode });
  }

  for (const { theme, width, copy, mode } of cases) {
    await page.setViewportSize({ width, height: 844 });
    const publicMode = mode === "public" ? "&mode=public" : "";
    await page.goto(`/dev/christmas-wheels?template=${theme.id}${publicMode}&copy=${copy}`);
    await expect(page.locator('[data-fixture-ready="true"]')).toHaveCount(1);
    const scene = page.getByTestId("christmas-wheel-scene");
    const title = scene.getByRole("heading", { level: 1 });
    const subtitle = scene.getByTestId("christmas-wheel-subtitle");
    const expectedTitle = copy === "short" ? "Jouez !" : copy === "descenders" ? "gippy gippy" : "gippy jgpqy";
    await expect(title).toHaveText(expectedTitle);
    await expect(subtitle).toHaveText(copy === "short" ? "Un cadeau" : "Tentez de gagner une séance de drainage offerte et bien d’autres surprises beauté pour votre prochaine visite.");
    const titleLineCount = await title.evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return new Set(Array.from(range.getClientRects(), rect => Math.round(rect.top * 100) / 100)).size;
    });
    expect(titleLineCount, `${theme.id} ${copy} ${mode} ${width}px`).toBe(copy === "short" ? 1 : 2);

    if (theme.id === "christmas-traditional" && copy !== "short") {
      await page.evaluate(() => document.fonts.ready);
      const verticalMetrics = await title.evaluate(element => {
        const style = getComputedStyle(element);
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d")!;
        context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const glyphs = context.measureText("gjpqy");
        return {
          cssFont: style.font,
          canvasFont: context.font,
          fontLoaded: document.fonts.check(context.font, "gjpqy"),
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: parseFloat(style.lineHeight),
          fontHeight: glyphs.fontBoundingBoxAscent + glyphs.fontBoundingBoxDescent,
          actualGlyphHeight: glyphs.actualBoundingBoxAscent + glyphs.actualBoundingBoxDescent,
        };
      });
      expect(verticalMetrics.lineHeight, JSON.stringify(verticalMetrics)).toBeGreaterThanOrEqual(verticalMetrics.fontHeight);
    }

    const spacing = await page.evaluate(() => {
      const scene = document.querySelector('[data-testid="christmas-wheel-scene"]')!;
      const title = scene.querySelector("h1")!;
      const subtitle = scene.querySelector('[data-testid="christmas-wheel-subtitle"]')!;
      return {
        gap: subtitle.getBoundingClientRect().top - title.getBoundingClientRect().bottom,
        sceneWidth: scene.getBoundingClientRect().width,
        expectedRatio: parseFloat(getComputedStyle(subtitle).marginTop) / scene.clientWidth,
      };
    });
    expect(spacing.gap / spacing.sceneWidth).toBeCloseTo(spacing.expectedRatio, 2);

    const sceneBox = (await scene.boundingBox())!;
    const titleBox = (await title.boundingBox())!;
    const subtitleBox = (await subtitle.boundingBox())!;
    const pointerBox = (await scene.getByTestId("christmas-wheel-pointer").boundingBox())!;
    expect(titleBox.y).toBeGreaterThanOrEqual(sceneBox.y);
    expect(subtitleBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height);
    expect(pointerBox.y).toBeGreaterThan(subtitleBox.y + subtitleBox.height);
    await scene.screenshot({ path: info.outputPath(`issue-960-${theme.id}-${copy}-${mode}-${width}.png`), caret: "initial" });
  }
});

test("@visual-1280 les trois modèles dans le vrai wizard, 1280×720 et 1280×600", async ({ page }, info) => {
  const warnings: string[] = [];
  page.on("console", message => {
    if (message.text().includes("/images/wheel-templates/christmas-") && /invalid.*position/i.test(message.text())) warnings.push(message.text());
  });
  for (const height of [720, 600]) {
    await page.setViewportSize({ width: 1280, height });
    await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=beauty");
    await selectWizardStep(page, 2);
    for (const theme of CHRISTMAS_WHEEL_THEMES) {
      const card = page.getByRole("button", { name: new RegExp(theme.name) });
      await card.scrollIntoViewIfNeeded(); await card.click();
      await expect(card.locator("img")).toHaveJSProperty("complete", true);
      await captureVisualAt1280(page, info, theme.id, height);
      await expect(page.getByTestId("wizard-footer").getByRole("button", { name: /Enregistrer/ })).toBeEnabled();
      const phone = await openWizardPreviewFrame(page);
      await expect(phone.getByRole("button", { name: "Jouer à la roue" })).toBeInViewport();
      await expect(phone.locator(`img[data-template-art="${theme.id}"]`)).toHaveJSProperty("complete", true);
      await captureVisualAt1280(page, info, `${theme.id}-apercu`, height);
      await page.keyboard.press("Escape");
    }
  }

  expect(warnings).toEqual([]);
});

test("fond Noël : couverture intégrale sur un mobile haut", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const theme of CHRISTMAS_WHEEL_THEMES) {
    await page.goto(`/dev/christmas-wheels?template=${theme.id}&mode=public`);
    await expect(page.locator('[data-fixture-ready="true"]')).toHaveCount(1);
    const experience = page.locator(".okado-public-experience");
    const scene = page.getByTestId("christmas-wheel-scene");
    const artwork = experience.locator(`img[data-template-art="${theme.id}"]`);
    await expect(artwork).toHaveJSProperty("complete", true);
    const experienceBounds = (await experience.boundingBox())!;
    const artworkBounds = (await artwork.boundingBox())!;
    expect(artworkBounds.y + artworkBounds.height).toBeGreaterThanOrEqual(experienceBounds.y + experienceBounds.height - 1);
    await expect(scene.locator(`img[data-template-art="${theme.id}"]`)).toHaveCount(0);
    const path = info.outputPath(`${theme.id}-mobile-fond-integral.png`);
    await page.screenshot({ path, fullPage: true, animations: "disabled" });
    await info.attach(`${theme.name} — mobile 390×844`, { path, contentType: "image/png" });
  }
});

test("@visual-1280 sélection dans l'éditeur classique et le wizard d'un commerce", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dev/template-rendering-proof?mode=editor-prize-budget&template=classic&business=retail");
  for (const theme of CHRISTMAS_WHEEL_THEMES) {
    const card = page.getByRole("button", { name: new RegExp(theme.name) });
    await card.scrollIntoViewIfNeeded(); await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(`img[data-template-art="${theme.id}"]`).first()).toHaveJSProperty("complete", true);
  }
  await captureVisualAt1280(page, info, "noel-editeur-classique");
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=retail");
  await selectWizardStep(page, 2);
  for (const theme of CHRISTMAS_WHEEL_THEMES) {
    const card = page.getByRole("button", { name: new RegExp(theme.name) });
    await card.scrollIntoViewIfNeeded(); await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
  }
  await captureVisualAt1280(page, info, "noel-wizard-commerce");
});
