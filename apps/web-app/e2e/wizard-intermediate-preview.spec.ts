import { expect, test } from "@playwright/test";
import {
  assertNoPageOverflow,
  captureVisualAt1280,
  rejectAnalyticsForVisualTests,
} from "./helpers/visual-1280";

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  await page.route("**/api/**", (route) => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
});

test("l’aperçu live reste à côté du formulaire entre 940 et 1410 px @visual-1280", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 940, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit");

  const wizard = page.locator(".okado-wizard");
  const form = page.getByTestId("wizard-form");
  const preview = page.getByTestId("wizard-live-preview");
  const phone = page.getByTestId("wizard-phone-preview");

  for (const width of [940, 1024, 1180, 1200, 1366, 1410]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(wizard).toHaveAttribute("data-inline-preview", "true");
    await expect(phone).toBeVisible();
    const formBox = await form.boundingBox();
    const previewBox = await preview.boundingBox();
    const phoneBox = await phone.boundingBox();
    expect(formBox).not.toBeNull();
    expect(previewBox).not.toBeNull();
    expect(phoneBox).not.toBeNull();
    expect(formBox!.x + formBox!.width).toBeLessThanOrEqual(previewBox!.x + 1);
    expect(phoneBox!.width).toBeGreaterThanOrEqual(200);
    expect(phoneBox!.width).toBeLessThanOrEqual(260);
    expect(phoneBox!.x + phoneBox!.width).toBeLessThanOrEqual(width);
    await assertNoPageOverflow(page);
    if (width === 940) {
      await page.screenshot({ path: testInfo.outputPath("wizard-940x900.png"), animations: "disabled" });
    }

    if (width === 1024) {
      await expect(page.locator("#merchant-navigation")).toBeHidden();
      const menuButton = page.getByRole("button", { name: "Ouvrir le menu" });
      await expect(menuButton).toBeVisible();
      await menuButton.click();
      await expect(page.getByRole("navigation", { name: "Navigation marchand" })).toBeVisible();
      await page.locator("#merchant-navigation").getByRole("button", { name: "Fermer le menu" }).click();
      await expect(page.locator("#merchant-navigation")).toBeHidden();
      await expect(wizard).toHaveAttribute("data-inline-preview", "true");
    }
  }

  await page.setViewportSize({ width: 940, height: 720 });
  await expect(wizard).toHaveAttribute("data-inline-preview", "true");
  await expect(phone).toBeVisible();
  expect((await phone.boundingBox())!.width).toBeGreaterThanOrEqual(200);
  await assertNoPageOverflow(page);

  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(wizard).toHaveAttribute("data-inline-preview", "true");
  await expect(phone).toBeVisible();
  expect((await phone.boundingBox())!.width).toBeGreaterThanOrEqual(200);
  await assertNoPageOverflow(page);
  await captureVisualAt1280(page, testInfo, "wizard-aperçu-intermédiaire", 720);

  await page.setViewportSize({ width: 1280, height: 600 });
  await expect(wizard).toHaveAttribute("data-inline-preview", "false");
  await expect(page.getByRole("button", { name: "Voir l’aperçu", exact: true })).toBeVisible();
  await assertNoPageOverflow(page);
  await captureVisualAt1280(page, testInfo, "wizard-aperçu-intermédiaire", 600);
});

test("sous 940 px, le wizard garde un accès adapté à l’aperçu", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit");
  const wizard = page.locator(".okado-wizard");
  await expect(wizard).toHaveAttribute("data-inline-preview", "false");
  await page.getByRole("button", { name: "Voir l’aperçu", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Aperçu du jeu" })).toBeVisible();
  await expect(page.getByTestId("wizard-phone-preview")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Voir l’aperçu", exact: true })).toBeFocused();
  await assertNoPageOverflow(page);
});
