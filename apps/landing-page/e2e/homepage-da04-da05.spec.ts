import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

test("Étapes et avis : contenu, images et accessibilité responsive", async ({ page, context, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Les formats sont exercés dans ce test.");
  test.setTimeout(120_000);
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  const steps = page.locator("#fonctionnement");
  const reviews = page.locator("#avis-google");
  await expect(steps.getByRole("heading", { level: 2 })).toHaveText("Votre premier jeu en quatre étapes.");
  await expect(steps.locator("ol > li")).toHaveCount(4);
  await expect(steps.locator("ol > li h3")).toHaveText(["Créez votre jeu", "Affichez le QR code", "Vos clients jouent", "Ils reviennent chercher leur cadeau"]);
  await expect(steps).toContainText("valide avec son PIN");
  await expect(steps.getByRole("link", { name: /Découvrir les affiches et QR/ })).toHaveAttribute("href", "/affiches-qr-code");
  await expect(steps.getByRole("link", { name: /Créer mon premier jeu/ })).toHaveAttribute("href", "https://app.okado.app/inscription");
  await expect(reviews).toContainText("L’avis est facultatif. Il ne change ni le jeu, ni le cadeau.");
  await expect(reviews.getByRole("heading", { level: 2 })).toBeVisible();
  for (const [width, height] of [[1920,1080],[1440,900],[1280,720],[1280,600],[1024,900],[768,1024],[390,844],[320,844]]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    for (const section of [steps, reviews]) {
      await section.scrollIntoViewIfNeeded();
      for (const img of await section.locator("img").all()) {
        await img.evaluate((node: HTMLImageElement) => node.decode());
        expect(await img.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);
      }
      await section.screenshot({ path: testInfo.outputPath(`${await section.getAttribute("id")}-${width}x${height}.png`), animations: "disabled" });
    }
  }
  await page.addScriptTag({ content: axe.source });
  for (const section of [steps, reviews]) {
    const violations = await section.evaluate(async element => (await (window as unknown as { axe: { run: (element: Element) => Promise<{ violations: unknown[] }> } }).axe.run(element)).violations);
    expect(violations).toEqual([]);
  }
  expect(errors).toEqual([]);
});
