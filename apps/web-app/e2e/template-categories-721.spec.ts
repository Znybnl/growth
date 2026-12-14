import { expect, test } from "@playwright/test";
import { selectWizardStep } from "./helpers/wizard-step";
import { captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  await page.route("**/api/**", (route) => route.fulfill({ json: { campaign: { actions: [] }, suggestions: [], items: [], assets: {}, emailCount: 0 } }));
});

test("la galerie expose les catégories présentes pour les roues et tickets", async ({ page }) => {
  test.setTimeout(90_000);
  for (const mode of ["wizard-responsive-edit", "editor-prize-budget"]) {
    for (const template of ["classic", "scratch-nude-classic"]) {
      await page.goto(`/dev/template-rendering-proof?mode=${mode}&template=${template}&business=beauty`, { waitUntil: "domcontentloaded" });
      if (mode.startsWith("wizard")) {
        await selectWizardStep(page, 2);
        const appearanceGallery = page.locator("#wizard-appearance-templates");
        await appearanceGallery.locator("summary").click();
        await expect(appearanceGallery.getByTestId("template-filter-general")).toBeVisible();
        await expect(appearanceGallery.getByTestId("template-filter-all")).toHaveAttribute("aria-pressed", "true");
      } else {
        await expect(page.getByRole("heading", { name: "Autres modèles", exact: true })).toBeVisible();
        await expect(page.getByTestId("game-template-art").first()).toHaveCSS("height", "160px");
      }
    }
  }
});

test("Noël rose poudré est classé parmi les saisonniers et reste disponible selon le secteur", async ({ page }) => {
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=beauty", { waitUntil: "domcontentloaded" });
  await selectWizardStep(page, 2);
  const wheelGallery = page.locator("#wizard-appearance-templates");
  await wheelGallery.locator("summary").click();
  await wheelGallery.getByTestId("template-filter-seasonal").click();
  const christmasRose = wheelGallery.getByTestId("template-gallery-grid").getByRole("button", { name: /Noël rose poudré/ });
  await expect(christmasRose).toBeVisible();
  await expect(wheelGallery.getByTestId("template-gallery-grid").getByRole("button", { name: /Noël rose poudré/ })).toHaveCount(1);
  await christmasRose.click();
  await expect(christmasRose).toHaveAttribute("aria-pressed", "true");

  await page.goto("/dev/template-rendering-proof?mode=editor-prize-budget&template=classic&business=beauty", { waitUntil: "domcontentloaded" });
  const editorChristmasRose = page.locator('section[aria-labelledby="beauty-wheel-templates-title"]').getByRole("button", { name: /Noël rose poudré/ });
  await expect(editorChristmasRose).toBeVisible();

  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=retail", { waitUntil: "domcontentloaded" });
  await selectWizardStep(page, 2);
  const retailWheelGallery = page.locator("#wizard-appearance-templates");
  await retailWheelGallery.locator("summary").click();
  await retailWheelGallery.getByTestId("template-filter-seasonal").click();
  await expect(retailWheelGallery.getByTestId("template-gallery-grid").getByRole("button", { name: /Noël rose poudré/ })).toBeVisible();
});

test("@visual-1280 le ticket Noël rose poudré est dans Templates Beauté sans doublon", async ({ page }, testInfo) => {
  test.setTimeout(90_000);

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const mode of ["wizard-responsive-edit", "editor-prize-budget"]) {
      if (width === 390 && mode.startsWith("wizard")) await page.addInitScript(() => { window.open = () => null; });
      const assetsLoaded = mode === "editor-prize-budget"
        ? page.waitForResponse((response) => response.url().includes("/api/campaigns/template-proof-campaign/assets"))
        : null;
      await page.goto(`/dev/template-rendering-proof?mode=${mode}&template=scratch-nude-classic&business=beauty`, { waitUntil: "domcontentloaded" });
      if (assetsLoaded) await assetsLoaded;
      let gallery: import("@playwright/test").Locator;
      if (mode.startsWith("wizard")) {
        await selectWizardStep(page, 2);
        const appearanceGallery = page.locator("#wizard-appearance-templates");
        await appearanceGallery.locator("summary").click();
        await appearanceGallery.getByTestId("template-filter-seasonal").click();
        gallery = appearanceGallery.getByTestId("template-gallery-grid");
      } else {
        gallery = page.locator('section[aria-labelledby="beauty-scratch-templates-title"]');
      }
      const christmasRose = gallery.getByRole("button", { name: /Noël rose poudré/ });
      await expect(christmasRose).toBeVisible();
      await expect(gallery.getByRole("button", { name: /Noël rose poudré/ })).toHaveCount(1);
      await christmasRose.click();
      await expect(christmasRose).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByLabel("Couleur principale du ticket", { exact: true })).toHaveValue("#c6a0aa");
      // The compact wizard uses the toolbar preview flow for existing games.
      // Its integrated preview is deliberately hidden on mobile; the artwork is
      // checked below in the editor and in the desktop wizard preview.
      if (width === 390 && mode.startsWith("wizard")) {
        await expect(page.getByTestId("wizard-mobile-actions").getByRole("button", { name: "Aperçu", exact: true })).toBeVisible();
        continue;
      }
      const previewToggle = page.getByRole("button", { name: /Voir l.?aperçu/ });
      if (await previewToggle.count() && await previewToggle.isVisible()) await previewToggle.click();
      const nativeArtwork = mode.startsWith("wizard")
        ? page.frameLocator('iframe[data-replay-preview]').locator('img[data-template-art="scratch-christmas-rose"]')
        : page.locator('img[data-template-art="scratch-christmas-rose"]');
      await expect(nativeArtwork).toBeVisible();
      await expect.poll(() => nativeArtwork.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      if (width === 1280) {
        await page.setViewportSize({ width: 1280, height: 720 });
        await christmasRose.scrollIntoViewIfNeeded();
        await captureVisualAt1280(page, testInfo, `${mode}-beauty-christmas-rose-scratch`);
      }
    }
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  for (const mode of ["wizard-responsive-edit", "editor-prize-budget"]) {
    const assetsLoaded = mode === "editor-prize-budget"
      ? page.waitForResponse((response) => response.url().includes("/api/campaigns/template-proof-campaign/assets"))
      : null;
    await page.goto(`/dev/template-rendering-proof?mode=${mode}&template=scratch-nude-classic&business=retail`, { waitUntil: "domcontentloaded" });
    if (assetsLoaded) await assetsLoaded;
    if (mode.startsWith("wizard")) {
      await selectWizardStep(page, 2);
      const appearanceGallery = page.locator("#wizard-appearance-templates");
      await appearanceGallery.locator("summary").click();
      await appearanceGallery.getByTestId("template-filter-seasonal").click();
      await expect(appearanceGallery.getByTestId("template-gallery-grid").getByRole("button", { name: /Noël rose poudré/ })).toBeVisible();
    } else {
      await expect(page.getByTestId("classic-template-options").getByRole("button", { name: /Noël rose poudré/ })).toBeVisible();
    }
  }
});

