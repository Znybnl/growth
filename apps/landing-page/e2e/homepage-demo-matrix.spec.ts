import { expect, test } from "@playwright/test";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

const sectors = [
  { id: "restaurant", business: "Le bistro", segment: "Dessert", prize: "1 dessert" },
  { id: "beauty", business: "L’atelier beauté", segment: "Soin", prize: "un soin découverte" },
  { id: "retail", business: "La petite boutique", segment: "Produit découverte", prize: "un produit découverte" },
] as const;

for (const sector of sectors) {
  for (const mechanic of ["Roue de la fortune", "Ticket à gratter"] as const) {
    test(`${sector.id} · ${mechanic} · parcours complet`, async ({ page, context, baseURL }) => {
      await context.addCookies([{
        name: ANALYTICS_CONSENT_COOKIE,
        value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })),
        url: baseURL!,
      }]);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/#demo-${sector.id}`);
      const demo = page.locator("#demo");
      const phone = demo.getByTestId("demo-phone");
      const contextCard = demo.getByTestId("demo-context-card");
      const picker = demo.getByRole("group", { name: "Type de jeu" });
      await expect(phone).toBeVisible();
      await expect(phone).toContainText(sector.business);
      await expect.poll(() => phone.boundingBox(), { message: `phone has an initial measurable frame for ${sector.id}` }).not.toBeNull();
      const initialPhoneBox = await phone.boundingBox();
      expect(initialPhoneBox).not.toBeNull();
      const expectPhoneFrameStable = async (state: string) => {
        await expect(phone, `phone remains rendered in ${state}`).toBeVisible();
        await expect.poll(() => phone.boundingBox(), { message: `phone has a measurable frame in ${state}` }).not.toBeNull();
        const current = await phone.boundingBox();
        expect(current, `phone is visible in ${state}`).not.toBeNull();
        expect(Math.abs(current!.width - initialPhoneBox!.width), `phone width stays fixed in ${state}: ${initialPhoneBox!.width} → ${current!.width}`).toBeLessThan(1);
        expect(Math.abs(current!.height - initialPhoneBox!.height), `phone height stays fixed in ${state}: ${initialPhoneBox!.height} → ${current!.height}`).toBeLessThan(1);
      };
      await expect(contextCard).toContainText("Du QR code au cadeau");
      await picker.getByRole("button", { name: mechanic, exact: true }).click();
      await expect(picker.getByRole("button", { name: mechanic, exact: true })).toHaveAttribute("aria-pressed", "true");
      await expectPhoneFrameStable("mechanic selection");
      const independenceNotice = demo.getByText(/Publier un avis ou choisir une note reste facultatif et indépendant du jeu comme du gain\./);
      await demo.getByRole("button", { name: "Jouer", exact: true }).click();
      await expect(independenceNotice).toBeVisible();
      await expect(demo.getByRole("radio")).toHaveCount(0);
      await expect(demo).not.toContainText("Écrire un avis");
      await expectPhoneFrameStable("optional Google invitation");
      if (mechanic === "Roue de la fortune") {
        await expect(demo.getByTestId("demo-wheel").locator("svg text").first()).toHaveText(sector.segment);
      }
      await demo.getByRole("button", { name: "Jouer maintenant" }).click();
      await expectPhoneFrameStable("wheel or scratch interaction");
      if (mechanic === "Ticket à gratter") {
        const reveal = demo.getByRole("button", { name: "Révéler le ticket" });
        await expect(reveal).toBeFocused();
        await page.keyboard.press("Enter");
      }
      await expect(demo.getByRole("heading", { name: /Félicitations/ })).toContainText(sector.prize);
      await expectPhoneFrameStable("prize confirmation");
      await demo.getByLabel("E-mail de démonstration").fill("demo@example.test");
      await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
      await expectPhoneFrameStable("completed demo");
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
      await expectPhoneFrameStable("email preview");
      await expect(phone).toContainText(sector.prize);
      const signup = conversionCta;
      await expect(signup).toHaveAttribute("href", "https://app.okado.app/inscription");
      await demo.getByRole("button", { name: "Redémarrer la démo" }).click();
      await expectPhoneFrameStable("restart");
      await expect(signup).toHaveCount(0);
      await expect(demo.getByRole("button", { name: "Jouer", exact: true })).toBeVisible();
      const alternative = mechanic === "Roue de la fortune" ? "Ticket à gratter" : "Roue de la fortune";
      await picker.getByRole("button", { name: alternative, exact: true }).click();
      await expect(picker.getByRole("button", { name: alternative, exact: true })).toHaveAttribute("aria-pressed", "true");
      await expectPhoneFrameStable("mechanic switch");
      const next = sectors.find(item => item.id !== sector.id)!;
      await demo.getByRole("navigation", { name: "Activité de la démo" }).locator(`a[href="#demo-${next.id}"]`).click();
      await expectPhoneFrameStable("sector switch");
      await expect(phone).toContainText(next.business);
      await expect(signup).toHaveCount(0);
    });
  }
}
