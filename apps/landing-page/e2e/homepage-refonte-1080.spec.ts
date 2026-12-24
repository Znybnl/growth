import { expect, test } from "@playwright/test";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

test("la scène d’accueil conserve la démo et ses choix à 1280 × 720 et sur mobile", async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const scene = page.locator("#demo");
    await expect(scene).toBeVisible();
    await expect(scene.getByRole("navigation", { name: "Activité de la démo" })).toBeVisible();
    const beauty = scene.getByRole("link", { name: "Beauté & bien-être" });
    await beauty.click();
    await expect(beauty).toHaveAttribute("aria-current", "true");
    await expect(scene.getByRole("group", { name: "Type de jeu" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`accueil-${viewport.width}.png`) });
  }
});

test("la barre mobile laisse les tarifs et les préférences cookies accessibles", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const preferences = page.locator("#okado-cookie-preferences");
  if (await preferences.isVisible()) await preferences.getByRole("button", { name: "Continuer sans accepter" }).click();
  await page.locator("#avis-google").scrollIntoViewIfNeeded();
  const bar = page.getByRole("complementary", { name: "Essayer Okado" });
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("link", { name: "Créer mon jeu" })).toHaveAttribute("href", /inscription/);
  await page.locator("#tarifs").scrollIntoViewIfNeeded();
  await expect(bar).toBeHidden();
  await expect(page.locator("#tarifs input").first()).toBeVisible();
});

test("l’aperçu des modèles reste centré et fermable", async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const opener = page.locator("#modeles [data-template-id] button").first();
    await opener.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs(box!.x + box!.width / 2 - viewport.width / 2)).toBeLessThan(2);
    expect(Math.abs(box!.y + box!.height / 2 - viewport.height / 2)).toBeLessThan(2);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  }
});
