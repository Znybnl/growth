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
  { id: "restaurant", business: "Au Café", prize: "Un cookie offert", asset: "au-cafe-espresso-orange", scratch: false },
  { id: "beauty", business: "L’Institut", prize: "Un soin visage offert", asset: "botanical", scratch: false },
  { id: "retail", business: "La petite boutique", prize: "Un produit découverte offert", asset: "noir-et-or", scratch: true },
] as const;

for (const sector of sectors) {
  test(`${sector.id} · parcours de démonstration complet`, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
    const mutations: string[] = [];
    page.on("request", req => { if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method())) mutations.push(req.url()); });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/#demo-${sector.id}`);
    const demo = page.locator("#demo");
    const screen = demo.getByTestId("demo-screen");
    const phone = demo.getByTestId("demo-phone");
    await expect(phone).toContainText(sector.business);
    await expect(screen).toHaveCSS("background-image", new RegExp(sector.asset));
    await expect(demo.getByRole("group", { name: "Type de jeu" })).toHaveCount(0);
    await expect(demo.getByRole("heading", { name: "Avant de jouer" })).toHaveCount(0);
    if (sector.scratch) {
      await expect(screen).toHaveCSS("background-image", new RegExp(sector.asset));
      await demo.getByRole("button", { name: "Révéler sans gratter le ticket" }).click();
    } else await demo.getByRole("button", { name: "Jouer", exact: true }).click();
    await expect(demo.getByRole("heading", { name: `Bravo ! ${sector.prize}` })).toBeFocused();
    await expect(screen).toHaveCSS("background-image", new RegExp(sector.asset));
    await expectScreenFits(demo);
    await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
    await expect(demo.getByRole("heading", { name: sector.prize, exact: true })).toBeFocused();
    await expect(demo.getByText("L’e-mail que reçoit votre client")).toBeVisible();
    await expect(demo.getByRole("img", { name: "Repère du QR code individuel" })).toBeVisible();
    await expect(demo.getByRole("link", { name: "Créer mon jeu", exact: true })).toHaveAttribute("href", "https://app.okado.app/inscription");
    await demo.getByRole("button", { name: "Rejouer" }).click();
    await expect(demo.getByRole("button", { name: sector.scratch ? "Révéler sans gratter le ticket" : "Jouer", exact: true })).toBeFocused();
    await expect(screen).toHaveCSS("background-image", new RegExp(sector.asset));
    expect(mutations).toEqual([]);
  });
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
