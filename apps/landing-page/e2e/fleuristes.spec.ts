import { expect, test } from "@playwright/test";

test("la page fleuristes expose son parcours, sa FAQ et ses liens", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/fleuristes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Faites fleurir la fidélité de vos clients.");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://www.okado.app/fleuristes");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /fleur/);
  await expect(page.getByRole("link", { name: /Comment attirer des clients chez un fleuriste/ })).toHaveAttribute("href", "/blog/attirer-clients-fleuriste");
  await expect(page.getByRole("link", { name: "Voir les modèles de jeux" })).toHaveAttribute("href", "/#modeles");
  const demo = page.locator("#demo");
  await expect(demo).toContainText("Exemple générique de commerce");
  for (const name of ["Roue de la fortune", "Ticket à gratter"]) {
    await demo.getByRole("button", { name, exact: true }).click();
    await expect(demo.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByText("Puis-je organiser un jeu sans demander d’avis Google ?").click();
  await expect(page.getByText(/La participation et le gain ne dépendent/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errors).toEqual([]);
});
