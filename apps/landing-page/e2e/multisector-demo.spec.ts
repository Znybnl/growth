import { expect, test } from "@playwright/test";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";
import { beautyDemoRewards } from "../src/lib/demo-examples";
import catalog from "../src/lib/homepage-template-catalog.json";

test.beforeEach(async ({ context, baseURL, page }) => {
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  await context.route("**/_vercel/insights/**", route => route.abort());
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("les trois parcours d’accueil gardent gain, aperçu, inscription et redémarrage cohérents", async ({ page }, testInfo) => {
  test.setTimeout(90000);
  const outgoing: string[] = [];
  const errors: string[] = [];
  page.on("request", request => { if (request.method() !== "GET") outgoing.push(request.url()); });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/?utm_source=da06_e2e&utm_campaign=three_scenarios");
  await page.evaluate(() => document.addEventListener("click", event => {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("#demo a") : null;
    if (link && new URL(link.href).origin === "https://app.okado.app") event.preventDefault();
  }, true));
  const demo = page.locator("#demo");
  const sectors = demo.getByRole("navigation", { name: "Activité de la démo" });
  for (const [sector, business, reward, scratch] of [
    ["Restaurants & cafés", "Au Café", "Un cookie offert", false],
    ["Beauté & bien-être", "L’Institut", "Un soin visage offert", false],
    ["Boutiques & commerces", "La petite boutique", "Un produit découverte offert", true],
  ] as const) {
    await sectors.getByRole("link", { name: sector, exact: true }).click();
    await expect(sectors.getByRole("link", { name: sector, exact: true })).toHaveAttribute("aria-current", "true");
    await expect(demo.getByTestId("demo-phone")).toContainText(business);
    await demo.getByRole("button", { name: "Jouer", exact: true }).click();
    if (scratch) await demo.getByRole("button", { name: "Révéler le ticket", exact: true }).click();
    await expect(demo.getByRole("heading", { name: `Bravo ! ${reward}` })).toBeFocused();
    await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
    await expect(demo.getByRole("heading", { name: reward, exact: true })).toBeFocused();
    await expect(demo.getByText("L’e-mail que reçoit votre client")).toBeVisible();
    const signup = demo.getByRole("link", { name: "Créer mon jeu", exact: true });
    await expect(signup).toHaveAttribute("href", "https://app.okado.app/inscription");
    await signup.click();
    await expect(signup).toHaveAttribute("href", /app\.okado\.app\/inscription\?utm_source=da06_e2e&utm_campaign=three_scenarios/);
    if (scratch) await demo.getByTestId("demo-phone").screenshot({ path: testInfo.outputPath("retail-scratch-email.png") });
    await demo.getByRole("button", { name: "Redémarrer la démo" }).click();
    await expect(demo.getByRole("button", { name: "Jouer", exact: true })).toBeFocused();
  }
  expect(catalog.filter(entry => !("kind" in entry) || entry.kind !== "marketing")).toHaveLength(40);
  expect(catalog.filter(entry => "kind" in entry && entry.kind === "marketing")).toHaveLength(6);
  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
});

test("le téléphone de la démo garde des proportions smartphone et l’étape 4 reste sans mockup de téléphone", async ({ page }) => {
  await page.goto("/");
  const phone = page.locator("#demo").getByTestId("demo-phone");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const box = await phone.boundingBox();
    expect(box, `mockup visible à ${width}px`).not.toBeNull();
    expect(box!.width / box!.height, `proportions smartphone à ${width}px`).toBeGreaterThanOrEqual(0.43);
    expect(box!.width / box!.height, `proportions smartphone à ${width}px`).toBeLessThanOrEqual(0.49);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }

  const stepFour = page.locator("#fonctionnement li").nth(3);
  await expect(stepFour.locator('[data-how-it-works-illustration="prize-email"]')).toHaveCount(1);
  await expect(stepFour.locator("img")).toHaveCount(1);
});

test("l’espace marchand ne chevauche pas les fonctionnalités aux largeurs responsive", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 390, 412, 600, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const bounds = await page.evaluate(() => {
      const tracking = document.querySelector("#suivi");
      const features = document.querySelector("#fonctionnalites");
      if (!tracking || !features) return null;
      const trackingRect = tracking.getBoundingClientRect();
      const featuresRect = features.getBoundingClientRect();
      return {
        trackingTop: trackingRect.top + window.scrollY,
        featuresBottom: featuresRect.bottom + window.scrollY,
      };
    });
    expect(bounds, `sections présentes à ${width}px`).not.toBeNull();
    expect(bounds!.trackingTop, `pas de chevauchement à ${width}px`).toBeGreaterThanOrEqual(bounds!.featuresBottom);
  }
});

test("les trois secteurs, lots et destinations restent cohérents sans collecte", async ({ page }, info) => {
  const outgoing: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (request.method() !== "GET" || /posthog\.com/.test(request.url())) outgoing.push(request.url()); });
  await page.goto("/?utm_source=fixture&utm_campaign=multisector_607");
  await page.getByText("Voir tous les modèles et les filtres").click();
  const homepageGallery = page.locator("#modeles").getByRole("region", { name: /Galerie des modèles Okado/ });
  await expect(homepageGallery.locator("article")).toHaveCount(catalog.length);
  await expect(homepageGallery.locator("article").nth(0)).toContainText("Beauty Pop");
  await expect(homepageGallery.locator("article").nth(1)).toContainText("Road trip");
  await expect(homepageGallery.locator("article").nth(2)).toContainText("Signature");
  await expect(homepageGallery.locator("article").nth(3)).toContainText("Vert bouteille & rubans");
  await expect(homepageGallery).not.toContainText(/Confetti|Exemple fictif|données de démonstration/i);
  const beautySelect = page.locator("#modeles").getByLabel("Votre activité");
  await beautySelect.selectOption("beauty");
  const beautyModels = catalog.filter((model) => model.sectors.includes("beauty"));
  await expect(homepageGallery.locator("article")).toHaveCount(beautyModels.length);
  expect(await homepageGallery.locator("article strong").allTextContents()).toEqual(beautyModels.map((model) => model.name));
  await beautySelect.selectOption("all");
  await expect(homepageGallery.locator("article")).toHaveCount(catalog.length);
  const storage = await page.evaluate(() => [Object.entries(localStorage), Object.entries(sessionStorage)]);
  const demo = page.locator("#demo");
  const choices = demo.getByRole("navigation", { name: "Activité de la démo" });
  const gifts = page.locator("#fonctionnalites");
  await gifts.getByText("Voir plus d’idées de lots").click();
  for (const [label, business] of [["Beauté & bien-être", "L’Institut"], ["Restaurants & cafés", "Au Café"], ["Boutiques & commerces", "La petite boutique"]]) {
    await choices.getByRole("link", { name: label }).click();
    await expect(choices.getByRole("link", { name: label })).toHaveAttribute("aria-current", "true");
    await expect(demo.getByTestId("demo-phone")).toContainText(business);
  }
  for (const [label, reward, hash] of [["Beauté", "French offerte", "beauty"], ["Restaurant", "Dessert offert", "restaurant"], ["Commerce", "Produit découverte", "retail"]]) {
    await gifts.getByRole("button", { name: label, exact: true }).click();
    await expect(gifts).toContainText(reward);
    await expect(gifts.getByRole("link", { name: "Essayer cet univers" })).toHaveAttribute("href", `#demo-${hash}`);
    if (hash !== "beauty") await expect(gifts.getByTestId("gift-suggestions-panel")).not.toContainText("15 %");
  }
  await gifts.screenshot({ path: info.outputPath("retail-gifts.png") });
  await page.locator("#cas-usage article").nth(2).getByRole("link", { name: "Idées pour les boutiques" }).click();
  await expect(page).toHaveURL(/\/boutiques-commerces(?:\?.*)?$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Faites jouer vos clients");
  await page.goto("/?utm_source=fixture#demo-retail");
  await expect(page).toHaveURL(/utm_source=fixture.*#demo-retail$/);
  await expect(demo.getByTestId("demo-phone")).toContainText("La petite boutique");
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(demo.getByRole("button", { name: "Révéler le ticket" })).toBeFocused();
  await demo.getByTestId("demo-phone").screenshot({ path: info.outputPath("retail-ticket.png") });
  await page.keyboard.press("Enter");
  await expect(demo.getByRole("heading", { name: /Bravo ! Un produit découverte offert/ })).toBeFocused();
  await expect(demo.getByLabel("E-mail de démonstration")).toHaveCount(0);
  await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
  await expect(demo.getByTestId("demo-phone")).toContainText("Un produit découverte offert");
  await expect(demo.getByTestId("demo-phone")).toContainText("QR code au comptoir");
  await demo.getByTestId("demo-phone").screenshot({ path: info.outputPath("retail-mail.png") });
  await choices.getByRole("link", { name: "Beauté & bien-être" }).click();
  await choices.getByRole("link", { name: "Boutiques & commerces" }).click();
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await demo.getByRole("button", { name: "Révéler le ticket" }).click();
  await expect(demo.getByLabel("E-mail de démonstration")).toHaveCount(0);
  expect(await page.evaluate(() => [Object.entries(localStorage), Object.entries(sessionStorage)])).toEqual(storage);
  expect(outgoing).toEqual([]);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("le ticket se gratte au pointeur et les liens directs survivent au rechargement", async ({ page }) => {
  await page.goto("/#demo-retail");
  await page.reload();
  const demo = page.locator("#demo");
  await expect(demo.getByTestId("demo-phone")).toContainText("La petite boutique");
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  const canvas = demo.getByTestId("demo-scratch");
  // Wait for the layout to settle after closing the action panel before
  // calculating the coordinates of the real pointer gesture.
  await canvas.hover();
  const bounds = (await canvas.boundingBox())!;
  await page.mouse.move(bounds.x + 15, bounds.y + 20);
  await page.mouse.down();
  for (let y = 20; y < bounds.height - 10; y += 18) {
    await page.mouse.move(bounds.x + bounds.width - 15, bounds.y + y, { steps: 12 });
    await page.mouse.move(bounds.x + 15, bounds.y + y + 9, { steps: 12 });
    if (await demo.getByRole("heading", { name: /Bravo/ }).count()) break;
  }
  await page.mouse.up();
  await expect(demo.getByRole("heading", { name: /Bravo ! Un produit découverte offert/ })).toBeVisible();
});

test("les six spécialités adaptent le lot jusqu’à l’e-mail dans la démo commune", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/instituts-beaute");
  const demo = page.locator("#demo");
  for (const [id, item] of Object.entries(beautyDemoRewards)) {
    await page.locator("#exemples-metiers").getByRole("tab", { name: item.label, exact: true }).click();
    await page.getByRole("tabpanel").getByRole("link", { name: "Essayer cet exemple" }).click();
    await expect(page).toHaveURL(new RegExp(`#demo-${id}$`));
    await expect(demo.getByTestId("demo-wheel")).toContainText(item.wheelLabel);
    for (const label of item.otherLabels) await expect(demo.getByTestId("demo-wheel")).toContainText(label);
    await demo.getByRole("button", { name: "Jouer", exact: true }).click();
    await demo.getByRole("button", { name: "JOUER" }).click();
    await expect(demo.getByRole("heading", { name: `Félicitations ! Vous avez remporté « ${item.reward} »` })).toBeFocused();
    await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
    await demo.getByRole("button", { name: "Voir l’e-mail" }).click();
    await expect(demo.getByTestId("demo-phone")).toContainText(item.reward);
  }
});

test("le ticket accepte aussi les gestes tactiles natifs", async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, "Contrôle du toucher sur les projets mobiles.");
  await page.goto("/#demo-retail");
  const demo = page.locator("#demo");
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  const canvas = demo.getByTestId("demo-scratch");
  await canvas.scrollIntoViewIfNeeded();
  const bounds = (await canvas.boundingBox())!;
  outer: for (let y = .15; y < .9; y += .2) {
    for (let x = .15; x < .9; x += .2) {
      await page.touchscreen.tap(bounds.x + bounds.width * x, bounds.y + bounds.height * y);
      if (await demo.getByRole("heading", { name: /Bravo/ }).count()) break outer;
    }
  }
  await expect(demo.getByRole("heading", { name: /Bravo ! Un produit découverte offert/ })).toBeVisible();
});

test("changer d’activité annule la rotation et respecte l’historique", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/#demo-restaurant");
  const demo = page.locator("#demo");
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await demo.getByRole("navigation", { name: "Activité de la démo" }).getByRole("link", { name: "Boutiques & commerces" }).click();
  await page.waitForTimeout(2300);
  await expect(demo.getByRole("heading", { name: /Bravo/ })).toHaveCount(0);
  await expect(demo.getByRole("button", { name: "Jouer", exact: true })).toBeVisible();
  await page.goBack();
  await expect(demo.getByTestId("demo-phone")).toContainText("Au Café");
});

test("@visual-1280 hero produit et sélecteur accessible", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Une seule matrice visuelle.");
  for (const width of [320, 390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const hero = page.getByRole("region", { name: /Faites jouer vos clients/ });
    await expect(hero.locator("[class*=homeExperience]")).toHaveCSS("background-image", /scene-cafe/);
    await expect(hero.locator("[class*=heroRefonteActions]").getByRole("link")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath(`home-${width}.png`) });
    await page.goto("/#demo-retail");
    const choices = page.getByRole("navigation", { name: "Activité de la démo" });
    await expect(choices.getByRole("link", { name: "Boutiques & commerces" })).toHaveAttribute("aria-current", "true");
    expect((await choices.boundingBox())!.y).toBeGreaterThan(140);
    await page.screenshot({ path: info.outputPath(`demo-${width}.png`) });
  }
});
