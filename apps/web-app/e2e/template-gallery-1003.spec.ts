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
  await expect(gallery.getByTestId("template-summary-artwork")).toBeVisible();
  await expect(gallery.getByText("Modifier le modèle", { exact: true })).toBeVisible();
  await expect(page.locator("#wizard-appearance-background-panel")).toBeInViewport();
  await selectWizardStep(page, 1);
  await selectWizardStep(page, 2);
  await expect(page.locator("#wizard-appearance-templates")).not.toHaveAttribute("open", "");

  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=beauty");
  await selectWizardStep(page, 2);
  await expect(page.locator("#wizard-appearance-templates")).not.toHaveAttribute("open", "");
  const summaryArtwork = page.locator("#wizard-appearance-templates").getByTestId("template-summary-artwork");
  await expect(summaryArtwork).toBeVisible();
  const selectedWheel = summaryArtwork.getByTestId("wheel-template-thumbnail-classic");
  await expect(selectedWheel).toBeVisible();
  const [frameBounds, wheelBounds] = await Promise.all([summaryArtwork.boundingBox(), selectedWheel.boundingBox()]);
  expect(wheelBounds!.x).toBeGreaterThanOrEqual(frameBounds!.x - 3);
  expect(wheelBounds!.y).toBeGreaterThanOrEqual(frameBounds!.y - 3);
  expect(wheelBounds!.x + wheelBounds!.width).toBeLessThanOrEqual(frameBounds!.x + frameBounds!.width + 3);
  expect(wheelBounds!.y + wheelBounds!.height).toBeLessThanOrEqual(frameBounds!.y + frameBounds!.height + 3);
  await expect(page.locator("#wizard-appearance-templates").getByText("Modifier le modèle", { exact: true })).toBeVisible();
});

test("les cartes de modèle gardent leur format portrait et la grille s’adapte aux écrans", async ({ page }) => {
  for (const [width, height, expectedColumns] of [[320, 740, 2], [390, 844, 2], [768, 1024, 3], [1280, 720, 3], [1920, 1080, 5]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=beauty-rose&business=beauty");
    await selectWizardStep(page, 2);
    const gallery = page.locator("#wizard-appearance-templates");
    await gallery.locator("summary").click();
    const art = gallery.getByTestId("game-template-art").first();
    const card = art.locator("..");
    await expect(gallery.getByTestId("template-gallery-grid").locator('button[aria-pressed="true"]')).toHaveCount(1);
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

test("la miniature Sunset Drive agrandit ses textes et remonte la roue", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=retail");
  await selectWizardStep(page, 2);

  const gallery = page.locator("#wizard-appearance-templates");
  await gallery.locator("summary").click();
  await gallery.getByTestId("template-filter-thematic").click();
  const card = gallery.getByRole("button", { name: /Sunset Drive/ });
  const art = card.getByTestId("wheel-template-thumbnail-travel-sunset-drive");
  await expect(art.getByTestId("template-sample-brand")).toHaveCSS("font-size", "9px");
  await expect(art.getByTestId("template-sample-heading")).toHaveCSS("font-size", "20px");
  await expect(art.getByTestId("template-sample-heading")).toHaveCSS("margin-top", "0px");
  await expect(art.getByTestId("template-sample-heading")).toHaveText("JOUEZ & GAGNEZ");
  const sunsetFont = await art.getByTestId("template-sample-heading").evaluate(element => getComputedStyle(element).fontFamily);
  expect(sunsetFont).toContain("Inter");
  expect(sunsetFont).not.toContain("DM Sans");
  await expect(art.getByTestId("template-sample-heading")).toHaveCSS("font-style", "italic");
  await expect(art.getByTestId("template-sample-heading")).toHaveCSS("font-weight", "900");
  await expect(art.getByTestId("template-sample-subtitle")).toHaveText("De belles surprises pour votre prochaine visite");
  await expect(art.getByTestId("template-sample-subtitle")).toHaveCSS("font-size", "10px");
  await expect(art.getByTestId("template-sample-subtitle")).toHaveCSS("margin-top", "8px");
  await expect(art.locator('[data-gallery-art="wheel"]')).toHaveCSS("margin-bottom", "12px");
});

test("toutes les miniatures de roue harmonisent le texte, son centrage et la garde basse sur cinq colonnes", async ({ page }, info) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=beauty");
  await selectWizardStep(page, 2);

  const gallery = page.locator("#wizard-appearance-templates");
  await gallery.locator("summary").click();
  const grid = gallery.getByTestId("template-gallery-grid");
  const columns = await grid.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length);
  expect(columns).toBe(5);
  await page.screenshot({ path: info.outputPath("roues-cinq-colonnes-1920x1080.png"), animations: "disabled" });

  const cards = await grid.getByTestId("game-template-card").all();
  expect(cards.length).toBeGreaterThan(10);
  for (const card of cards) {
    const art = card.getByTestId("game-template-art");
    await expect(art.getByTestId("template-sample-brand")).toHaveCSS("font-size", "9px");
    const heading = art.getByTestId("template-sample-heading");
    await expect(heading).toHaveCSS("font-size", "20px");
    await expect(heading).toHaveCSS("margin-top", "0px");
    const subtitle = art.getByTestId("template-sample-subtitle");
    await expect(subtitle).toHaveCSS("font-size", "10px");
    await expect(subtitle).toHaveCSS("margin-top", "8px");
    const isHoliday = await art.locator('[data-testid^="wheel-template-thumbnail-christmas-"], [data-testid="wheel-template-thumbnail-halloween-gold"]').count() > 0;
    await expect(heading).toHaveText("JOUEZ & GAGNEZ");
    if (!isHoliday) {
      await expect(subtitle).toHaveText("De belles surprises pour votre prochaine visite");
    }
    const wheel = art.locator('[data-gallery-art="wheel"]');
    await expect(wheel).toBeVisible();
    const [artBounds, wheelBounds, brandBounds, headingBounds, subtitleBounds] = await Promise.all([art.boundingBox(), wheel.boundingBox(), art.getByTestId("template-sample-brand").boundingBox(), heading.boundingBox(), subtitle.boundingBox()]);
    expect(Math.abs(artBounds!.y + artBounds!.height - wheelBounds!.y - wheelBounds!.height - 12)).toBeLessThanOrEqual(1);
    const targetCenter = (brandBounds!.y + brandBounds!.height + wheelBounds!.y) / 2;
    const copyCenter = (headingBounds!.y + subtitleBounds!.y + subtitleBounds!.height) / 2;
    expect(Math.abs(copyCenter - targetCenter)).toBeLessThanOrEqual(4);
  }
});

test("toutes les miniatures de ticket harmonisent la typographie et les espacements", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=scratch-nude-classic&business=beauty");
  await selectWizardStep(page, 2);

  const gallery = page.locator("#wizard-appearance-templates");
  await gallery.locator("summary").click();
  const cards = await gallery.getByTestId("template-gallery-grid").getByTestId("game-template-card").all();
  expect(cards.length).toBeGreaterThan(10);
  for (const card of cards) {
    const art = card.getByTestId("game-template-art");
    await expect(art.getByTestId("template-sample-brand")).toHaveCSS("font-size", "9px");
    const heading = art.getByTestId("template-sample-heading");
    await expect(heading).toHaveCSS("font-size", "20px");
    await expect(heading).toHaveCSS("margin-top", "0px");
    const subtitleArt = art.getByTestId("template-sample-subtitle-art");
    const subtitle = art.getByTestId("template-sample-subtitle");
    const isHoliday = await art.locator('[data-testid^="scratch-template-thumbnail-scratch-christmas-"], [data-testid="scratch-template-thumbnail-scratch-halloween-gold"]').count() > 0;
    await expect(heading).toHaveText("JOUEZ & GAGNEZ");
    if (!isHoliday) {
      await expect(subtitle).toHaveText("De belles surprises pour votre prochaine visite");
    }
    if (await subtitleArt.count()) {
      const [brandBounds, headingBounds, subtitleBounds, ticketBounds] = await Promise.all([art.getByTestId("template-sample-brand").boundingBox(), heading.boundingBox(), subtitleArt.boundingBox(), art.getByTestId("template-sample-ticket").boundingBox()]);
      const targetCenter = (brandBounds!.y + brandBounds!.height + ticketBounds!.y) / 2;
      expect(Math.abs((headingBounds!.y + subtitleBounds!.y + subtitleBounds!.height) / 2 - targetCenter)).toBeLessThanOrEqual(5);
      continue;
    }
    await expect(subtitle).toHaveCSS("font-size", "10px");
    await expect(subtitle).toHaveCSS("margin-top", "8px");
    const [brandBounds, headingBounds, subtitleBounds, ticketBounds] = await Promise.all([art.getByTestId("template-sample-brand").boundingBox(), heading.boundingBox(), subtitle.boundingBox(), art.getByTestId("template-sample-ticket").boundingBox()]);
    const targetCenter = (brandBounds!.y + brandBounds!.height + ticketBounds!.y) / 2;
    expect(Math.abs((headingBounds!.y + subtitleBounds!.y + subtitleBounds!.height) / 2 - targetCenter)).toBeLessThanOrEqual(5);
  }
});

test("le badge du modèle sélectionné reste sous la barre fixe pendant le défilement", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=travel-sunset-drive&business=retail");
  await selectWizardStep(page, 2);
  const gallery = page.locator("#wizard-appearance-templates");
  await gallery.locator("summary").click();
  const selectedArt = gallery.getByTestId("template-gallery-grid").locator('button[aria-pressed="true"] [data-testid="game-template-art"]');
  const toolbar = page.getByTestId("wizard-save-toolbar");
  await page.evaluate(() => {
    const toolbarNode = document.querySelector<HTMLElement>('[data-testid="wizard-save-toolbar"]')!;
    const art = document.querySelector<HTMLElement>('[data-testid="template-gallery-grid"] button[aria-pressed="true"] [data-testid="game-template-art"]')!;
    const toolbarBottom = toolbarNode.getBoundingClientRect().bottom;
    const artTop = art.getBoundingClientRect().top;
    const scrollRegion = document.querySelector<HTMLElement>("main")!;
    scrollRegion.scrollBy(0, artTop - (toolbarBottom - 30));
  });
  const badge = selectedArt.getByTestId("template-card-selection-check");
  await expect(badge).toBeVisible();
  await page.screenshot({ path: info.outputPath("badge-sous-barre-fixe-1280x900.png"), animations: "disabled" });
  const hit = await badge.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const target = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    return target?.closest('[data-testid="wizard-save-toolbar"]') !== null;
  });
  await expect(toolbar).toBeVisible();
  expect(hit).toBe(true);
});

test("les filtres reflètent le catalogue sans modifier le modèle sélectionné", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=retail");
  await selectWizardStep(page, 2);

  const wheelGallery = page.locator("#wizard-appearance-templates");
  await wheelGallery.locator("summary").click();
  const filterGroup = wheelGallery.getByRole("group", { name: "Filtrer les modèles d’apparence" });
  const filters = await filterGroup.getByRole("button").all();
  expect(filters.length).toBeGreaterThan(1);
  for (const filter of filters) {
    const accessibleName = await filter.getAttribute("aria-label");
    const count = Number(accessibleName?.match(/\((\d+)\)$/)?.[1]);
    expect(count).toBeGreaterThan(0);
  }
  await expect(filterGroup.getByTestId("template-filter-beauty")).toHaveCount(0);
  await expect(filterGroup.getByTestId("template-filter-thematic")).toBeVisible();

  await filterGroup.getByTestId("template-filter-signature").click();
  await expect(wheelGallery.getByText(/pensés pour intégrer l’identité de votre établissement/)).toBeVisible();
  await expect(wheelGallery.getByRole("status")).toContainText("Dynamique");
  await expect(wheelGallery.getByRole("status").getByRole("button", { name: "Afficher tous les modèles" })).toBeVisible();
  await expect(wheelGallery.getByTestId("template-gallery-grid").locator('button[aria-pressed="true"]')).toHaveCount(0);
  await wheelGallery.getByRole("status").getByRole("button", { name: "Afficher tous les modèles" }).click();
  const selectedWheelModel = wheelGallery.getByTestId("template-gallery-grid").locator('button[aria-pressed="true"]');
  await expect(selectedWheelModel).toHaveAccessibleName(/Dynamique/);

  await filterGroup.getByTestId("template-filter-seasonal").click();
  const seasonalModel = wheelGallery.getByTestId("template-gallery-grid").getByRole("button", { name: /Noël traditionnel/ });
  await seasonalModel.focus();
  await seasonalModel.press("Enter");
  await expect(seasonalModel).toHaveAttribute("aria-pressed", "true");
  await expect(wheelGallery).toHaveAttribute("open", "");
  await expect(filterGroup.getByTestId("template-filter-seasonal")).toHaveAttribute("aria-pressed", "true");
  await wheelGallery.locator("summary").click();
  await expect(wheelGallery.getByTestId("template-summary-artwork")).toBeVisible();
  await expect(wheelGallery.locator("summary").getByText("Noël traditionnel", { exact: true })).toBeVisible();

  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=scratch-nude-classic&business=beauty");
  await selectWizardStep(page, 2);
  const scratchGallery = page.locator("#wizard-appearance-templates");
  await scratchGallery.locator("summary").click();
  const scratchFilters = scratchGallery.getByRole("group", { name: "Filtrer les modèles d’apparence" });
  await expect(scratchFilters.getByTestId("template-filter-beauty")).toBeVisible();
  await scratchFilters.getByTestId("template-filter-beauty").click();
  await expect(scratchGallery.getByRole("status")).toContainText("Nude");
  await scratchGallery.getByRole("status").getByRole("button", { name: "Afficher tous les modèles" }).click();
  const selectedScratchModel = scratchGallery.getByTestId("template-gallery-grid").locator('button[aria-pressed="true"]');
  await expect(selectedScratchModel).toHaveAccessibleName(/Nude/);
  await scratchFilters.getByTestId("template-filter-thematic").click();
  await expect(scratchGallery.getByTestId("template-gallery-grid").getByRole("button", { name: /Sunset Drive/ })).toBeVisible();
});

test("l’éditeur classique conserve ses miniatures portrait historiques", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=editor-prize-budget&template=classic&business=beauty");

  const beautyGallery = page.getByRole("region", { name: "Modèles Beauté" });
  await expect(beautyGallery).toBeVisible();
  const artwork = beautyGallery.getByTestId("game-template-art").first();
  const bounds = await artwork.boundingBox();
  expect(bounds?.height).toBeGreaterThanOrEqual(300);
});

test("captures de recette du formulaire et de la galerie aux trois formats de référence", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=retail");
  await selectWizardStep(page, 2);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const desktopGallery = page.locator("#wizard-appearance-templates");
  await desktopGallery.locator("summary").click();
  await desktopGallery.getByTestId("template-filter-signature").click();
  await expect(desktopGallery.getByTestId("template-gallery-grid").getByRole("button")).toHaveCount(3);
  await page.screenshot({ path: info.outputPath("desktop-signature-1440x960.png"), animations: "disabled" });

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=beauty-rose&business=beauty");
  await selectWizardStep(page, 2);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const tabletGallery = page.locator("#wizard-appearance-templates");
  await tabletGallery.locator("summary").click();
  await tabletGallery.getByTestId("template-filter-beauty").click();
  await expect(tabletGallery.getByTestId("template-gallery-grid").getByRole("button")).toHaveCount(6);
  await page.screenshot({ path: info.outputPath("tablet-beaute-768x1024.png"), fullPage: true, animations: "disabled" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=retail");
  await selectWizardStep(page, 2);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const mobileGallery = page.locator("#wizard-appearance-templates");
  await expect(mobileGallery).not.toHaveAttribute("open", "");
  await page.screenshot({ path: info.outputPath("mobile-replie-390x844.png"), animations: "disabled" });
  await mobileGallery.locator("summary").click();
  await page.screenshot({ path: info.outputPath("mobile-ouverte-390x844.png"), animations: "disabled" });
});
