import { expect, test } from "@playwright/test";
import { openAppearanceTemplateGallery, selectWizardStep } from "./helpers/wizard-step";

test.beforeEach(async ({ page }) => {
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { assets: {}, items: [], suggestions: [] } }));
});

test("fond du modèle et bordure du champ couleur", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=beauty");
  await selectWizardStep(page, 2);
  await openAppearanceTemplateGallery(page);
  await page.getByRole("button", { name: /Rose poudré/ }).first().click();
  await page.locator("#wizard-appearance-background-panel summary").click();
  const background = page.locator("#wizard-appearance-background");
  await expect(background.getByRole("button", { name: "Image", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(background.locator("img").first()).toHaveAttribute("src", /beauty-rose-satin/);
  await expect(background.getByRole("slider", { name: "Assombrissement du fond" })).toBeVisible();
  await page.locator("#wizard-appearance-text-panel summary").click();
  const hex = page.getByLabel("Couleur du texte principal, code HEX");
  const bounds = await hex.evaluate(el => {
    const inner = el.getBoundingClientRect();
    const outer = el.parentElement!.getBoundingClientRect();
    return { top: inner.top - outer.top, bottom: outer.bottom - inner.bottom, right: outer.right - inner.right, height: inner.height };
  });
  expect(bounds.top).toBeGreaterThan(0);
  expect(bounds.bottom).toBeGreaterThan(0);
  expect(bounds.right).toBeGreaterThan(0);
  expect(bounds.height).toBeLessThan(44);
});

test("navigation horizontale et accès aux relances", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic");
  const nav = page.getByRole("navigation", { name: "Étapes de création" });
  const appearance = nav.getByRole("button", { name: /L’apparence/ });
  await appearance.click();
  const alignment = await appearance.evaluate(el => {
    const number = el.firstElementChild!.getBoundingClientRect();
    const label = el.lastElementChild!.firstElementChild!.getBoundingClientRect();
    return Math.abs((number.top + number.bottom) / 2 - (label.top + label.bottom) / 2);
  });
  const layout = await page.locator(".okado-wizard").getAttribute("data-layout");
  expect(layout).toBe("compact");
  expect(alignment).toBeLessThan(2);
  await selectWizardStep(page, 3);
  const link = page.getByTestId("wizard-prize-rules").getByRole("link", { name: "Mon compte" });
  await expect(link).toHaveAttribute("href", "/account#account-user");
  await expect(link).toHaveAttribute("target", "_blank");
});

test("les accordéons ne créent pas un deuxième défilement de page", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic");
  await selectWizardStep(page, 2);
  for (let i = 0; i < 3; i++) {
    await page.locator("#wizard-appearance-background-panel summary").click();
    await page.locator("#wizard-appearance-text-panel summary").click();
    await page.locator("#wizard-appearance-background-panel summary").click();
    await page.locator("#wizard-appearance-text-panel summary").click();
  }
  const dimensions = await page.evaluate(() => ({
    pageHeight: document.documentElement.scrollHeight,
    viewportHeight: document.documentElement.clientHeight,
    main: document.querySelector<HTMLElement>("main[aria-busy]")?.scrollHeight,
    mainHeight: document.querySelector<HTMLElement>("main[aria-busy]")?.clientHeight,
  }));
  expect(dimensions.pageHeight).toBeLessThanOrEqual(dimensions.viewportHeight + 1);
  expect(dimensions.main).toBeGreaterThan(dimensions.mainHeight!);
});

test("nouveau ticket : sous-titre, catégories et Poppins", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-create&business=beauty");
  await page.getByTestId("wizard-game-choices").getByRole("button", { name: /Ticket à gratter/ }).click();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.getByPlaceholder("Ex. De belles surprises pour prendre soin de vous")).toHaveValue("Grattez pour tenter de gagner de nombreuses surprises !");
  await page.getByPlaceholder("Ex. La roue gourmande de juin").fill("Jeu de test");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  const gallery = page.getByTestId("campaign-template-gallery");
  await gallery.getByTestId("template-filter-general").click();
  for (const name of ["Coffre néon", "Corail", "Cadeau lilas"]) await expect(gallery.getByRole("button", { name: new RegExp(name) })).toBeVisible();
  await gallery.getByRole("button", { name: /Coffre néon/ }).click();
  await page.locator("#wizard-appearance-text-panel summary").click();
  await expect(page.locator("#wizard-heading-size-number")).toHaveValue("44");
  const font = page.getByRole("combobox", { name: "Police du texte principal" });
  await expect(font).toHaveValue("poppins");
  for (const name of ["Corail", "Cadeau lilas"]) {
    await gallery.getByRole("button", { name: new RegExp(name) }).click();
    await expect(font).toHaveValue("poppins");
  }
});

test("la bibliothèque sélectionne le fond du modèle et permet de le remplacer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/background-library", route => route.fulfill({ json: { items: [
    { id: "rose", label: "Rose poudré", category: "Beauté", imageUrl: "/images/wheel-templates/beauty-rose-satin.webp", thumbnailUrl: "/images/wheel-templates/beauty-rose-satin.webp", source: "built-in" },
    { id: "autre", label: "Autre fond", category: "Beauté", imageUrl: "/backgrounds/soft-studio.svg", thumbnailUrl: "/backgrounds/soft-studio.svg", source: "built-in" },
  ] } }));
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=beauty");
  await selectWizardStep(page, 2);
  await openAppearanceTemplateGallery(page);
  await page.getByRole("button", { name: /Rose poudré/ }).first().click();
  await page.locator("#wizard-appearance-background-panel summary").click();
  await page.getByRole("button", { name: "Remplacer l’image de fond" }).click();
  await page.getByRole("menuitem", { name: /Bibliothèque Okado/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Rose poudré" })).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Autre fond" }).click();
  await expect(page.getByAltText("Aperçu de l’image de fond sélectionnée")).toHaveAttribute("src", /soft-studio/);
  await page.getByLabel("Assombrissement du fond en pourcentage").fill("35");
  await expect(page.getByLabel("Assombrissement du fond en pourcentage")).toHaveValue("35");
  await page.locator("#wizard-appearance-background").getByRole("button", { name: "Dégradé", exact: true }).click();
  await expect(page.getByLabel("Orientation du dégradé")).toHaveValue("diagonal-up");
});


test("Signature et Signature Glossy utilisent Poppins pour un nouveau jeu", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-create&business=beauty");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByPlaceholder("Ex. La roue gourmande de juin").fill("Jeu de test");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  const gallery = page.getByTestId("campaign-template-gallery");
  await gallery.getByTestId("template-filter-signature").click();
  await gallery.getByRole("button", { name: /^Signature Une roue flat/ }).first().click();
  await page.locator("#wizard-appearance-text-panel summary").click();
  const font = page.getByRole("combobox", { name: "Police du texte principal" });
  await expect(font).toHaveValue("poppins");
  await gallery.getByRole("button", { name: /Signature Glossy/ }).click();
  await expect(font).toHaveValue("poppins");
});
