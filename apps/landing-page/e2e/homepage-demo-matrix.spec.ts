import { expect, test } from "@playwright/test";

const sectors = [
  { id: "restaurant", business: "Le bistro", segment: "Dessert", prize: "1 dessert" },
  { id: "beauty", business: "L’atelier beauté", segment: "Soin", prize: "un soin découverte" },
  { id: "retail", business: "La petite boutique", segment: "Produit découverte", prize: "un produit découverte" },
] as const;

for (const sector of sectors) {
  for (const mechanic of ["Roue de la fortune", "Ticket à gratter"] as const) {
    test(`${sector.id} · ${mechanic} · parcours complet`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/#demo-${sector.id}`);
      const demo = page.locator("#demo");
      const phone = demo.getByTestId("demo-phone");
      const contextCard = demo.getByTestId("demo-context-card");
      const picker = demo.getByRole("group", { name: "Type de jeu" });
      await expect(phone).toContainText(sector.business);
      await expect(contextCard).toContainText("Du QR code au cadeau");
      await picker.getByRole("button", { name: mechanic, exact: true }).click();
      await expect(picker.getByRole("button", { name: mechanic, exact: true })).toHaveAttribute("aria-pressed", "true");
      if (mechanic === "Roue de la fortune") {
        await expect(demo.getByTestId("demo-wheel").locator("svg text").first()).toHaveText(sector.segment);
      }
      await demo.getByRole("button", { name: "Jouer", exact: true }).click();
      await demo.getByRole("button", { name: "Jouer maintenant" }).click();
      if (mechanic === "Ticket à gratter") {
        const reveal = demo.getByRole("button", { name: "Révéler le ticket" });
        await expect(reveal).toBeFocused();
        await page.keyboard.press("Enter");
      }
      await expect(demo.getByRole("heading", { name: /Félicitations/ })).toContainText(sector.prize);
      await demo.getByLabel("E-mail de démonstration").fill("demo@example.test");
      await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
      await expect(contextCard).toContainText("Imaginez cette expérience avec votre propre marque.");
      const conversionCta = demo.getByRole("link", { name: "Créer un jeu comme celui-ci" });
      await expect(conversionCta).toHaveCount(1);
      const contextBox = await contextCard.boundingBox();
      const phoneBox = await phone.boundingBox();
      expect(contextBox && phoneBox).not.toBeNull();
      if (page.viewportSize()!.width < 768) {
        expect(contextBox!.y).toBeGreaterThan(phoneBox!.y + phoneBox!.height);
      } else {
        expect(contextBox!.x + contextBox!.width).toBeLessThan(phoneBox!.x);
      }
      await expect(phone).toContainText(sector.prize);
      await demo.getByRole("button", { name: "Voir l’e-mail" }).click();
      await expect(phone).toContainText(sector.prize);
      const signup = conversionCta;
      await expect(signup).toHaveAttribute("href", "https://app.okado.app/inscription");
      await demo.getByRole("button", { name: "Redémarrer la démo" }).click();
      await expect(signup).toHaveCount(0);
      await expect(demo.getByRole("button", { name: "Jouer", exact: true })).toBeVisible();
      const alternative = mechanic === "Roue de la fortune" ? "Ticket à gratter" : "Roue de la fortune";
      await picker.getByRole("button", { name: alternative, exact: true }).click();
      await expect(picker.getByRole("button", { name: alternative, exact: true })).toHaveAttribute("aria-pressed", "true");
      const next = sectors.find(item => item.id !== sector.id)!;
      await demo.getByRole("navigation", { name: "Activité de la démo" }).locator(`a[href="#demo-${next.id}"]`).click();
      await expect(phone).toContainText(next.business);
      await expect(signup).toHaveCount(0);
    });
  }
}
