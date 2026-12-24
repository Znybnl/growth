import { expect, test } from "@playwright/test";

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
