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
  const background = page.getByTestId("wizard-template-background");
  await expect(background).toBeVisible();
  await expect(background.locator("img")).toHaveAttribute("src", /beauty-rose-satin/);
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
