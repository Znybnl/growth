import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import { selectWizardStep } from "./helpers/wizard-step";

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
});

test("la galerie s’ouvre à la création, reste repliée à la modification et conduit aux réglages", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-create&business=beauty");
  await selectWizardStep(page, 1);
  await page.getByLabel("Nom du jeu").fill("Campagne de recette");
  await selectWizardStep(page, 2);

  const gallery = page.locator("#wizard-appearance-templates");
  await expect(gallery).toHaveAttribute("open", "");
  await expect(gallery.getByTestId("game-template-card").first()).toBeVisible();
  await gallery.getByTestId("personalize-selected-template").click();
  await expect(gallery).not.toHaveAttribute("open", "");
  await expect(page.locator("#wizard-appearance-background-panel")).toBeInViewport();

  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=beauty");
  await selectWizardStep(page, 2);
  await expect(page.locator("#wizard-appearance-templates")).not.toHaveAttribute("open", "");
});

test("les cartes de modèle gardent leur format portrait et la grille s’adapte aux écrans", async ({ page }) => {
  for (const [width, height, expectedColumns] of [[390, 844, 2], [768, 1024, 3], [1280, 720, 3]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=beauty-rose&business=beauty");
    await selectWizardStep(page, 2);
    const gallery = page.locator("#wizard-appearance-templates");
    await gallery.locator("summary").click();
    const art = gallery.getByTestId("game-template-art").first();
    const card = art.locator("..");
    await expect(gallery.locator('button[aria-pressed="true"]')).toHaveCount(1);
    const ratio = await art.evaluate(element => {
      const { width: artWidth, height: artHeight } = element.getBoundingClientRect();
      return artWidth / artHeight;
    });
    expect(ratio).toBeGreaterThanOrEqual(0.52);
    expect(ratio).toBeLessThanOrEqual(0.61);
    const gridColumns = await card.locator("..").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length);
    expect(gridColumns).toBe(expectedColumns);
    await assertNoPageOverflow(page);
  }
});
