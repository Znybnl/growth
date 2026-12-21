import { expect, test } from "@playwright/test";

test("la page fleuristes expose son parcours, sa FAQ et ses liens", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/fleuristes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Faites fleurir la fidélité de vos clients.");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://www.okado.app/fleuristes");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /fleur/);
  await expect(page.getByRole("link", { name: /Comment attirer des clients chez un fleuriste/ })).toHaveAttribute("href", "/blog/attirer-clients-fleuriste");
  await expect(page.getByRole("link", { name: "Voir les modèles de jeux" })).toHaveAttribute("href", "/#modeles");
  const demo = page.locator("#demo");
  await expect(demo.getByTestId("demo-disclaimer")).toContainText("aucun lot réel");
  await expect(demo.getByRole("button", { name: "Ticket à gratter" })).toHaveCount(0);
  await expect(demo.getByTestId("demo-wheel")).toContainText("Bouquet");
  const play = demo.getByTestId("demo-play");
  const launch = demo.getByRole("button", { name: "JOUER", exact: true });
  if (test.info().project.use.hasTouch) { await play.tap(); await launch.tap(); }
  else { await play.click(); await launch.click(); }
  // The first segment (Bouquet) is centred at 22.5°, so -22.5° places it under the pointer.
  await expect(demo.getByTestId("demo-wheel")).toHaveAttribute("style", /rotate\(1777\.5deg\)/);
  await expect(demo.getByText("« un bouquet »")).toBeVisible();
  await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
  await expect(demo.getByText("un bouquet", { exact: true })).toBeVisible();
  await demo.getByRole("button", { name: /Voir l’e-mail/ }).click();
  await expect(demo.getByText("De : L’Atelier Floral")).toBeVisible();
  await expect(demo.getByText("un bouquet", { exact: true })).toBeVisible();
  await page.getByText("Puis-je organiser un jeu sans demander d’avis Google ?").click();
  await expect(page.getByText(/La participation et le gain ne dépendent/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errors).toEqual([]);
});

test("sur mobile, le header ne masque ni le hero ni la démonstration", async ({ page }) => {
  test.skip(page.viewportSize()!.width > 390, "Contrôle du header sur les formats mobiles.");
  await page.goto("/fleuristes");
  const header = page.locator("[data-site-header]");
  const hero = page.getByRole("heading", { level: 1 });
  const headerBottom = (await header.boundingBox())!.y + (await header.boundingBox())!.height;
  expect((await hero.boundingBox())!.y).toBeGreaterThanOrEqual(headerBottom);
  await page.getByRole("link", { name: "Essayer la démonstration" }).click();
  await expect(page).toHaveURL(/#demo$/);
  const title = page.locator("#demo").getByRole("heading", { name: "À vous de jouer !" });
  await expect(title).toBeInViewport();
  expect((await title.boundingBox())!.y).toBeGreaterThanOrEqual((await header.boundingBox())!.y + (await header.boundingBox())!.height);
});
