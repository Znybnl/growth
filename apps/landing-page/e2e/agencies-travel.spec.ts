import { expect, test } from "@playwright/test";

const widths = [320, 390, 768, 1280];

test("agences voyage : modèles, formats, démo isolée et SEO", async ({ page, request }) => {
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

  for (const [name, id, scratchId] of [["Voyage élégant", "travel-elegant", "travel-scratch-elegant"], ["Vacances tropicales", "travel-tropical", "travel-scratch-tropical"], ["Road trip", "travel-roadtrip", "travel-scratch-roadtrip"]]) {
    const card = page.locator(`article[data-template-id="${id}"]`);
    await expect(card).toHaveAttribute("data-scratch-template-id", scratchId);
    await expect(card.getByRole("heading", { name, exact: true })).toBeVisible();
    await expect(card).toContainText("Disponible en roue et en ticket à gratter");
    await expect(card.locator("img")).toHaveJSProperty("complete", true);
    expect(await card.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  }

  const demo = page.locator("#demo");
  await expect(demo.getByTestId("demo-wheel")).toBeVisible();
  await expect(demo.getByRole("button", { name: "Écrire un avis" })).toHaveCount(0);
  await expect(demo.getByTestId("demo-disclaimer")).toContainText("rien n’est transmis ni enregistré");
  await demo.getByRole("button", { name: "Vacances tropicales" }).click();
  await expect(demo.locator("[data-travel-theme='tropical']")).toBeVisible();
  await demo.getByRole("button", { name: "Ticket à gratter" }).click();
  await expect(demo.locator("[data-travel-format='scratch']")).toBeVisible();
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await demo.getByRole("button", { name: "Jouer maintenant" }).click();
  await expect(demo.getByTestId("demo-scratch")).toBeVisible();
  await demo.getByRole("button", { name: "Révéler le ticket" }).click();
  await expect(demo.getByRole("heading", { name: /un carnet de voyage/ })).toBeVisible();
  await expect(demo.getByText(/ces champs restent dans cette page et ne sont ni enregistrés ni envoyés/)).toBeVisible();
  await page.getByLabel("Prénom de démonstration").fill("Camille");
  await page.getByLabel("E-mail de démonstration").fill("camille@example.test");
  await demo.getByRole("button", { name: "Afficher mon gain fictif" }).click();
  await expect(demo.getByText(/aucun lot n’est attribué et aucun e-mail n’est envoyé/)).toBeVisible();
  await expect(demo.getByTestId("demo-redemption-qr")).toContainText("non utilisable");
  expect(mutations).toEqual([]);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("https://www.okado.app/agences-voyages</loc>");

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `viewport ${width}`).toBeLessThanOrEqual(width);
  }
});
