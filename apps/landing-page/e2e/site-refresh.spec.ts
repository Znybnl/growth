import { expect, test } from "@playwright/test";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";
import catalog from "../src/lib/homepage-template-catalog.json";

test.beforeEach(async ({ context, baseURL, page }) => {
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  await context.route("**/_vercel/insights/**", route => route.abort());
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("galerie exhaustive et aperçu accessible sans appel métier @visual-1280", async ({ page }, info) => {
  if (info.project.name === "desktop") await page.setViewportSize({ width: 1280, height: 720 });
  const mutations: string[] = [];
  const analytics: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (request.method() !== "GET") mutations.push(request.url()); });
  await page.route(/https:\/\/[^/]*posthog\.com\//, route => { analytics.push(route.request().url()); return route.abort(); });
  for (const path of ["/", "/ticket-a-gratter"]) {
    await page.goto(path);
    const gallery = page.locator("#modeles");
    const width = page.viewportSize()!.width;
    if (path === "/") {
      const rail = gallery.getByRole("region", { name: /Galerie des modèles Okado/ });
      await expect(rail.locator("article")).toHaveCount(catalog.length);
      await expect(gallery.getByRole("button", { name: /Modèles (suivants|précédents)/ })).toHaveCount(2);
      expect(await rail.evaluate(el => el.scrollWidth)).toBeGreaterThan(await rail.evaluate(el => el.clientWidth));
      for (const [name, type] of [["Beauty Pop", "Roue de la fortune"], ["Signature", "Roue de la fortune"], ["Road trip", "Ticket à gratter"]]) {
        const opener = gallery.getByRole("button", { name: `Voir le modèle ${name} — ${type}`, exact: true });
        await opener.click();
        const dialog = page.getByRole("dialog", { name, exact: true });
        await expect(dialog).toBeVisible();
        await expect(dialog).not.toContainText(/Exemple fictif|données de démonstration/i);
        await expect(dialog.getByRole("link", { name: "Créer mon jeu" })).toBeVisible();
        await expect.poll(() => dialog.locator("img").evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
        const close = dialog.getByRole("button", { name: "Fermer l’aperçu du modèle" });
        await expect(close).toBeFocused();
        await page.keyboard.press("Tab");
        expect(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement?.closest("dialog")))).toBe(true);
        await page.keyboard.press("Shift+Tab");
        await expect(close).toBeFocused();
        if (width >= 1200) await page.screenshot({ path: info.outputPath(`${name.toLowerCase().replaceAll(" ", "-")}-dialog.png`) });
        await page.keyboard.press("Escape");
        await expect(dialog).not.toBeVisible();
        await expect(opener).toBeFocused();
      }
      await rail.focus();
      const scrollStart = await rail.evaluate(el => el.scrollLeft);
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => rail.evaluate(el => el.scrollLeft)).toBeGreaterThan(scrollStart);
      await page.screenshot({ path: info.outputPath("models-viewport.png") });
      await gallery.screenshot({ path: info.outputPath("models.png"), style: "header.sticky { visibility: hidden !important; }" });
    } else {
      const grid = gallery.getByRole("region", { name: "Galerie des modèles de jeux" });
      const models = gallery.getByRole("button", { name: /^Voir le modèle / });
      await expect(models).toHaveCount(6);
      await expect(gallery.getByRole("button", { name: /Modèles (suivants|précédents)/ })).toHaveCount(0);
      await expect(grid).toHaveCSS("display", "grid");
      expect(await grid.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(await grid.evaluate(el => el.clientWidth));
      const bounds = (await grid.boundingBox())!;
      const cards = await grid.locator("article").all();
      for (const card of cards) {
        await expect(card).toBeVisible();
        const box = (await card.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(bounds.x - 1);
        expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
      }
      const first = (await cards[0].boundingBox())!;
      const columns = width < 768 ? 2 : width >= 1200 ? 6 : 3;
      expect((await cards[columns - 1].boundingBox())!.y).toBe(first.y);
      if (columns < cards.length) expect((await cards[columns].boundingBox())!.y).toBeGreaterThan(first.y + first.height);
      for (const [name, type] of [["Nude Élégance", "Ticket à gratter"], ["Beauty Pop", "Roue de la fortune"]]) {
        const opener = gallery.getByRole("button", { name: `Voir le modèle ${name} — ${type}`, exact: true });
      await opener.click();
      const dialog = page.getByRole("dialog", { name, exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText("Exemple fictif");
      await expect.poll(() => dialog.locator("img").evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
      const close = dialog.getByRole("button", { name: "Fermer l’aperçu du modèle" });
      await expect(close).toBeFocused();
      await page.keyboard.press("Tab");
      // Native dialogs may allow a stop in browser chrome. The page behind the
      // modal must stay inert; do not require the browser's own UI to be trapped.
      expect(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement?.closest("dialog")))).toBe(true);
      await page.keyboard.press("Shift+Tab");
      await expect(close).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(opener).toBeFocused();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    }
  }
  expect(mutations).toEqual([]);
  expect(analytics).toEqual([]);
  expect(errors).toEqual([]);
});

test("galerie : accès aux aperçus des roues à 1280 × 600 @visual-1280", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Contrôle de hauteur sur ordinateur");
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/#modeles");
  const gallery = page.locator("#modeles");
  for (const name of ["Signature", "Beauty Pop"]) {
    const opener = gallery.getByRole("button", { name: `Voir le modèle ${name} — Roue de la fortune`, exact: true });
    await opener.click();
    const dialog = page.getByRole("dialog", { name, exact: true });
    const close = dialog.getByRole("button", { name: "Fermer l’aperçu du modèle" });
    await expect(close).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`models-600-${name}.png`) });
    await close.click();
    await expect(opener).toBeFocused();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
});

test("l’accueil expose son parcours, les secteurs et un tableau de suivi explicite", async ({ page }, info) => {
  await page.goto("/");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
  const hero = page.getByRole("region", { name: /Faites jouer vos clients/ });
  await expect(hero.getByRole("link", { name: "Créer mon premier jeu", exact: true })).toHaveAttribute("href", "https://app.okado.app/inscription");
  await expect(hero.getByRole("link", { name: "Voir comment ça marche", exact: true })).toHaveAttribute("href", "#fonctionnement");
  await expect(hero.getByRole("link")).toHaveCount(2);
  await expect(hero.getByRole("img")).toHaveCount(1);
  await expect(hero.getByRole("img", { name: /Commerçante souriante/ })).toBeVisible();
  await expect(hero.getByRole("heading", { level: 1 })).toHaveAccessibleName("Faites jouer vos clients. Donnez-leur envie de revenir.");
  await expect(hero).toContainText("Vos clients jouent grâce à un simple QR code, sans application.");
  await expect(hero.locator("ul[aria-label='Conditions de l’essai Okado'] > li")).toHaveText(["30 jours gratuits", "Sans carte bancaire", "Sans engagement"]);
  await expect(hero).not.toContainText(/Voir la démo|Jeux interactifs|Jeux personnalisables|Lots maîtrisés|Retraits suivis/);
  await expect(page.locator("#benefices")).toBeVisible();
  await expect(page.locator("#fonctionnement")).toBeVisible();
  await expect(page.locator("#demo").getByRole("heading", { level: 2 })).toHaveText("À vous de jouer !");
  await expect(page.locator("#demo").getByTestId("demo-phone")).toHaveCount(1);
  const sectors = page.locator("#cas-usage");
  for (const [label, href] of [["Explorer la beauté", "/instituts-beaute"], ["Explorer la restauration", "/restaurants"], ["Essayer le ticket boutique", "#demo-retail"]]) {
    await expect(sectors.getByRole("link", { name: label })).toHaveAttribute("href", href);
  }
  await expect(page.locator("#suivi dt")).toHaveText(["Probabilité", "Stock", "Coût estimé"]);
  await expect(page.locator("#suivi")).toContainText("Il ne prouve pas, à lui seul, une vente supplémentaire");
  await expect(page.locator("#suivi").getByTestId("merchant-digest-example")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("home-hero.png") });
  await page.locator("#fonctionnalites").screenshot({ path: info.outputPath("gift-suggestions.png"), style: "header.sticky { visibility: hidden !important; }" });
});

test("hero Creative Editorial : texte, CTA et visuels sans débordement @visual-1280", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "La matrice complète est exécutée une seule fois.");
  test.setTimeout(90_000);
  const measurements: object[] = [];
  for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 720], [1280, 600], [1024, 900], [768, 1024], [390, 844], [320, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBeLessThanOrEqual(width);
    const hero = page.getByRole("region", { name: /Faites jouer vos clients/ });
    const title = (await hero.getByRole("heading", { level: 1 }).boundingBox())!;
    const stage = (await hero.locator("figure").boundingBox())!;
    const primary = (await hero.getByRole("link", { name: "Créer mon premier jeu" }).boundingBox())!;
    const secondary = (await hero.getByRole("link", { name: "Voir comment ça marche" }).boundingBox())!;
    if (width >= 1200) expect(stage.x).toBeGreaterThan(title.x + title.width);
    else expect(stage.y).toBeGreaterThan(secondary.y + secondary.height);
    expect(primary.y).toBeGreaterThan(title.y + title.height);
    await expect(hero.getByRole("img")).toHaveCount(1);
    await expect.poll(() => hero.getByRole("img").evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    measurements.push({ width, height, title, stage });
    await page.screenshot({ path: info.outputPath(`hero-${width}x${height}.png`) });
  }
  await info.attach("hero-layout", { body: JSON.stringify(measurements, null, 2), contentType: "application/json" });
});
