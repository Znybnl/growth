import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

test.describe("DA-10 et DA-11 — bénéfices locaux et rentabilité", () => {
  test("photos des secteurs, parcours retail et disposition responsive", async ({ page, context, baseURL }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "les sept largeurs sont exercées dans le test desktop");
    await context.addCookies([{
      name: ANALYTICS_CONSENT_COOKIE,
      value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })),
      url: baseURL!,
    }]);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/#cas-usage");

    const sectors = page.locator("#cas-usage");
    await expect(sectors.getByRole("heading", { level: 2 })).toHaveText("Pensé pour votre activité.");
    await expect(sectors.locator("article h3")).toHaveText([
      "Beauté & bien-être",
      "Restaurants & cafés",
      "Boutiques & commerces",
    ]);
    const cards = sectors.locator("article");
    const images = cards.locator("img");
    await expect(images).toHaveCount(3);
    const rewardImages = page.locator("#fonctionnalites [role='region'][aria-label='Exemples de cadeaux selon votre activité'] img");
    const giftSection = page.locator("#fonctionnalites");
    const giftSelections = giftSection.getByTestId("gift-sector-selectors");
    const giftSuggestions = giftSection.getByTestId("gift-suggestions-panel");
    const giftNote = giftSection.getByTestId("gift-example-note");
    const giftControls = giftSection.getByTestId("gift-control-panel");
    const giftActions = giftSection.getByTestId("gift-actions");
    await expect(rewardImages).toHaveCount(3);
    for (const [index, alt] of [
      "Espace d’un institut de beauté avec postes de manucure et une esthéticienne à son travail.",
      "Salle de restaurant avec banquette et cuisine ouverte, prête à accueillir les clients.",
      "Boutique de vêtements avec portants et présentoirs dans un espace bleu contemporain.",
    ].entries()) {
      const image = images.nth(index);
      await expect(image).toHaveAttribute("alt", alt);
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).complete && (node as HTMLImageElement).naturalWidth > 0)).toBe(true);
    }
    await expect(sectors.getByRole("link", { name: /Explorer la beauté/ })).toHaveAttribute("href", "/instituts-beaute");
    await expect(sectors.getByRole("link", { name: /Explorer la restauration/ })).toHaveAttribute("href", "/restaurants");
    await expect(sectors.getByRole("link", { name: /Découvrir les boutiques/ })).toHaveAttribute("href", "/boutiques-commerces");
    await expect(sectors).toContainText("visibilité locale");
    await expect(sectors).toContainText("Les avis restent facultatifs. Ils ne conditionnent ni la participation au jeu ni l’obtention d’un cadeau.");
    const localVisibility = sectors.locator("[aria-labelledby='local-visibility-title']");
    await expect(localVisibility.getByRole("heading", { level: 3 })).toHaveText("Renforcez votre visibilité locale sur Google.");
    await expect(localVisibility).toContainText("Proposez un lien vers votre fiche Google pour aider vos clients à retrouver votre établissement et à partager librement leur expérience. Les avis peuvent soutenir votre visibilité locale.");
    await expect(localVisibility).not.toContainText(/\d+\s*(?:avis|étoiles?)|[★☆]/i);
    await expect(localVisibility.getByTestId("local-visibility-illustration")).toHaveAttribute("src", "/images/homepage/creative-editorial/local-visibility-editorial.svg");
    await expect(localVisibility.getByTestId("local-visibility-illustration")).toHaveAttribute("alt", "");
    await expect(localVisibility.getByRole("heading", { level: 3 })).toHaveCSS("font-family", /Manrope/i);

    await page.goto("/#demo-beauty");
    const demo = page.locator("#demo");
    await demo.getByRole("button", { name: "Ticket à gratter", exact: true }).click();
    await expect(demo.getByRole("button", { name: "Ticket à gratter", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.goto("/#cas-usage");
    await sectors.getByRole("link", { name: /Découvrir les boutiques/ }).click();
    await expect(page).toHaveURL(/\/boutiques-commerces$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Faites jouer vos clients");
    await page.goto("/#demo-retail");
    await expect(page).toHaveURL(/#demo-retail$/);
    await expect(demo.getByRole("navigation", { name: "Activité de la démo" }).getByRole("link", { name: "Boutiques & commerces" })).toHaveAttribute("aria-current", "true");
    await expect(demo.getByRole("button", { name: "Ticket à gratter", exact: true })).toHaveAttribute("aria-pressed", "true");

    for (const width of [1920, 1440, 1280, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width <= 600 ? 844 : 960 });
      await page.evaluate(() => document.fonts.ready);
      for (const image of await images.all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate(node => (node as HTMLImageElement).decode());
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `débordement global à ${width}px`).toBeLessThanOrEqual(width);
      expect(await sectors.evaluate(section => section.scrollWidth), `débordement de la section secteur à ${width}px`).toBeLessThanOrEqual(await sectors.evaluate(section => section.clientWidth) + 1);
      if (width <= 600) {
        const mobileSources = await images.evaluateAll(nodes => nodes.map(node => (node as HTMLImageElement).currentSrc));
        expect(mobileSources.every((src, index) => src.includes(["activity-beauty-v2", "activity-restaurant-v2", "activity-retail-v2"][index])), `source mobile du secteur à ${width}px`).toBe(true);
        await expect(rewardImages.first()).toHaveCSS("object-position", "50% 78%");
      }
      if (width === 768) {
        await expect(rewardImages.first()).toHaveCSS("object-position", "50% 78%");
        await giftSection.screenshot({ path: testInfo.outputPath("gift-dessert-768.png"), animations: "disabled" });
      }
      if (width <= 900) {
        const [selectorsBox, suggestionsBox, noteBox, controlsBox, actionsBox] = await Promise.all([
          giftSelections.boundingBox(), giftSuggestions.boundingBox(), giftNote.boundingBox(), giftControls.boundingBox(), giftActions.boundingBox(),
        ]);
        expect([selectorsBox, suggestionsBox, noteBox, controlsBox, actionsBox].every(Boolean), `blocs de la bibliothèque visibles à ${width}px`).toBe(true);
        expect(suggestionsBox!.y).toBeGreaterThanOrEqual(selectorsBox!.y + selectorsBox!.height - 1);
        expect(noteBox!.y).toBeGreaterThanOrEqual(suggestionsBox!.y + suggestionsBox!.height - 1);
        expect(controlsBox!.y).toBeGreaterThanOrEqual(noteBox!.y + noteBox!.height - 1);
        expect(actionsBox!.y).toBeGreaterThanOrEqual(controlsBox!.y + controlsBox!.height - 1);
      }
      if (width <= 390) {
        await giftSelections.getByRole("button", { name: "Restaurant" }).click();
        const giftCopy = await giftSection.innerText();
        expect(giftCopy).toContain("2,50\u00a0€");
        expect(giftCopy).toContain("1,20\u00a0€");
        expect(giftCopy).toContain("découverte\u202f:");
        await giftSelections.getByRole("button", { name: "Beauté" }).click();
      }
      const localCopy = await localVisibility.getByTestId("local-visibility-copy").boundingBox();
      const localArt = await localVisibility.getByTestId("local-visibility-art").boundingBox();
      const localNote = await localVisibility.getByTestId("local-visibility-note").boundingBox();
      expect(localCopy).not.toBeNull();
      expect(localArt).not.toBeNull();
      expect(localNote).not.toBeNull();
      if (width <= 600) {
        expect(localArt!.y).toBeGreaterThanOrEqual(localCopy!.y + localCopy!.height);
        expect(localNote!.y).toBeGreaterThanOrEqual(localArt!.y + localArt!.height - 1);
      } else {
        expect(localArt!.x).toBeGreaterThan(localCopy!.x);
        expect(localArt!.width).toBeGreaterThan(300);
      }
      if ([1440, 768, 390, 320].includes(width)) {
        await sectors.screenshot({ path: testInfo.outputPath(`sectors-${width}.png`), animations: "disabled" });
      }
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
    await expect(result.getByText("Pour couvrir vos coûts mensuels estimés.")).toBeVisible();
    await expect(economics.getByRole("link", { name: /Essayer Okado gratuitement/ })).toHaveAttribute("href", "https://app.okado.app/inscription");
    await expect(economics.getByRole("link", { name: /Essayer gratuitement/ })).toHaveAttribute("href", "https://app.okado.app/inscription");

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
    await expect(economics).toContainText("24,00 € TTC en France avec TVA à 20 %.");
    await expect(economics.getByRole("spinbutton", { name: "Panier moyen HT (€)" })).toBeVisible();
    await expect(economics).toContainText("Abonnement France · 20 € HT par mois.");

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
      if (width <= 600) {
        const selectedHeroImage = await page.locator("#hero img").evaluate(async element => {
          const image = element as HTMLImageElement;
          await image.decode();
          return new URL(image.currentSrc).pathname;
        });
        expect(selectedHeroImage, `variante mobile du Hero à ${width}px`).toContain("hero-header-2-mobile-480.");
      }
      await page.evaluate(() => window.scrollTo(0, document.querySelector("#tarifs")!.getBoundingClientRect().top + window.scrollY));
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `débordement global à ${width}px`).toBeLessThanOrEqual(width);
      const numberFontSize = Number.parseFloat(await result.getByTestId("break-even-value").evaluate(element => getComputedStyle(element).fontSize));
      expect(numberFontSize, `taille du nombre calculé à ${width}px`).toBeGreaterThanOrEqual(width <= 600 ? 48 : 64);
      expect(numberFontSize, `taille du nombre calculé à ${width}px`).toBeLessThanOrEqual(width <= 600 ? 64 : 96);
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
