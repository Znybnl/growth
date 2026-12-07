import { expect, test } from "@playwright/test";
import catalog from "../src/lib/homepage-template-catalog.json";

test("les aperçus agrandis de tous les modèles utilisent le rendu mobile complet et restent accessibles", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#modeles");
  const gallery = page.locator("#modeles");
  const rail = gallery.getByRole("region", { name: /Galerie des modèles Okado/ });
  await expect(rail.locator("article")).toHaveCount(catalog.length);

  for (const model of catalog) {
    const gameType = model.gameType === "wheel" ? "Roue de la fortune" : "Ticket à gratter";
    const opener = gallery.getByRole("button", { name: `Agrandir ${model.name}, ${gameType}`, exact: true });
    await opener.click();

    const dialog = page.getByRole("dialog", { name: model.name, exact: true });
    const image = dialog.locator("img");
    const phone = image.locator("xpath=..");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Créer mon jeu" })).toHaveAttribute("href", "https://app.okado.app/inscription");
    await expect.poll(() => image.evaluate(node => {
      const img = node as HTMLImageElement;
      return img.complete && img.naturalWidth > 0 && Math.abs(img.naturalWidth / img.naturalHeight - 390 / 844) < 0.005;
    })).toBe(true);
    await expect.poll(() => phone.evaluate(node => {
      const bounds = node.getBoundingClientRect();
      return Math.abs(bounds.width / bounds.height - 390 / 844) < 0.035;
    })).toBe(true);
    const close = dialog.getByRole("button", { name: "Fermer l’aperçu du modèle" });
    await expect(close).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(opener).toBeFocused();
  }
});
