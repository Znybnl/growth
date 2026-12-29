import { expect, test, type Locator } from "@playwright/test";
import axe from "axe-core";
import {
  ANALYTICS_CONSENT_COOKIE,
  ANALYTICS_CONSENT_VERSION,
} from "../src/lib/analytics-consent";
import catalog from "../src/lib/homepage-template-catalog.json";

async function setGalleryFilter(group: Locator, label: string) {
  if (await group.evaluate(element => element.tagName === "SELECT")) {
    await group.selectOption({ label });
    return;
  }
  const select = group.locator("select");
  if (await select.isVisible()) await select.selectOption({ label });
  else await group.getByRole("button", { name: label, exact: true }).click();
}

test("recette finale accueil : galerie, simulateur et captures pleine page", async ({ page, context, baseURL }, info) => {
  test.setTimeout(120_000);
  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({
      version: ANALYTICS_CONSENT_VERSION,
      choice: "rejected",
      decidedAt: Date.now(),
    })),
    url: baseURL!,
  }]);
  const errors: string[] = [];
  const fontRequests: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (/\.woff2?(?:\?|$)/i.test(request.url())) fontRequests.push(request.url());
  });
  await page.addInitScript(() => performance.setResourceTimingBufferSize(1000));
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  expect(fontRequests.some(url => /playfair/i.test(url)), "Playfair ne doit pas être préchargée sur la homepage Creative Editorial").toBe(false);
  expect(fontRequests.some(url => /manrope/i.test(url)), "Manrope reste la police de la homepage").toBe(true);
  const hero = page.locator("#hero");
  const demoSection = page.locator("#demo");
  await expect(demoSection.locator("[class*=homeExperience]")).toHaveCSS("background-image", /scene-cafe/);
  await page.goto("/#demo-beauty");
  const beautyGame = page.locator('[data-testid="demo-game"][data-variant="beauty"]');
  await expect(beautyGame.getByTestId("demo-business")).toContainText("L’Institut");
  await expect(beautyGame.getByTestId("demo-business")).not.toContainText("Au Café");
  await expect(beautyGame.locator('[data-testid="demo-wheel"] svg text')).toHaveText([
    "Soin", "Perdu", "−10 %", "Perdu", "Mini soin", "Perdu", "Trousse", "Perdu",
  ]);
  const beautyWheelTheme = await beautyGame.evaluate(element => ({
    accent: getComputedStyle(element).getPropertyValue("--demo-accent").trim(),
    centerInk: getComputedStyle(element.querySelector('[data-testid="demo-play"]')!).color,
    screen: getComputedStyle(element.querySelector('[data-testid="demo-screen"]')!).backgroundImage,
  }));
  expect(beautyWheelTheme).toMatchObject({ accent: "#b28a52", centerInk: "rgb(33, 19, 38)" });
  expect(beautyWheelTheme.screen).toContain("botanical");
  await page.goto("/#demo-restaurant");
  const restaurantGame = page.locator('[data-testid="demo-game"][data-variant="restaurant"]');
  await expect(restaurantGame.getByTestId("demo-business")).toContainText("Au Café");
  await expect(restaurantGame.getByTestId("demo-business")).not.toContainText("GiGi");
  await expect(restaurantGame.locator('[data-testid="demo-wheel"] svg text').first()).toHaveText("Dessert");
  const restaurantWheelTheme = await restaurantGame.evaluate(element => ({
    accent: getComputedStyle(element).getPropertyValue("--demo-accent").trim(),
    centerInk: getComputedStyle(element.querySelector('[data-testid="demo-play"]')!).color,
    screen: getComputedStyle(element.querySelector('[data-testid="demo-screen"]')!).backgroundImage,
  }));
  expect(restaurantWheelTheme).toMatchObject({ accent: "#a75442", centerInk: "rgb(255, 247, 233)" });
  expect(restaurantWheelTheme.screen).toContain("au-cafe-espresso-orange");
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const heroTitle = hero.locator("h1");
  const heroTitleBox = await heroTitle.boundingBox();
  expect(heroTitleBox).not.toBeNull();
  if (page.viewportSize()!.width <= 359) {
    expect(heroTitleBox!.x, "le titre conserve une marge lisible à 320 px").toBeGreaterThanOrEqual(16);
  }
  const heroPrimary = page.getByRole("link", { name: "Créer mon premier jeu" }).first();
  const navigationPrimary = page.getByRole("link", { name: "Essai gratuit" });
  const heroPalette = await hero.evaluate(element => getComputedStyle(element).getPropertyValue("--dplus-violet").trim());
  const [heroButtonColor, navigationButtonColor] = await Promise.all([
    heroPrimary.evaluate(element => getComputedStyle(element).backgroundColor),
    navigationPrimary.evaluate(element => getComputedStyle(element).backgroundColor),
  ]);
  expect(heroPalette).toBe("#6c00f6");
  expect(heroButtonColor).toBe(navigationButtonColor);
  await expect(hero.locator("[class*=homeExperience]")).toHaveCSS("background-image", /scene-cafe/);
  const heroTitleFont = await heroTitle.evaluate(element => getComputedStyle(element).fontFamily);
  expect(heroTitleFont).toMatch(/manrope/i);
  await expect(page.locator("#fonctionnement [data-how-it-works-illustration=customer-plays]")).toHaveAttribute("src", /cliente-telephone/);
  const gallery = page.locator("#modeles");
  await gallery.getByText("Voir tous les modèles et les filtres").click();
  const rail = gallery.getByRole("region", { name: /Galerie des modèles Okado/ });
  await expect(rail.locator("[data-template-id] button").first()).toHaveAccessibleName(/Voir le modèle$/);
  const activityFilter = gallery.getByLabel("Votre activité");
  const mechanicFilter = gallery.getByRole("group", { name: "Votre jeu" });
  const stageBackground = await gallery.getByTestId("home-model-stage").evaluate(element => getComputedStyle(element).backgroundImage);
  expect(stageBackground).toContain("gallery-editorial-stage-v2.svg");
  if (page.viewportSize()!.width <= 767) {
    const filterColumns = await gallery.getByTestId("home-model-explore").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length);
    const expectedColumns = page.viewportSize()!.width <= 359 ? 1 : 2;
    expect(filterColumns, "les filtres sont côte à côte quand la largeur préserve leur lisibilité").toBe(expectedColumns);
  }
  await expect(rail.locator("article")).toHaveCount(catalog.length);
  await expect(rail.locator("article").nth(0)).toContainText("Beauty Pop");
  await expect(rail.locator("article").nth(1)).toContainText("Road trip");
  await expect(rail.locator("article").nth(2)).toContainText("Signature");
  await expect(rail.locator("article").nth(3)).toContainText("Vert bouteille & rubans");
  await expect(rail.getByRole("button", { name: /Signature Glossy/ })).toHaveCount(1);
  await expect(gallery).not.toContainText(/Confetti|Exemple fictif|données de démonstration/i);
  expect(catalog.filter(model => !("kind" in model))).toHaveLength(40);
  expect(catalog.filter(model => "kind" in model && model.kind === "marketing")).toHaveLength(6);
  const travelPositions = catalog.flatMap((model, index) => model.business === "travel" ? [index] : []);
  expect(travelPositions).toHaveLength(8);
  expect(travelPositions.slice(1).every((position, index) => position - travelPositions[index] <= 8), "les modèles de voyage sont répartis dans toute la galerie").toBe(true);
  expect(await rail.evaluate(element => element.scrollWidth)).toBeGreaterThan(await rail.evaluate(element => element.clientWidth));
  await expect(gallery.getByRole("button", { name: "Modèles précédents" })).toBeDisabled();
  await expect(gallery.getByRole("button", { name: "Modèles suivants" })).toBeEnabled();

  await setGalleryFilter(mechanicFilter, "Roue de la fortune");
  await expect(rail.locator("article")).toHaveCount(catalog.filter(model => model.gameType === "wheel").length);
  const beautyWheel = gallery.getByRole("button", { name: /Beauty Pop.*Roue de la fortune.*Voir le modèle$/ });
  await beautyWheel.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Roue de la fortune");
    await expect(dialog).not.toContainText(/Exemple fictif|données de démonstration/i);
    await expect(dialog.getByRole("link", { name: "Créer mon jeu" })).toHaveAttribute("href", "https://app.okado.app/inscription");
    await page.keyboard.press("Escape");
  await expect(beautyWheel).toBeFocused();

  await setGalleryFilter(mechanicFilter, "Ticket à gratter");
  await expect(rail.locator("article")).toHaveCount(catalog.filter(model => model.gameType === "scratch").length);
  await setGalleryFilter(activityFilter, "Boutiques & commerces");
  const retailScratchCount = catalog.filter(model => (model.sectors.includes("all") || model.sectors.includes("retail")) && model.gameType === "scratch").length;
  await expect(rail.locator("article")).toHaveCount(retailScratchCount);
  await expect(rail.locator("article").first()).toContainText("Ticket à gratter");
  await setGalleryFilter(mechanicFilter, "Tous");
  await setGalleryFilter(activityFilter, "Toutes");

  await setGalleryFilter(activityFilter, "Restaurants & cafés");
  await setGalleryFilter(mechanicFilter, "Ticket à gratter");
  await expect(rail).toHaveCount(0);
  await expect(page.locator("#catalogue-complet").getByRole("status")).toHaveText("Aucun modèle ne correspond à ces filtres. Choisissez une autre activité ou mécanique.");
  await expect(gallery.getByRole("button", { name: "Modèles précédents" })).toBeDisabled();
  await expect(gallery.getByRole("button", { name: "Modèles suivants" })).toBeDisabled();
  await setGalleryFilter(activityFilter, "Toutes");
  await setGalleryFilter(mechanicFilter, "Tous");
  await expect(rail.locator("article")).toHaveCount(catalog.length);

  const artStyles = await rail.getByTestId("home-model-art").evaluateAll(elements => elements.map(element => ({
    background: getComputedStyle(element).backgroundColor,
    pseudo: getComputedStyle(element, "::before").content,
    phoneInlineBackground: element.querySelector('[data-testid="home-model-phone"]')?.getAttribute("style") ?? "",
  })));
  expect(artStyles).toHaveLength(catalog.length);
  expect(artStyles.every(style => style.background === "rgba(0, 0, 0, 0)" && style.pseudo === "none" && !/background/i.test(style.phoneInlineBackground))).toBe(true);

  await expect.poll(() => rail.evaluate(element => element.scrollLeft)).toBe(0);
  const firstCard = await rail.locator("article").nth(0).boundingBox();
  const secondCard = await rail.locator("article").nth(1).boundingBox();
  const railBox = await rail.boundingBox();
  expect(firstCard && secondCard && railBox).not.toBeNull();
  if (page.viewportSize()!.width < 768) {
    expect(firstCard!.x + firstCard!.width).toBeLessThanOrEqual(railBox!.x + railBox!.width + 1);
    expect(secondCard!.x).toBeLessThan(railBox!.x + railBox!.width);
    const firstPhone = await rail.getByTestId("home-model-phone").first().boundingBox();
    expect(firstPhone?.width).toBeGreaterThanOrEqual(page.viewportSize()!.width === 320 ? 185 : 215);
  } else if (page.viewportSize()!.width >= 1200) {
    const fullyVisible = await rail.locator("article").evaluateAll((cards, bounds: { left: number; right: number }) => cards.filter(card => {
      const box = card.getBoundingClientRect();
      return box.left >= bounds.left - 1 && box.right <= bounds.right + 1;
    }).length, { left: railBox!.x, right: railBox!.x + railBox!.width });
    expect(fullyVisible).toBe(4);
    const artBottoms = await rail.getByTestId("home-model-art").evaluateAll(elements => elements.slice(0, 4).map(element => element.getBoundingClientRect().bottom));
    expect(Math.max(...artBottoms) - Math.min(...artBottoms)).toBeLessThan(1);
  }

  await rail.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => rail.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  const keyboardPosition = await rail.evaluate(element => element.scrollLeft);
  await gallery.getByRole("button", { name: "Modèles précédents" }).click();
  await expect.poll(() => rail.evaluate(element => element.scrollLeft)).toBeLessThan(keyboardPosition);
  await gallery.getByRole("button", { name: "Modèles suivants" }).click();
  await expect.poll(() => rail.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);

  await page.addScriptTag({ content: axe.source });
  const audit = await page.evaluate(async () => {
    const roots = [document.querySelector("#hero"), document.querySelector("#demo"), document.querySelector("#modeles"), document.querySelector("#tarifs")].filter((root): root is Element => root !== null);
    const result = await (window as unknown as { axe: { run: (context: Element[]) => Promise<{ violations: Array<{ id: string; impact: string | null; nodes: Array<{ target: string[] }> }> }> } }).axe.run(roots);
    return { violations: result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) })) };
  });
  expect(audit.violations, JSON.stringify(audit.violations)).toEqual([]);

  const demo = page.locator("#demo");
  await expect(demo.getByRole("group", { name: "Type de jeu" })).toHaveCount(0);
  await demo.getByRole("link", { name: "Boutiques & commerces" }).click();
  await expect(demo.getByTestId("demo-game")).toHaveAttribute("data-game-type", "scratch");
  await demo.getByRole("link", { name: "Restaurants & cafés" }).click();
  await expect(demo.getByTestId("demo-game")).toHaveAttribute("data-game-type", "wheel");

  const simulator = page.getByRole("region", { name: /Combien de ventes pour couvrir Okado/ });
  const result = simulator.locator("output");
  const includedOffer = page.locator('#tarifs [data-testid="localized-offer"]');
  const includedOfferContrast = await includedOffer.evaluate(card => {
    const cardBackground = getComputedStyle(card).backgroundColor;
    const itemBackgrounds = Array.from(card.querySelectorAll('[class*="includedList"] li'), item => getComputedStyle(item).backgroundColor);
    return { cardBackground, itemBackgrounds };
  });
  expect(includedOfferContrast.itemBackgrounds).toHaveLength(5);
  expect(includedOfferContrast.itemBackgrounds.every(background => background === includedOfferContrast.cardBackground)).toBe(true);
  const basket = simulator.getByRole("spinbutton", { name: "Panier moyen HT (€)" });
  const rate = simulator.getByRole("spinbutton", { name: "Taux de marge (%)" });
  const gift = simulator.getByRole("spinbutton", { name: "Coût du cadeau par achat supplémentaire (€)" });
  await expect(result).toHaveAccessibleName("Votre seuil de rentabilité estimé");
  await expect(result.getByTestId("break-even-value")).toHaveText("2");
  for (const [input, value, expected, reset, resultKind] of [
    [gift, "21", /doit être positive/, "4", "error"],
    [gift, "22", /doit être positive/, "4", "error"],
    [basket, "0", /doit être positive/, "35", "error"],
    [basket, "-1", /Vérifiez/, "35", "error"],
    [basket, "", /Vérifiez/, "35", "error"],
    [rate, "101", /Vérifiez/, "60", "error"],
    [basket, "39.99", /2/, "35", "value"],
    [basket, "40", /1/, "35", "value"],
  ] as const) {
    await input.fill(value);
    await expect(result.getByTestId(resultKind === "error" ? "break-even-error" : "break-even-value")).toHaveText(expected);
    await input.fill(reset);
  }
  await page.evaluate(async step => {
    document.documentElement.style.scrollBehavior = "auto";
    const waitForPaint = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    let position = 0;
    while (position < document.documentElement.scrollHeight) {
      window.scrollTo(0, position);
      await waitForPaint();
      position += step;
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await waitForPaint();
  }, Math.max(240, Math.round(page.viewportSize()!.height * 0.8)));
  await page.locator("main img").evaluateAll(images => Promise.all(images.filter(image => !image.closest("#modeles")).map(image => {
    const img = image as HTMLImageElement;
    img.loading = "eager";
    return img.decode();
  })));
  const howImages = await page.locator("[data-how-it-works-illustration]").evaluateAll(images => images.map(image => {
    const img = image as HTMLImageElement;
    const url = new URL(img.currentSrc);
    const optimizedWidth = Number(url.searchParams.get("w"));
    const timings = performance.getEntriesByName(img.currentSrc) as PerformanceResourceTiming[];
    return { name: img.dataset.howItWorksIllustration, naturalWidth: img.naturalWidth, renderedWidth: img.getBoundingClientRect().width, optimizedWidth, timings: timings.map(timing => ({ transfer: timing.transferSize, decoded: timing.decodedBodySize })) };
  }));
  expect(howImages, "les quatre illustrations sont chargées").toHaveLength(4);
  expect(howImages.every(image => image.naturalWidth > 0 && image.timings.some(timing => timing.transfer > 0 || timing.decoded > 0)), `les illustrations ont été réellement téléchargées : ${JSON.stringify(howImages)}`).toBe(true);
  if (page.viewportSize()!.width <= 600) {
    expect(howImages.every(image => image.optimizedWidth >= image.renderedWidth * 0.85), "la source mobile est adaptée à la largeur réellement affichée").toBe(true);
  }
  await page.addStyleTag({ content: "main.okado-dplus > section { content-visibility: visible !important; contain-intrinsic-size: none !important; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errors).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator("#hero").screenshot({ path: info.outputPath("hero.png"), animations: "disabled" });
  await page.screenshot({ path: info.outputPath("accueil.png"), fullPage: true, animations: "disabled" });

  const canadaPage = await context.newPage();
  await canadaPage.goto("/?country=CA");
  const canadaSimulator = canadaPage.getByRole("region", { name: /Combien de ventes pour couvrir Okado/ });
  await expect(canadaPage.getByTestId("localized-offer").getByText("CAD par mois,", { exact: false })).toBeVisible();
  await expect(canadaPage.getByText("Prix affiché pour le Canada. Taxes calculées au moment de la facturation.")).toBeVisible();
  await expect(canadaSimulator.getByText("Abonnement Canada · 29 $ CAD par mois. Taxes calculées au moment de la facturation.")).toBeVisible();
  const canadaBasket = canadaSimulator.getByRole("spinbutton", { name: "Panier moyen (CAD)" });
  await canadaBasket.fill("40");
  await expect(canadaSimulator.locator("output").getByTestId("break-even-value")).toHaveText("2");
  await canadaPage.close();
});
