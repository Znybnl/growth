import { expect, test } from "@playwright/test";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

const widths = [320, 390, 768, 1280];

test("agences voyage : modèles, formats, démo isolée et SEO", async ({ page, request, context, baseURL }, testInfo) => {
  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })),
    url: baseURL!,
  }]);
  const mutations: string[] = [];
  page.on("request", (requestEvent) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(requestEvent.method())) mutations.push(requestEvent.url());
  });

  const response = await page.goto("/agences-voyages");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Un jeu-concours à l’image de votre agence de voyages");
  await expect(page).toHaveTitle("Jeu concours agence de voyages : roue et ticket QR code | Okado");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", "Créez un jeu-concours aux couleurs de votre agence de voyages : roue, ticket à gratter, QR code, goodies et suivi des participations. Essai gratuit 30 jours.");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://www.okado.app/agences-voyages");
  await expect(page.getByRole("link", { name: "Créer mon jeu gratuitement" }).first()).toHaveAttribute("href", /^https:\/\/app\.okado\.app\/inscription$/);
  await expect(page.locator("main#contenu")).toHaveCount(1);
  await expect(page.locator("main > section").nth(1)).toHaveAttribute("id", "demo");
  const heroGame = page.locator('[data-testid="travel-hero"] figure img');
  await expect(heroGame).toHaveAttribute("src", /elegant-wheel\.webp/);
  await expect(heroGame).toHaveAttribute("alt", /Aperçu complet du jeu .* roue de cadeaux, bouton Jouer et règlement/);
  await expect.poll(() => heroGame.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  if (["desktop", "mobile"].includes(testInfo.project.name))
    await page.getByTestId("travel-hero").screenshot({ path: testInfo.outputPath(`travel-hero-complete-game-${testInfo.project.name}.png`) });

  const sectionCount = await page.locator("main > section").count();
  const pricingIndex = await page.locator('[data-testid="travel-pricing"]').evaluate((section) =>
    Array.from(section.parentElement!.children).filter((child) => child.tagName === "SECTION").indexOf(section),
  );
  const faqIndex = await page.locator("#faq").evaluate((faq) => {
    const section = faq.closest("section")!;
    return Array.from(section.parentElement!.children).filter((child) => child.tagName === "SECTION").indexOf(section);
  });
  expect(pricingIndex).toBeGreaterThan(faqIndex);
  expect(pricingIndex).toBe(sectionCount - 2);

  for (const title of ["Distribuer vos goodies en agence", "Animer vos portes ouvertes", "Mettre une destination à l’honneur", "Rencontrer les voyageurs sur un salon", "Relayer une opération sur vos réseaux"])
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  const pilotContact = page.getByRole("link", { name: "Étudier un pilote avec Okado" });
  await expect(pilotContact).toHaveAttribute("href", /^mailto:contact@okado\.app\?subject=/);
  await pilotContact.focus();
  await expect(pilotContact).toBeFocused();
  await expect(pilotContact).toHaveCSS("outline-style", "solid");

  const schemaGraph = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
    scripts.flatMap((script) => JSON.parse(script.textContent ?? "{}")["@graph"] ?? []),
  ) as Array<Record<string, unknown>>;
  expect(schemaGraph.find((item) => item["@type"] === "WebPage")).toMatchObject({
    url: "https://www.okado.app/agences-voyages",
    name: "Okado pour les agences de voyage",
  });
  const faqSchema = schemaGraph.find((item) => item["@type"] === "FAQPage");
  expect(faqSchema?.mainEntity).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: "Les contacts collectés ont-ils accepté de recevoir du marketing ?" }),
    expect.objectContaining({ name: "La participation peut-elle dépendre d’un avis Google ?" }),
  ]));

  for (const [name, id, scratchId] of [["Voyage élégant", "travel-elegant", "travel-scratch-elegant"], ["Vacances tropicales", "travel-tropical", "travel-scratch-tropical"], ["Road trip", "travel-roadtrip", "travel-scratch-roadtrip"]]) {
    const card = page.locator(`article[data-template-id="${id}"]`);
    await expect(card).toHaveAttribute("data-scratch-template-id", scratchId);
    await expect(card.getByRole("heading", { name, exact: true })).toBeVisible();
    await expect(card).toContainText("Disponible en roue et en ticket à gratter");
    await expect(card).toHaveAttribute("data-preview-format", "wheel");
    await expect(card.locator("img")).toHaveJSProperty("complete", true);
    expect(await card.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(card.locator("img")).toHaveAttribute("alt", `Aperçu du modèle ${name} en format roue`);
    if (name === "Voyage élégant" && testInfo.project.name === "desktop")
      await card.getByTestId("travel-model-artwork").screenshot({ path: testInfo.outputPath("travel-template-wheel-card.png") });
  }

  const galleryFormats = page.getByRole("group", { name: "Voir les modèles en" });
  await galleryFormats.getByRole("button", { name: "Ticket à gratter" }).click();
  for (const [id, name] of [["travel-elegant", "Voyage élégant"], ["travel-tropical", "Vacances tropicales"], ["travel-roadtrip", "Road trip"]]) {
    const card = page.locator(`article[data-template-id="${id}"]`);
    await expect(card).toHaveAttribute("data-preview-format", "scratch");
    await expect(card.locator("img")).toHaveAttribute("alt", `Aperçu du modèle ${name} en format ticket à gratter`);
    await expect.poll(() => card.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  }
  await galleryFormats.getByRole("button", { name: "Roue" }).click();

  const demo = page.locator("#demo");
  await expect(demo.getByTestId("demo-wheel")).toBeVisible();
  await expect(demo.getByRole("group", { name: "Format du jeu" })).toBeVisible();
  await expect(demo.getByRole("group", { name: "Modèle de voyage" })).toBeVisible();
  await expect(demo.getByRole("button", { name: "Roue", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(demo.getByRole("button", { name: "Écrire un avis" })).toHaveCount(0);
  await expect(demo.getByTestId("demo-disclaimer")).toContainText("rien n’est transmis ni enregistré");
  if (testInfo.project.name === "desktop" || testInfo.project.name === "mobile")
    await demo.getByTestId("demo-travel-preview").screenshot({ path: testInfo.outputPath(`travel-demo-wheel-${testInfo.project.name}.png`) });
  await demo.getByTestId("demo-travel-play").click();
  await expect(demo.getByRole("heading", { name: "Avant de jouer" })).toBeFocused();
  await demo.getByRole("button", { name: "Jouer maintenant" }).click();
  await expect(demo.getByTestId("demo-wheel-rotor")).toHaveAttribute("style", /rotate\(1710deg\)/);
  await expect(demo.getByRole("heading", { name: /Félicitations ! Vous avez remporté/ })).toBeVisible();
  await expect(demo.getByText(/ces champs restent dans cette page et ne sont ni enregistrés ni envoyés/)).toBeVisible();
  if (testInfo.project.name === "desktop")
    await demo.getByTestId("demo-phone").screenshot({ path: testInfo.outputPath("travel-demo-wheel-result.png") });
  await demo.getByRole("button", { name: "Vacances tropicales" }).click();
  await expect(demo.locator("[data-travel-theme='tropical']")).toBeVisible();
  await demo.getByRole("button", { name: "Ticket à gratter" }).click();
  await expect(demo.locator("[data-travel-format='scratch']")).toBeVisible();
  await demo.getByTestId("demo-travel-play").click();
  await demo.getByRole("button", { name: "Jouer maintenant" }).click();
  await expect(demo.getByTestId("demo-scratch")).toBeVisible();
  await expect(demo.getByTestId("demo-scratch")).toHaveAttribute("width", "330");
  await expect(demo.getByTestId("demo-scratch")).toHaveAttribute("height", "212");
  if (testInfo.project.name === "desktop" || testInfo.project.name === "mobile")
    await demo.getByTestId("demo-travel-preview").screenshot({ path: testInfo.outputPath(`travel-demo-scratch-${testInfo.project.name}.png`) });
  const scratchCard = demo.getByTestId("demo-scratch");
  const scratchBounds = await scratchCard.boundingBox();
  expect(scratchBounds).not.toBeNull();
  const scratchY = scratchBounds!.y + scratchBounds!.height * 0.5;
  await page.mouse.move(scratchBounds!.x + 4, scratchY);
  await page.mouse.down();
  await page.mouse.move(scratchBounds!.x + scratchBounds!.width - 4, scratchY, { steps: 24 });
  await page.mouse.up();
  await expect(demo.getByRole("heading", { name: /un tote bag/ })).toBeVisible();
  await expect(demo.getByText(/ces champs restent dans cette page et ne sont ni enregistrés ni envoyés/)).toBeVisible();
  const resultPanel = demo.locator('[data-step="form"]');
  await expect(resultPanel).toHaveCSS("background-color", "rgb(255, 255, 255)");
  const resultPanelBounds = await resultPanel.boundingBox();
  expect(resultPanelBounds).not.toBeNull();
  const resultPanelIsInFront = await page.evaluate(({ x, y }) =>
    Boolean(document.elementFromPoint(x, y)?.closest('[data-step="form"]')),
  { x: resultPanelBounds!.x + resultPanelBounds!.width / 2, y: resultPanelBounds!.y + resultPanelBounds!.height / 2 });
  expect(resultPanelIsInFront).toBe(true);
  if (testInfo.project.name === "desktop")
    await demo.getByTestId("demo-phone").screenshot({ path: testInfo.outputPath("travel-demo-scratch-result.png") });
  await demo.getByRole("button", { name: "Redémarrer la démo" }).click();
  await demo.getByTestId("demo-travel-play").focus();
  await page.keyboard.press("Enter");
  await demo.getByRole("button", { name: "Jouer maintenant" }).focus();
  await page.keyboard.press("Enter");
  await demo.getByRole("button", { name: "Révéler le ticket" }).focus();
  await page.keyboard.press("Enter");
  await expect(demo.getByRole("heading", { name: /un tote bag/ })).toBeVisible();
  await page.getByLabel("Prénom de démonstration").fill("Camille");
  await page.getByLabel("E-mail de démonstration").fill("camille@example.test");
  await demo.getByRole("button", { name: "Afficher mon gain fictif" }).click();
  await expect(demo.getByText(/aucun lot n’est attribué et aucun e-mail n’est envoyé/)).toBeVisible();
  await expect(demo.getByTestId("demo-redemption-qr")).toContainText("non utilisable");
  expect(mutations).toEqual([]);

  const consentFaq = page.locator("#faq details").filter({ hasText: "Les contacts collectés ont-ils accepté de recevoir du marketing ?" });
  await consentFaq.locator("summary").click();
  await expect(consentFaq.locator("p")).toContainText("distincts");
  const reviewFaq = page.locator("#faq details").filter({ hasText: "La participation peut-elle dépendre d’un avis Google ?" });
  await reviewFaq.locator("summary").click();
  await expect(reviewFaq.locator("p")).toContainText("ne dépendent jamais du dépôt d’un avis");
  await expect(page.locator("#travel-metrics dt")).toHaveText(["Scans", "Participations", "Contacts", "Gains", "Retraits"]);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("https://www.okado.app/agences-voyages</loc>");

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `viewport ${width}`).toBeLessThanOrEqual(width);
  }
});
