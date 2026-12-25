import { expect, test } from "@playwright/test";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";


async function expectScreenFits(demo: import("@playwright/test").Locator) {
  const screen = demo.getByTestId("demo-screen");
  await expect.poll(() => screen.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  const panel = screen.locator("[data-step]");
  if (await panel.count()) {
    const fits = await panel.evaluate(el => {
      const parent = el.closest('[data-testid="demo-screen"]')!.getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return bounds.left >= parent.left - 1 && bounds.right <= parent.right + 1;
    });
    expect(fits).toBe(true);
  }
}

const sectors = [
  { id: "restaurant", business: "Au Café", segment: "Dessert", prize: "1 dessert" },
  { id: "beauty", business: "L’Institut", segment: "Soin", prize: "un soin découverte" },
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
      const prize = mechanic === "Roue de la fortune" && sector.id === "restaurant" ? "un cookie offert" : mechanic === "Roue de la fortune" && sector.id === "beauty" ? "un soin visage offert" : sector.prize;
      const phone = demo.getByTestId("demo-phone");
      const contextCard = demo.getByTestId("demo-context-card");
      const picker = demo.getByRole("group", { name: "Type de jeu" });
      await expect(phone).toBeVisible();
      await expectScreenFits(demo);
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
      const independenceNotice = demo.getByText("Publier un avis reste facultatif et indépendant du jeu.");
      await demo.getByRole("button", { name: "Jouer", exact: true }).click();
      await expect(independenceNotice).toBeVisible();
      await expectScreenFits(demo);
      const review = demo.getByRole("button", { name: "ÉCRIRE UN AVIS" });
      const play = demo.getByRole("button", { name: "JOUER", exact: true });
      await expect(play).toBeEnabled();
      const reviewBox = await review.boundingBox();
      const playBox = await play.boundingBox();
      expect(reviewBox && playBox).not.toBeNull();
      expect(Math.abs(reviewBox!.width - playBox!.width)).toBeLessThan(1);
      expect(Math.abs(reviewBox!.height - playBox!.height)).toBeLessThan(1);
      await expect(demo.getByRole("radio")).toHaveCount(0);
      await expect(demo.getByRole("button", { name: "ÉCRIRE UN AVIS" })).toBeDisabled();
      await expectPhoneFrameStable("optional Google invitation");
      if (mechanic === "Roue de la fortune") {
        await expect(demo.getByTestId("demo-wheel").locator("svg text").first()).toHaveText(sector.segment);
      }
      await demo.getByRole("button", { name: "JOUER" }).click();
      await expectPhoneFrameStable("wheel or scratch interaction");
      await expectScreenFits(demo);
      if (mechanic === "Ticket à gratter") {
        const reveal = demo.getByRole("button", { name: "Révéler le ticket" });
        await expect(reveal).toBeFocused();
        await page.keyboard.press("Enter");
      }
      await expect(demo.getByRole("heading", { name: /Félicitations/ })).toContainText(prize);
      await expectPhoneFrameStable("prize confirmation");
      await expectScreenFits(demo);
      await expect(demo.getByLabel("Prénom de démonstration")).toHaveValue("Camille");
      await expect(demo.getByLabel("Prénom de démonstration")).toHaveJSProperty("readOnly", true);
      await expect(demo.getByLabel("E-mail de démonstration")).toHaveJSProperty("readOnly", true);
      await expect(demo.getByText("Vos informations sont nécessaires", { exact: false })).toHaveCount(0);
      await expect(demo.getByRole("button", { name: "Recevoir mon gain" })).toHaveCSS("white-space", "nowrap");
      await expect(demo.getByLabel("E-mail de démonstration")).toHaveValue("camille@domaine.com");
      await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
      await expectPhoneFrameStable("completed demo");
      await expectScreenFits(demo);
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
      await expect(phone).toContainText(prize);
      await demo.getByRole("button", { name: "Voir l’e-mail" }).click();
      await expectPhoneFrameStable("email preview");
      await expectScreenFits(demo);
      await expect(demo.getByTestId("demo-game-content")).toBeHidden();
      await expect(demo.getByTestId("demo-screen")).toHaveCSS("background-color", "rgb(245, 246, 248)");
      expect(await demo.getByTestId("demo-screen").evaluate(el => el.scrollTop)).toBe(0);
      await expect(phone).toContainText(prize);
      await expect(phone.getByRole("link", { name: "Créer mon jeu", exact: true })).toHaveAttribute("href", "https://app.okado.app/inscription");
      const signup = conversionCta;
      await expect(signup).toHaveAttribute("href", "https://app.okado.app/inscription");
      await demo.getByRole("button", { name: "Redémarrer la démo" }).click();
      await expectPhoneFrameStable("restart");
      await expectScreenFits(demo);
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

for (const theme of ["Voyage élégant", "Vacances tropicales", "Road trip"]) {
  for (const format of ["Roue", "Ticket à gratter"]) {
    test(`voyage · ${theme} · ${format} · écrans`, async ({ page, context, baseURL }) => {
      await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
      const mutations: string[] = [];
      page.on("request", req => { if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method())) mutations.push(req.url()); });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/agences-voyages");
      const demo = page.locator("#demo");
      await demo.getByRole("button", { name: theme, exact: true }).click();
      await demo.getByRole("group", { name: "Format du jeu" }).getByRole("button", { name: format, exact: true }).click();
      await expectScreenFits(demo);
      await demo.getByTestId("demo-travel-play").click();
      await expectScreenFits(demo);
      await expect(demo.getByRole("button", { name: "ÉCRIRE UN AVIS" })).toBeDisabled();
      await demo.getByRole("button", { name: "JOUER", exact: true }).click();
      await expectScreenFits(demo);
      if (format !== "Roue") {
        await demo.getByRole("button", { name: "Révéler le ticket" }).focus();
        await page.keyboard.press("Enter");
      }
      await expect(demo.getByLabel("Prénom de démonstration")).toHaveValue("Camille");
      await expect(demo.getByLabel("E-mail de démonstration")).toHaveJSProperty("readOnly", true);
      await expectScreenFits(demo);
      await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
      await expectScreenFits(demo);
      await demo.getByRole("button", { name: "Voir l’e-mail" }).click();
      await expectScreenFits(demo);
      await expect(demo.getByTestId("demo-game-content")).toBeHidden();
      await demo.getByRole("button", { name: "Redémarrer la démo" }).click();
      await expectScreenFits(demo);
      expect(mutations).toEqual([]);
    });
  }
}
