import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

test("DA-08 et DA-09 gardent leur composition, leurs données et leurs parcours aux points de rupture", async ({ page, context, baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "les points de rupture sont contrôlés dans le projet desktop");
  test.setTimeout(120_000);
  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })),
    url: baseURL!,
  }]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[] = [];
  const unexpectedRequests: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.method() !== "GET" || /posthog\.com/.test(request.url())) unexpectedRequests.push(request.url());
  });
  await page.route(/https:\/\/[^/]*posthog\.com\//, route => route.abort());
  await page.goto("/");

  await expect(page.locator("#hero img")).toHaveCount(1);
  await expect(page.locator("#hero img").first()).toHaveAttribute("fetchpriority", "high");

  const merchant = page.locator("#suivi");
  const gifts = page.locator("#fonctionnalites");
  await expect(merchant.getByRole("heading", { level: 2 })).toHaveText("Toute votre opération, sous contrôle.");
  await expect(merchant).not.toContainText("INDICATEURS ILLUSTRATIFS");
  await expect(merchant.getByText("Indicateurs actualisés à l’ouverture, évolution de l’activité et jeux récents.", { exact: true })).toBeVisible();
  await expect(merchant.getByTestId("merchant-dashboard-illustration")).toHaveAttribute("src", "/images/homepage/creative-editorial/dashboard-editorial-premium.svg");
  await expect(merchant.getByTestId("merchant-dashboard-illustration")).toHaveAttribute("alt", "");
  await expect(merchant.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /Manrope/i);
  await expect(merchant.locator("article h3")).toHaveText([
    "Vos jeux en un regard",
    "Choisissez votre univers",
    "Vos lots, vos règles",
    "Affichez votre jeu",
    "Scannez le QR du gagnant",
    "Retrouvez les contacts de vos jeux",
  ]);
  await expect(merchant.locator("[data-testid='merchant-bento'] > article")).toHaveCount(5);
  await expect(merchant.getByTestId("merchant-offerings").getByRole("heading", { level: 3 })).toHaveText(["Vos lots, vos règles", "Affichez votre jeu"]);
  await expect(merchant.getByTestId("merchant-prize-illustration").locator("img")).toHaveAttribute("alt", "");
  await expect(merchant.getByTestId("merchant-prize-values").locator("dt")).toHaveText(["Probabilité", "Stock", "Coût estimé"]);
  await expect(merchant.getByTestId("merchant-prize-values").locator("dd")).toHaveText(["10 %", "20", "4,00 €"]);
  await expect(merchant.getByTestId("merchant-prize-name")).toContainText("Produit de soin découverte");
  await expect(merchant.getByTestId("merchant-prize-name")).toContainText("dans la limite du stock");
  await expect(merchant.getByTestId("merchant-prize-conditions")).toContainText("Conditions de retrait définies par l’établissement.");
  await expect(merchant.getByTestId("merchant-prize-values").locator("dd").last()).toHaveCSS("white-space", "nowrap");
  await expect(merchant.getByRole("img", { name: /Affiche Maison Sépia/ })).toBeVisible();
  const editorGame = merchant.getByTestId("merchant-linstitut-editor");
  const posterGame = merchant.getByTestId("merchant-linstitut-poster");
  await expect(editorGame).toHaveAttribute("src", "/images/homepage/creative-editorial/l-institut-game.webp");
  await expect(posterGame).toHaveAttribute("src", "/images/homepage/creative-editorial/l-institut-game.webp");
  await expect(editorGame).toHaveAttribute("alt", /L’Institut.*Institut de beauté/);
  await expect(posterGame).toHaveAttribute("alt", /L’Institut.*institut de beauté/);
  await expect(merchant.getByRole("group", { name: /Exemples de supports personnalisés/ })).toBeVisible();
  await expect(merchant).toContainText("Deux exemples de supports de communication et de jeux personnalisés.");
  await expect(merchant).toContainText("Formats disponibles : A4, A5 et QR code seul.");
  await expect(editorGame).toBeVisible();
  await expect(posterGame).toBeVisible();
  await expect(merchant.getByTestId("merchant-editor-preview")).toHaveAttribute("aria-label", /L’Institut/);
  await expect(merchant.locator('[aria-label="Options d’apparence disponibles dans l’éditeur Okado"] li')).toHaveText([
    "Modèles",
    "Logo",
    "Couleurs",
    "Texte",
    "Fond",
    "Autres réglages",
  ]);
  const redemptionFlow = merchant.getByRole("list", { name: "Étapes réelles du retrait d’un gain" });
  await expect(redemptionFlow.locator("li")).toHaveCount(4);
  await expect(redemptionFlow).toContainText("Le client présente son QR individuel");
  await expect(redemptionFlow).toContainText("Scannez ou saisissez son code");
  await expect(redemptionFlow).toContainText("Contrôlez les conditions avec le PIN");
  await expect(redemptionFlow).toContainText("Le retrait est enregistré et le suivi actualisé");
  await expect(merchant).not.toContainText(/Adresse de démon|nextjs-portal|Exemple fictif|données de démonstration/i);
  await expect(merchant.getByRole("link", { name: "Découvrir le suivi des gains" })).toHaveAttribute("href", "/guides/mesurer-jeu-qr-code");
  await expect(merchant).toContainText("Le consentement à recevoir des offres reste facultatif et indépendant du jeu et des gains.");
  await expect(merchant).toContainText("Accord enregistré");
  await expect(merchant).toContainText("Sans accord");
  await expect(merchant.getByRole("group", { name: "États de consentement marketing" }).locator("img")).toHaveCount(0);
  await expect(merchant.getByRole("group", { name: "États de consentement marketing" })).toContainText("Accord enregistré");
  await expect(merchant.getByRole("group", { name: "États de consentement marketing" })).toContainText("Sans accord");
  await expect(merchant.getByTestId("merchant-gains").locator("svg[aria-hidden=true]").first()).toBeVisible();
  const contactsIllustration = merchant.getByTestId("merchant-contacts-illustration");
  await expect(contactsIllustration).toBeVisible();
  await expect(contactsIllustration).toHaveAttribute("src", "/images/homepage/creative-editorial/contacts-consent-editorial.svg");
  await expect(contactsIllustration).toHaveAttribute("alt", "");
  await expect(merchant.getByTestId("merchant-contacts-composition").locator("a, picture")).toHaveCount(0);

  await expect(gifts.getByRole("heading", { level: 2 })).toHaveText("Votre budget, vos règles.");
  await expect(gifts.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /Manrope/i);
  await expect(gifts.getByRole("region", { name: "Exemples de cadeaux selon votre activité" }).locator("article")).toHaveCount(3);
  await expect(gifts.locator("article h3")).toHaveText(["Dessert offert", "Un produit de soin offert", "Un produit découverte"]);
  await expect(gifts.getByRole("heading", { name: "Des réglages adaptés à votre activité." })).toBeVisible();
  await expect(gifts).toContainText("Coût estimé");
  await expect(gifts).toContainText("Probabilité");
  await expect(gifts).toContainText("Stock");
  await expect(gifts).toContainText("Conditions");

  for (const [label, reward, hash] of [
    ["Beauté", "French offerte", "beauty"],
    ["Restaurant", "Dessert offert", "restaurant"],
    ["Commerce", "Produit découverte", "retail"],
  ]) {
    await gifts.getByRole("group", { name: "Activité des exemples de lots" }).getByRole("button", { name: label, exact: true }).click();
    await expect(gifts).toContainText(reward);
    await expect(gifts.getByRole("link", { name: "Essayer cet univers" })).toHaveAttribute("href", `#demo-${hash}`);
    await expect(gifts.getByTestId("gift-suggestion")).toHaveCount(3);
    for (const suggestion of await gifts.getByTestId("gift-suggestion").all()) {
      await expect(suggestion).toContainText(/\d+ %/);
      await expect(suggestion).toContainText(/Coût estimé pour l’établissement : \d+(?:,\d{2})?\s€/);
      await expect(suggestion.locator("p")).not.toBeEmpty();
    }
  }

  await page.addScriptTag({ content: axe.source });
  const accessibility = await page.evaluate(async () => {
    const roots = [document.querySelector("#suivi"), document.querySelector("#fonctionnalites")].filter((root): root is Element => root !== null);
    const result = await (window as unknown as { axe: { run: (context: Element[]) => Promise<{ violations: Array<{ id: string; impact: string | null; nodes: Array<{ target: string[] }> }> }> } }).axe.run(roots);
    return result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) }));
  });
  expect(accessibility, JSON.stringify(accessibility)).toEqual([]);

  for (const width of [1920, 1440, 1280, 1024, 820, 768, 767, 600, 480, 390, 360, 320]) {
    const height = width === 1440 ? 900 : width === 768 ? 1024 : width === 390 || width === 320 ? 844 : width < 768 ? 844 : 960;
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `débordement global à ${width}px`).toBeLessThanOrEqual(width);
    for (const section of [merchant, gifts]) {
      expect(await section.evaluate(element => element.scrollWidth), `débordement de ${await section.getAttribute("id")} à ${width}px`).toBeLessThanOrEqual(await section.evaluate(element => element.clientWidth) + 1);
    }
    const bento = merchant.getByTestId("merchant-bento");
    const merchantCards = bento.locator("article");
    const cardRects = await merchantCards.evaluateAll(nodes => nodes.map(node => {
      const { x, y, width: cardWidth, height } = node.getBoundingClientRect();
      return { x, y, width: cardWidth, height, right: x + cardWidth };
    }));
    const gridWidth = await bento.evaluate(node => node.getBoundingClientRect().width);
    if (width >= 768 && width <= 1023) {
      expect(cardRects[0].width, `tableau de bord pleine largeur à ${width}px`).toBeGreaterThan(gridWidth * 0.9);
      expect(cardRects[1].width, `éditeur pleine largeur à ${width}px`).toBeGreaterThan(gridWidth * 0.9);
      for (const rect of cardRects) {
        expect(rect.width, `composition marchande pleine largeur à ${width}px`).toBeGreaterThan(gridWidth * 0.9);
      }
      const offeringsRects = await merchant.getByTestId("merchant-offerings").locator("section").evaluateAll(nodes => nodes.map(node => {
        const { x, y, width: sectionWidth } = node.getBoundingClientRect();
        return { x, y, width: sectionWidth, right: x + sectionWidth };
      }));
      expect(Math.abs(offeringsRects[0].y - offeringsRects[1].y), `récompenses et supports alignés dans la composition A+ à ${width}px`).toBeLessThan(2);
      expect(offeringsRects[0].right, `récompenses et supports côte à côte à ${width}px`).toBeLessThanOrEqual(offeringsRects[1].x + 1);
      expect(cardRects[4].y, `contacts après le suivi des gains à ${width}px`).toBeGreaterThan(cardRects[3].y);
    } else if (width < 768) {
      for (const rect of cardRects) {
        expect(rect.width, `carte marchande pleine largeur à ${width}px`).toBeGreaterThan(gridWidth * 0.96);
      }
    }
    expect(await redemptionFlow.evaluate(element => element.scrollWidth), `parcours de retrait sans débordement à ${width}px`).toBeLessThanOrEqual(await redemptionFlow.evaluate(element => element.clientWidth));
    const prizeName = merchant.getByTestId("merchant-prize-name");
    expect(await prizeName.evaluate(element => element.scrollWidth), `nom du lot sans débordement à ${width}px`).toBeLessThanOrEqual(await prizeName.evaluate(element => element.clientWidth));
    expect(await merchant.getByTestId("merchant-prize-values").locator("dd").last().evaluate(element => element.getBoundingClientRect().width), `montant visible à ${width}px`).toBeGreaterThan(0);
    const giftButtons = gifts.getByRole("group", { name: "Activité des exemples de lots" }).getByRole("button");
    const giftButtonRects = await giftButtons.evaluateAll(nodes => nodes.map(node => {
      const { x, y, width: buttonWidth } = node.getBoundingClientRect();
      return { x, y, width: buttonWidth };
    }));
    if (width >= 360 && width <= 767) {
      expect(Math.max(...giftButtonRects.map(rect => rect.y)) - Math.min(...giftButtonRects.map(rect => rect.y)), `trois sélecteurs alignés à ${width}px`).toBeLessThan(2);
    } else if (width < 360) {
      expect(giftButtonRects[1].y).toBeGreaterThan(giftButtonRects[0].y);
      expect(giftButtonRects[2].y).toBeGreaterThan(giftButtonRects[1].y);
      expect(Math.max(...giftButtonRects.map(rect => rect.width)) - Math.min(...giftButtonRects.map(rect => rect.width))).toBeLessThan(2);
    }
    const images = await page.locator("#suivi img:visible, #fonctionnalites img:visible").evaluateAll(async (nodes) => {
      const visibleImages = nodes as HTMLImageElement[];
      for (const image of visibleImages) {
        image.loading = "eager";
        image.scrollIntoView({ block: "center", inline: "nearest" });
        await image.decode();
      }
      return visibleImages.map(image => ({ complete: image.complete, width: image.naturalWidth, src: image.currentSrc }));
    });
    expect(images.every(image => image.complete && image.width > 0), `image indisponible à ${width}px`).toBe(true);
    const gameImages = await merchant.locator("[data-testid='merchant-linstitut-editor'], [data-testid='merchant-linstitut-poster']").evaluateAll(nodes => nodes.map(node => {
      const image = node as HTMLImageElement;
      return { src: image.getAttribute("src"), complete: image.complete, width: image.naturalWidth, ratio: image.naturalWidth / image.naturalHeight };
    }));
    expect(gameImages.map(image => image.src), `même ressource L’Institut réutilisée à ${width}px`).toEqual([
      "/images/homepage/creative-editorial/l-institut-game.webp",
      "/images/homepage/creative-editorial/l-institut-game.webp",
    ]);
    expect(gameImages.every(image => image.complete && image.width > 0 && Math.abs(image.ratio - 813 / 1683) < 0.01), `jeu L’Institut net et entier à ${width}px`).toBe(true);
    const contactImageDimensions = await contactsIllustration.evaluate(element => {
      const image = element as HTMLImageElement;
      return { complete: image.complete, width: image.naturalWidth, ratio: image.naturalWidth / image.naturalHeight };
    });
    expect(contactImageDimensions.complete && contactImageDimensions.width > 0, `SVG de consentement chargé à ${width}px`).toBe(true);
    expect(contactImageDimensions.ratio, `proportions SVG de consentement conservées à ${width}px`).toBeCloseTo(760 / 440, 2);
    const dashboardIllustration = await merchant.getByTestId("merchant-dashboard-illustration").evaluate(element => {
      const image = element as HTMLImageElement;
      return { naturalRatio: image.naturalWidth / image.naturalHeight, renderedRatio: image.getBoundingClientRect().width / image.getBoundingClientRect().height };
    });
    expect(dashboardIllustration.naturalRatio).toBeCloseTo(760 / 480, 1);
    expect(dashboardIllustration.renderedRatio).toBeCloseTo(760 / 480, 1);
    if (width <= 600) {
      await expect(contactsIllustration).toBeVisible();
      const dashboardSource = await merchant.getByTestId("merchant-dashboard-illustration").evaluate(element => decodeURIComponent((element as HTMLImageElement).currentSrc));
      expect(dashboardSource, "l’illustration vectorielle est conservée à son ratio intégral sur mobile").toContain("dashboard-editorial-premium.svg");
      expect(await page.locator('#benefices [data-benefit="animation"] img').evaluate(el => decodeURIComponent((el as HTMLImageElement).currentSrc))).toContain("benefit-animation-v4");
      await expect(gifts.getByRole("region", { name: "Exemples de cadeaux selon votre activité" })).toHaveCSS("overflow-x", "visible");
    }
    if ([1440, 768, 390, 320].includes(width)) {
      await merchant.screenshot({ path: info.outputPath(`da-08-merchant-${width}.png`), animations: "disabled", style: "header.sticky { visibility: hidden !important; }" });
      await gifts.screenshot({ path: info.outputPath(`da-09-rewards-${width}.png`), animations: "disabled", style: "header.sticky { visibility: hidden !important; }" });
    }
  }

  expect(unexpectedRequests).toEqual([]);
  expect(errors).toEqual([]);
});
