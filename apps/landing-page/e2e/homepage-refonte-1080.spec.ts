import { expect, test } from "@playwright/test";

test("@visual-1280 le bouton Jouer reste opaque et immobile pendant la rotation", async ({ page, context, baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "les formats ordinateur et mobile sont vérifiés dans cette matrice");
  test.setTimeout(60_000);
  await context.addCookies([{ name: "okado_analytics_consent", value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1280, height: 600 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const demo = page.locator("#demo");
    for (const [sector, minimumRatio] of [["Restaurants & cafés", 0.269], ["Beauté & bien-être", 0.326]] as const) {
      await demo.getByRole("link", { name: sector, exact: true }).click();
      await demo.getByTestId("demo-phone").evaluate(element => window.scrollTo({ top: element.getBoundingClientRect().top + scrollY - 80, behavior: "instant" }));
      const button = demo.getByTestId("demo-play");
      const wheel = demo.getByTestId("demo-wheel").locator("..").locator("..");
      await button.click();
      await expect(button).toBeDisabled();
      await expect(button).toHaveAccessibleName("Roue en cours de rotation");
      await expect(button).toHaveCSS("opacity", "1");
      await expect(button.locator("span")).toHaveCSS("display", "none");
      await expect(demo.getByRole("status").filter({ hasText: "La roue tourne…" })).toHaveText("La roue tourne…");
      await expect(demo.locator('[class*="wheelHint"]')).toBeHidden();
      const [buttonBox, wheelBox] = await Promise.all([button.boundingBox(), wheel.boundingBox()]);
      expect(buttonBox!.width / wheelBox!.width).toBeGreaterThanOrEqual(minimumRatio);
      expect(Math.abs(buttonBox!.x + buttonBox!.width / 2 - wheelBox!.x - wheelBox!.width / 2)).toBeLessThan(1);
      await page.waitForTimeout(450);
      await page.screenshot({ path: info.outputPath(`roue-${sector.startsWith("Restaurants") ? "cafe" : "institut"}-${viewport.width}x${viewport.height}.png`) });
      await expect(demo.getByRole("heading", { name: /Bravo !/ })).toBeVisible();
    }
  }
});

test("les photos de lots utilisent les originaux et une définition adaptée aux écrans haute densité", async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "les formats ordinateur et mobile sont vérifiés ici");
  for (const width of [1280, 390]) {
    const context = await browser.newContext({ baseURL, viewport: { width, height: 844 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await page.goto("/");
    const rewards = page.getByRole("region", { name: "Exemples de cadeaux selon votre activité" });
    for (const [index, original] of ["reward-restaurant-v2", "reward-beauty-v2", "reward-retail-v2"].entries()) {
      const picture = rewards.locator("img").nth(index);
      await picture.scrollIntoViewIfNeeded();
      const image = await picture.evaluate(async (element: HTMLImageElement) => {
        await element.decode();
        return { url: decodeURIComponent(element.currentSrc), renderedWidth: element.getBoundingClientRect().width, dpr: devicePixelRatio };
      });
      const url = new URL(image.url);
      expect(image.url).toContain(original);
      expect(url.searchParams.get("q")).toBe("90");
      expect(Number(url.searchParams.get("w"))).toBeGreaterThanOrEqual(image.renderedWidth * image.dpr);
    }
    await context.close();
  }
});

test("changer de scénario pendant la rotation annule le résultat différé", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const cookie = page.getByRole("button", { name: "Continuer sans accepter" });
  if (await cookie.isVisible()) await cookie.click();
  const demo = page.locator("#demo");
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(demo.getByTestId("demo-screen")).toHaveAttribute("data-screen-step", "spinning");
  await demo.getByRole("link", { name: "Beauté & bien-être" }).click();
  await page.waitForTimeout(2300);
  await expect(demo.getByTestId("demo-screen")).toHaveAttribute("data-screen-step", "intro");
  await expect(demo.getByTestId("demo-game")).toHaveAttribute("data-variant", "beauty");
});

test("les trois scénarios conservent le fond et reprennent le parcours simplifié", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "les formats sont vérifiés dans cette matrice");
  test.setTimeout(120_000);
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1280, height: 600 }, { width: 820, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const cookie = page.getByRole("button", { name: "Continuer sans accepter" });
    if (await cookie.isVisible()) await cookie.click();
    const demo = page.locator("#demo");
    const screen = demo.getByTestId("demo-screen");
    await expect(demo.getByRole("group", { name: "Type de jeu" })).toHaveCount(0);
    await expect(page.getByLabel("Repères Okado")).toContainText("40+ modèles");
    for (const [sector, asset, prize, scratch] of [["Café", "au-cafe-espresso-orange", "Un cookie offert", false], ["Institut", "botanical", "Un soin visage offert", false], ["Boutique", "noir-et-or", "Un produit découverte offert", true]] as const) {
      await demo.getByRole("navigation", { name: "Activité de la démo" }).getByText(sector, { exact: true }).click();
      await expect(screen).toHaveCSS("background-image", new RegExp(asset));
      await expect(demo.getByRole("heading", { name: "Avant de jouer" })).toHaveCount(0);
      if (scratch) {
        await expect(demo.getByTestId("demo-scratch")).toBeVisible();
        const reveal = demo.getByRole("button", { name: "Révéler sans gratter le ticket" });
        await expect(reveal).toHaveText("Révéler sans gratter");
        await reveal.click();
      } else await demo.getByRole("button", { name: "Jouer", exact: true }).click();
      await expect(screen).toHaveAttribute("data-screen-step", "form");
      await expect(screen).toHaveCSS("background-image", new RegExp(asset));
      await expect(demo.getByRole("heading", { name: `Bravo ! ${prize}` })).toBeFocused();
      await expect(demo.getByRole("heading", { name: `Bravo ! ${prize}` }).locator("span")).toHaveCSS("color", "rgb(108, 0, 246)");
      await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
      await expect(demo.getByRole("heading", { name: prize, exact: true })).toBeFocused();
      await expect(demo.getByText("L’e-mail que reçoit votre client")).toBeVisible();
      await expect(demo.getByRole("img", { name: "Repère du QR code individuel" })).toBeVisible();
      await expect(demo.getByRole("link", { name: "Créer mon jeu" })).toHaveAttribute("href", "https://app.okado.app/inscription");
      await expect(demo.getByLabel("E-mail de démonstration")).toHaveCount(0);
      await demo.getByRole("button", { name: "Rejouer" }).click();
      await expect(screen).toHaveAttribute("data-screen-step", "intro");
      await expect(demo.getByRole("button", { name: scratch ? "Révéler sans gratter le ticket" : "Jouer", exact: true })).toBeFocused();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  }
});
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

test("la scène d’accueil conserve la démo et ses choix à 1280 × 720 et sur mobile", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const scene = page.locator("#demo");
    await expect(scene).toBeVisible();
    await expect(scene.getByRole("navigation", { name: "Activité de la démo" })).toBeVisible();
    const screen = scene.getByTestId("demo-screen");
    const wheel = scene.getByTestId("demo-wheel");
    const screenBox = await screen.boundingBox();
    const wheelBox = await wheel.boundingBox();
    expect(screenBox && wheelBox).not.toBeNull();
    expect(Math.abs(screenBox!.height / screenBox!.width - 1357 / 640)).toBeLessThan(0.04);
    expect(Math.abs((wheelBox!.y - screenBox!.y) / screenBox!.height - 0.4042)).toBeLessThan(0.01);
    await expect(screen).toHaveCSS("background-image", /au-cafe-espresso-orange\.webp/);
    await expect.poll(() => scene.getByTestId("demo-wheel").evaluate(el => getComputedStyle(el.closest('[class*="wheel"]')!, "::before").animationName)).toContain("demoPulse");
    const beauty = scene.getByRole("link", { name: "Beauté & bien-être" });
    await beauty.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await beauty.click();
    await expect(beauty).toHaveAttribute("aria-current", "true");
    await expect(scene.getByTestId("demo-game")).toHaveAttribute("data-variant", "beauty");
    expect(Math.abs(await page.evaluate(() => window.scrollY) - scrollBefore)).toBeLessThan(3);
    await expect(scene.getByRole("group", { name: "Type de jeu" })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`accueil-${viewport.width}.png`) });
  }
});

test("l’option B reste lisible et ses commandes ne se chevauchent pas", async ({ page }) => {
  for (const viewport of [{ width: 961, height: 720 }, { width: 1024, height: 768 }, { width: 1280, height: 600 }, { width: 1280, height: 720 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const hero = page.locator("#hero");
    const intro = hero.getByRole("heading", { level: 1 });
    const phone = hero.getByTestId("demo-phone");
    const controls = hero.getByRole("navigation", { name: "Activité de la démo" });
    await expect(hero.getByTestId("demo-disclaimer")).toHaveCount(0);
    await expect(hero.getByRole("button", { name: "Redémarrer la démo" })).toHaveCount(0);
    await expect(intro).toHaveCSS("color", "rgb(255, 255, 255)");
    const [titleRight, phoneBox, controlsBox] = await Promise.all([intro.evaluate(element => { const range = document.createRange(); range.selectNodeContents(element); return Math.max(...Array.from(range.getClientRects(), rect => rect.right)); }), phone.boundingBox(), controls.boundingBox()]);
    expect(titleRight).toBeLessThanOrEqual(phoneBox!.x + 1);
    expect(phoneBox!.x + phoneBox!.width).toBeLessThanOrEqual(controlsBox!.x);
    expect(controlsBox!.y + controlsBox!.height).toBeLessThanOrEqual(viewport.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  }
});

test("la barre mobile laisse les tarifs et les préférences cookies accessibles", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const preferences = page.locator("#okado-cookie-preferences");
  if (await preferences.isVisible()) await preferences.getByRole("button", { name: "Continuer sans accepter" }).click();
  await page.locator("#avis-google").scrollIntoViewIfNeeded();
  const bar = page.getByRole("complementary", { name: "Essayer Okado" });
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("link", { name: "Créer mon jeu" })).toHaveAttribute("href", /inscription/);
  await page.locator("#tarifs").scrollIntoViewIfNeeded();
  await expect(bar).toBeHidden();
  await expect(page.locator("#tarifs input").first()).toBeVisible();
});

test("l’aperçu des modèles reste centré et fermable", async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.getByText("Voir tous les modèles et les filtres").click();
    const opener = page.locator("#modeles [data-template-id] button").first();
    await opener.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs(box!.x + box!.width / 2 - viewport.width / 2)).toBeLessThan(2);
    expect(Math.abs(box!.y + box!.height / 2 - viewport.height / 2)).toBeLessThan(2);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  }
});

test("l’éventail de modèles suit le filtre et conserve le catalogue complet", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  const models = page.locator("#modeles");
  const fan = models.getByRole("list", { name: "Sélection de modèles" });
  await expect(fan.locator("li")).toHaveCount(9);
  await expect(fan.locator("li").first().getByRole("img", { name: "Modèle Noir et Or" })).toHaveAttribute("src", /noir-et-or/);
  await expect(fan.locator("li").first()).toHaveCSS("transform-origin", /1900px/);
  await expect(models.getByText("1 sur 9")).toBeVisible();
  await models.getByRole("button", { name: "Modèle suivant" }).click();
  await expect(models.getByText("2 sur 9")).toBeVisible();
  await models.getByRole("button", { name: "Tickets", exact: true }).click();
  await expect(fan.locator("li")).toHaveCount(3);
  await expect(models.getByText("1 sur 3")).toBeVisible();
  await models.getByRole("button", { name: "Roues", exact: true }).click();
  await expect(fan.locator("li")).toHaveCount(6);
  await models.getByText("Voir tous les modèles et les filtres").click();
  await expect(models.getByRole("region", { name: /Galerie des modèles Okado/ }).locator("article")).toHaveCount(46);
});

test("les étapes s’empilent au défilement", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  const steps = page.locator("#fonctionnement ol > li");
  await expect(steps).toHaveCount(4);
  for (const step of await steps.all()) await expect(step).toHaveCSS("position", "sticky");
  const first = await steps.first().boundingBox();
  expect(first).not.toBeNull();
  await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), first!.y + 400);
  await expect.poll(async () => (await steps.first().boundingBox())!.y).toBeGreaterThanOrEqual(90);
  await expect.poll(async () => (await steps.first().boundingBox())!.y).toBeLessThanOrEqual(94);
});

test("l’éventail reste utilisable au clavier et sur mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const models = page.locator("#modeles");
  await models.getByRole("button", { name: "Modèle suivant" }).click();
  await expect(page.getByRole("complementary", { name: "Essayer Okado" })).toHaveCount(0);
  await expect(models.getByText("2 sur 9")).toBeVisible();
  await expect(models.locator('li[data-center="true"]')).toContainText("Road trip");
  await models.getByRole("button", { name: "Tickets", exact: true }).click();
  await expect(models.getByText("1 sur 3")).toBeVisible();
  const fan = models.getByRole("list", { name: "Sélection de modèles" });
  await fan.focus();
  await page.keyboard.press("ArrowRight");
  await expect(models.getByText("2 sur 3")).toBeVisible();
});

test("les scénarios se sélectionnent et se réinitialisent sans déplacer la page", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const scene = page.locator("#demo");
    const sectors = scene.getByRole("navigation", { name: "Activité de la démo" });
    for (const [label, variant] of [["Beauté & bien-être", "beauty"], ["Boutiques & commerces", "retail"], ["Restaurants & cafés", "restaurant"]] as const) {
      const option = sectors.getByRole("link", { name: label });
      await option.scrollIntoViewIfNeeded();
      const before = await page.evaluate(() => window.scrollY);
      await option.click();
      await expect(scene.getByTestId("demo-game")).toHaveAttribute("data-variant", variant);
      await expect(option).toHaveAttribute("aria-current", "true");
      expect(Math.abs(await page.evaluate(() => window.scrollY) - before)).toBeLessThan(3);
    }
    await scene.getByRole("button", { name: "Jouer", exact: true }).click();
    await expect(scene.getByRole("heading", { name: "Avant de jouer" })).toHaveCount(0);
    await sectors.getByRole("link", { name: "Restaurants & cafés" }).click();
    await expect(scene.getByRole("heading", { name: "Avant de jouer" })).toHaveCount(0);
    await expect(scene.getByRole("button", { name: "Jouer", exact: true })).toBeVisible();
  }
});

test("la mosaïque et la FAQ reprennent les sections de la maquette", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  const reviews = page.locator("#avis-google");
  await expect(reviews.getByRole("heading", { level: 2 })).toHaveText("Invitez chaque joueur à laisser un avis Google.");
  await expect(reviews.getByText("L’avis est facultatif. Il ne change ni le jeu, ni le cadeau.")).toBeVisible();
  const merchant = page.locator("#suivi");
  await expect(merchant.getByRole("heading", { level: 2 })).toHaveText("Toute votre opération, sous contrôle.");
  await expect(merchant.getByRole("heading", { level: 3 })).toHaveText(["Vos jeux en un regard", "Un scan, votre PIN, c’est validé", "Un lien qui dure", "Une relance avant l’expiration"]);
  await expect(merchant.getByText("Données d’exemple")).toBeVisible();
  const faq = page.locator("#faq");
  await expect(faq.locator("[data-faq-question]")).toHaveCount(16);
  await expect(faq.locator("[data-faq-question]").first()).toHaveJSProperty("open", true);
  await expect(faq.locator("[data-faq-question]").nth(7)).toBeHidden();
  await faq.getByText("Voir les 9 autres questions").click();
  await expect(faq.locator("[data-faq-question]").nth(7)).toBeVisible();
});

test("les cartes cadeaux mobiles gardent leurs textes alignés sur les images", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const card = page.locator("#cas-usage article").first();
  const image = await card.locator("picture").boundingBox();
  const copy = await card.locator("figcaption").boundingBox();
  expect(image && copy).not.toBeNull();
  expect(Math.abs(image!.x - copy!.x)).toBeLessThan(2);
  expect(Math.abs(image!.width - copy!.width)).toBeLessThan(2);
});

test("le tarif reprend les deux panneaux de la maquette et reste utilisable", async ({ page }, info) => {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1280, height: 600 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/?country=FR#tarifs");
    const section = page.locator("#tarifs");
    const offer = section.getByTestId("localized-offer");
    const calculator = section.getByRole("region", { name: "Combien de ventes pour couvrir Okado ?" });
    await expect(offer).toContainText("Les 30 premiers jours sont gratuits, sans carte bancaire.");
    await expect(offer.locator("li")).toHaveCount(5);
    await calculator.getByRole("spinbutton", { name: "Panier moyen HT (€)" }).fill("35");
    await expect(calculator.getByTestId("break-even-value")).toHaveText("2");
    const boxes = await section.evaluate(root => {
      const offer = root.querySelector('[data-testid="localized-offer"]')!.getBoundingClientRect();
      const calculator = root.querySelector('[aria-labelledby="homepage-simulator-title"]')!.getBoundingClientRect();
      return { offer: { x: offer.x, y: offer.y, width: offer.width, height: offer.height }, calculator: { x: calculator.x, y: calculator.y } };
    });
    if (viewport.width > 960) expect(boxes.offer.x + boxes.offer.width).toBeLessThanOrEqual(boxes.calculator.x);
    else expect(boxes.calculator.y).toBeGreaterThanOrEqual(boxes.offer.y + boxes.offer.height);
    await calculator.getByRole("spinbutton", { name: "Panier moyen HT (€)" }).fill("40");
    await expect(calculator.getByTestId("break-even-value")).toHaveText("1");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await section.screenshot({ path: info.outputPath(`tarif-${viewport.width}x${viewport.height}.png`), animations: "disabled" });
  }
});

test("le simulateur de la page tarifs conserve son fonctionnement", async ({ page }) => {
  await page.goto("/tarifs?country=FR#simulateur");
  const simulator = page.locator("#simulateur");
  await expect(simulator.getByTestId("break-even-value")).toHaveText("2");
  await simulator.getByRole("spinbutton", { name: "Panier moyen HT (€)" }).fill("40");
  await expect(simulator.getByTestId("break-even-value")).toHaveText("1");
});

test("les seuils responsive et l’illustration marchande suivent la maquette", async ({ page, context, baseURL }, info) => {
  test.setTimeout(120_000);
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const dashboard = page.getByTestId("homepage-dashboard-illustration");
  await expect(dashboard.locator("img")).toHaveAttribute("src", /okado-horizontal-inverse/);
  await expect(dashboard.locator("svg path").last()).toHaveAttribute("d", /M0 118C50 112/);
  await expect(dashboard.locator("li")).toHaveCount(3);
  await expect(dashboard).toContainText("Données d’exemple");
  for (const width of [320, 390, 600, 760, 761, 768, 820, 960, 961, 1120, 1121, 1280, 1440]) {
    await page.setViewportSize({ width, height: width <= 760 ? 844 : 900 });
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const header = page.locator("[data-site-header]");
    if (width <= 1120) {
      await expect(header.getByRole("button", { name: "Ouvrir le menu" })).toBeVisible();
      await expect(header.getByRole("navigation", { name: "Navigation principale" })).toBeHidden();
    } else {
      await expect(header.getByRole("navigation", { name: "Navigation principale" })).toBeVisible();
    }
    await expect(page.locator("#fonctionnement ol > li").first()).toHaveCSS("position", width <= 960 ? "relative" : "sticky");
    const layout = await page.evaluate(() => {
      const box = (selector: string) => { const r = document.querySelector(selector)!.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
      const merchant = document.querySelector("#suivi")!;
      const cards = Array.from(merchant.querySelectorAll(":scope > div > div > article")).map(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
      return {
        facts: getComputedStyle(document.querySelector('[aria-label="Repères Okado"] ul')!).gridTemplateColumns.split(" ").length,
        review: getComputedStyle(document.querySelector("#avis-google")!).gridTemplateColumns.split(" ").length,
        giftDisplay: getComputedStyle(document.querySelector("#cas-usage")!).display,
        hero: box('#demo [class*="homeExperience"]'), phone: box('#demo [data-testid="demo-phone"]'), cards,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    expect(layout.overflow, `débordement global à ${width}px`).toBe(false);
    expect(layout.facts, `repères à ${width}px`).toBe(width <= 960 ? 2 : 4);
    expect(layout.review, `avis à ${width}px`).toBe(width <= 960 ? 1 : 2);
    expect(layout.giftDisplay, `cadeaux à ${width}px`).toBe(width <= 760 ? "flex" : "grid");
    expect(layout.cards).toHaveLength(4);
    if (width > 760 && width <= 960) expect(layout.phone.x + layout.phone.width / 2).toBeGreaterThan(layout.hero.x + layout.hero.width * .6);
    if (width > 760 && width <= 1120) {
      expect(Math.abs(layout.cards[1].y - layout.cards[3].y)).toBeLessThan(2);
      expect(layout.cards[2].y).toBeGreaterThan(layout.cards[1].y);
    }
    if (width <= 760) expect(layout.cards[3].y).toBeLessThan(layout.cards[2].y);
    if ([320, 390, 760, 761, 820, 960, 1120, 1121, 1280].includes(width)) {
      await dashboard.scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath(`tableau-responsive-${width}.png`), animations: "disabled" });
    }
  }
});
