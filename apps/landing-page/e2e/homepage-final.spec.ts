import { expect, test } from "@playwright/test";
import {
  ANALYTICS_CONSENT_COOKIE,
  ANALYTICS_CONSENT_VERSION,
} from "../src/lib/analytics-consent";

test("recette finale accueil : galerie, simulateur et captures pleine page", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({
      version: ANALYTICS_CONSENT_VERSION,
      choice: "rejected",
      decidedAt: Date.now(),
    })),
    url: baseURL!,
  }]);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  const gallery = page.locator("#modeles");
  await expect(gallery.locator("article")).toHaveCount(4);
  for (const [filter, type] of [["Roues de la fortune", "Roue de la fortune"], ["Tickets à gratter", "Ticket à gratter"]]) {
    await gallery.getByRole("button", { name: filter, exact: true }).click();
    const models = gallery.getByRole("button", { name: /^Voir le modèle/ });
    await expect(models).toHaveCount(2);
    await models.first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(type);
    await expect(dialog.getByRole("link", { name: "Créer mon jeu" })).toHaveAttribute("href", "https://app.okado.app/inscription");
    await page.keyboard.press("Escape");
    await expect(models.first()).toBeFocused();
  }
  await gallery.getByRole("button", { name: "Tous", exact: true }).click();

  const demo = page.locator("#demo");
  const scratch = demo.getByRole("button", { name: "Ticket à gratter", exact: true });
  await scratch.click();
  await expect(scratch).toHaveAttribute("aria-pressed", "true");
  await demo.getByRole("button", { name: "Roue de la fortune", exact: true }).click();
  await expect(scratch).toHaveAttribute("aria-pressed", "false");

  const simulator = page.getByRole("region", { name: /rentabiliser Okado/ });
  const result = simulator.locator("output");
  const basket = simulator.getByLabel("Panier moyen HT");
  const rate = simulator.getByLabel("Taux de marge");
  const gift = simulator.getByLabel("Coût du cadeau par achat");
  await expect(result).toHaveText("2 achats supplémentaires par mois");
  for (const [input, value, expected, reset] of [
    [gift, "21", /doit être positive/, "4"],
    [gift, "22", /doit être positive/, "4"],
    [basket, "0", /doit être positive/, "35"],
    [basket, "-1", /Vérifiez/, "35"],
    [basket, "", /Vérifiez/, "35"],
    [rate, "101", /Vérifiez/, "60"],
    [basket, "39.99", /2 achats/, "35"],
    [basket, "40", /1 achat supplémentaire/, "35"],
  ] as const) {
    await input.fill(value);
    await expect(result).toHaveText(expected);
    await input.fill(reset);
  }
  await page.locator("main img").evaluateAll(images => Promise.all(images.map(image => {
    const img = image as HTMLImageElement;
    img.loading = "eager";
    return img.decode();
  })));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errors).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath("accueil.png"), fullPage: true, animations: "disabled" });
});
