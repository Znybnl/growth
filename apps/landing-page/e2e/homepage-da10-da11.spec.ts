import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

test.describe("DA-10 et DA-11 — bénéfices locaux et rentabilité", () => {
  test("cadeaux et métiers : photos, liens et utilisation responsive", async ({ page, context, baseURL }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Les formats sont exercés ensemble.");
    await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/#cas-usage");
    const cards = page.locator("#cas-usage article");
    await expect(cards).toHaveCount(3);
    await expect(cards.locator("h3")).toHaveText(["Café et restaurant", "Institut de beauté", "Boutique"]);
    const images = cards.locator("img");
    await expect(images).toHaveCount(3);
    for (const [index, href] of ["/restaurants", "/instituts-beaute", "/boutiques-commerces"].entries()) {
      await expect(cards.nth(index).getByRole("link", { name: ["Idées pour la restauration", "Idées pour les instituts", "Idées pour les boutiques"][index] })).toHaveAttribute("href", href);
      await expect(cards.nth(index).locator("li")).toHaveCount(3);
      await expect(images.nth(index)).toHaveAttribute("alt", /.+/);
    }
    await page.getByText("Voir plus d’idées de lots").click();
    const selector = page.getByTestId("gift-sector-selectors");
    await selector.getByRole("button", { name: "Restaurant" }).click();
    await expect(page.getByTestId("gift-suggestions-panel")).toContainText("Dessert offert");
    await selector.getByRole("button", { name: "Beauté" }).click();
    await expect(page.getByTestId("gift-suggestions-panel")).toContainText("French offerte");
    await expect(page.locator("#avis-google")).toContainText("L’avis est facultatif. Il ne change ni le jeu, ni le cadeau.");
    for (const width of [1920,1440,1280,1024,768,390,320]) {
      await page.setViewportSize({ width, height: width <= 600 ? 844 : 960 });
      for (const image of await images.all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate((node: HTMLImageElement) => node.decode());
        expect(await image.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.locator("#fonctionnalites").screenshot({ path: testInfo.outputPath(`cadeaux-${width}.png`), animations: "disabled" });
    }
    expect(errors).toEqual([]);
  });

  test("simulateur synchronisé, limites métier, prix FR/CA et accessibilité axe", async ({ page, context, baseURL }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "le parcours complet et axe-core sont exercés dans le test desktop");
    await context.addCookies([{
      name: ANALYTICS_CONSENT_COOKIE,
      value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })),
      url: baseURL!,
    }]);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/#tarifs");
    const economics = page.locator("#tarifs");
    await expect(economics.getByRole("heading", { level: 2 })).toHaveText("Une offre simple. Des coûts explicites.");
    await expect(economics.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /manrope/i);
    const result = economics.locator("output");
    await expect(result).toHaveAccessibleName("Votre seuil de rentabilité estimé");
    await expect(result).toHaveAttribute("aria-live", "polite");
    await expect(result).toHaveAttribute("aria-atomic", "true");
    await expect(result.getByTestId("break-even-value")).toHaveText("2");
    await expect(result.getByTestId("break-even-unit")).toHaveText("Achats supplémentaires par mois");
    await expect(result).toContainText("pour couvrir vos coûts");
    await expect(economics.getByRole("link", { name: /Commencer mes 30 jours gratuits/ })).toHaveAttribute("href", "https://app.okado.app/inscription");
    await expect(economics.getByRole("link", { name: /Voir les conditions/ })).toHaveAttribute("href", "/tarifs");

    const basket = economics.getByRole("spinbutton", { name: "Panier moyen HT (€)" });
    const rate = economics.getByRole("spinbutton", { name: "Taux de marge (%)" });
    const gift = economics.getByRole("spinbutton", { name: "Coût du cadeau par achat supplémentaire (€)" });
    const costs = economics.getByRole("spinbutton", { name: "Autres coûts mensuels (€)" });
    await expect(economics.getByRole("spinbutton")).toHaveCount(4);
    await expect(economics.getByRole("slider")).toHaveCount(4);
    const basketRange = economics.getByRole("slider", { name: "Ajuster visuellement panier moyen ht (€)" });
    await basket.fill("40");
    await expect(basketRange).toHaveValue("40");
    await expect(result.getByTestId("break-even-value")).toHaveText("1");
    await expect(result.getByTestId("break-even-unit")).toHaveText("Achat supplémentaire par mois");
    await basketRange.focus();
    await page.keyboard.press("Home");
    await expect(basket).toHaveValue("0");
    await expect(result.getByTestId("break-even-error")).toContainText("doit être positive");
    expect(Number.parseFloat(await result.getByTestId("break-even-error").evaluate(element => getComputedStyle(element).fontSize))).toBeLessThan(24);

    await basket.fill("350");
    await expect(basket).toHaveValue("350");
    await expect(basketRange).toHaveValue("300");
    await expect(basketRange).toHaveAttribute("aria-valuetext", /350.*plafonné à 300/);
    await basket.fill("35");
    await gift.fill("21");
    await expect(result.getByTestId("break-even-error")).toContainText("doit être positive");
    await gift.fill("4");
    await rate.fill("");
    await expect(result.getByTestId("break-even-error")).toHaveText("Vérifiez les valeurs saisies.");
    await expect(rate).toHaveAttribute("aria-invalid", "true");
    await expect(economics.locator("#calc-rate-error")).toContainText("taux entre 0 et 100 %");
    await rate.fill("101");
    await expect(result.getByTestId("break-even-error")).toHaveText("Vérifiez les valeurs saisies.");
    await expect(rate).toHaveAttribute("aria-invalid", "true");
    await rate.fill("60");
    await costs.fill("1001");
    await expect(costs).toHaveValue("1001");
    await expect(economics.getByRole("slider", { name: "Ajuster visuellement autres coûts mensuels (€)" })).toHaveValue("1000");
    await costs.fill("0");

    await page.goto("/?country=CA#tarifs");
    await expect(economics).toContainText("29 $");
    await expect(economics).toContainText("Taxes calculées au moment de la facturation.");
    await expect(economics).toContainText("Abonnement Canada · 29 $ CAD par mois. Taxes calculées au moment de la facturation.");
    const canadaBasket = economics.getByRole("spinbutton", { name: "Panier moyen (CAD)" });
    const canadaRange = economics.getByRole("slider", { name: "Ajuster visuellement panier moyen (cad)" });
    await expect(canadaBasket).toHaveValue("35");
    await expect(canadaRange).toHaveValue("35");
    await canadaBasket.fill("40");
    await expect(result.getByTestId("break-even-value")).toHaveText("2");
    await page.goto("/?country=FR#tarifs");
    await expect(economics).toContainText("20 €");
    await expect(economics).toContainText("24 € TTC en France, avec une TVA à 20 %.");
    await expect(economics.getByRole("spinbutton", { name: "Panier moyen HT (€)" })).toBeVisible();
    await expect(economics).toContainText("Simulation indicative sur la base de l’abonnement France, 20 € HT par mois.");

    // Auditer tout le contenu une fois révélé, y compris les cartes hors écran.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addScriptTag({ content: axe.source });
    const accessibility = await page.evaluate(async () => {
      const roots = ["#fonctionnalites", "#cas-usage", "#tarifs"].map(selector => document.querySelector(selector)).filter((root): root is Element => root !== null);
      if (roots.length !== 3) return ["missing DA-09/DA-10/DA-11 regions"];
      const result = await (window as unknown as { axe: { run: (context: Element[]) => Promise<{ violations: Array<{ id: string; impact: string | null; nodes: Array<{ target: string[] }> }> }> } }).axe.run(roots);
      return result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) }));
    });
    expect(accessibility, JSON.stringify(accessibility)).toEqual([]);
    expect(errors).toEqual([]);

    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width <= 600 ? 844 : 900 });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("#demo [class*=homeExperience]")).toHaveCSS("background-image", /scene-cafe/);
      await page.evaluate(() => window.scrollTo(0, document.querySelector("#tarifs")!.getBoundingClientRect().top + window.scrollY));
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `débordement global à ${width}px`).toBeLessThanOrEqual(width);
      const numberFontSize = Number.parseFloat(await result.getByTestId("break-even-value").evaluate(element => getComputedStyle(element).fontSize));
      expect(numberFontSize, `taille du nombre calculé à ${width}px`).toBeGreaterThanOrEqual(76);
      expect(numberFontSize, `taille du nombre calculé à ${width}px`).toBeLessThanOrEqual(116);
      await economics.screenshot({ path: testInfo.outputPath(`pricing-${width}.png`), animations: "disabled" });
    }
  });

  test("les curseurs du simulateur répondent à un geste tactile", async ({ page, context, baseURL }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "le geste tactile est exercé dans le projet mobile");
    await context.addCookies([{
      name: ANALYTICS_CONSENT_COOKIE,
      value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })),
      url: baseURL!,
    }]);
    await page.goto("/#tarifs");
    const economics = page.locator("#tarifs");
    const basketRange = economics.getByRole("slider", { name: "Ajuster visuellement panier moyen ht (€)" });
    const basket = economics.getByRole("spinbutton", { name: "Panier moyen HT (€)" });
    await basketRange.scrollIntoViewIfNeeded();
    const bounds = await basketRange.boundingBox();
    expect(bounds).not.toBeNull();
    await page.touchscreen.tap(bounds!.x + bounds!.width * .75, bounds!.y + bounds!.height / 2);
    await expect(basket).not.toHaveValue("35");
    expect(Number(await basket.inputValue())).toBeGreaterThan(35);
  });
});
