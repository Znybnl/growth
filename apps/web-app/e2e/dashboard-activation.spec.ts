import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

const proofUrl = (scenario: string) => `/dev/dashboard-activation-proof?scenario=${scenario}`;
const recentCampaigns = (page: import("@playwright/test").Page) =>
  page.getByRole("region", { name: "Vos derniers jeux" });
const openScenario = async (page: import("@playwright/test").Page, scenario: string) => {
  await page.goto(proofUrl(scenario));
  await page.locator("main").evaluate((main) => main.scrollTo(0, 0));
};

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  await page.route("**/api/**", (route) => {
    if (new URL(route.request().url()).pathname.endsWith("/qr")) {
      return route.fulfill({ status: 200, contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20" fill="white"/><path d="M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2z"/></svg>' });
    }
    return route.fulfill({ json: { items: [], emailCount: 0 } });
  });
});

test("états fiables du dashboard, parcours d’action et accessibilité responsive", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openScenario(page, "no-games");
  const guidance = page.getByTestId("dashboard-guidance");
  await expect(guidance.getByRole("heading", { name: "Créez votre premier jeu" })).toBeVisible();
  const createFirstGame = guidance.getByRole("link", { name: "Créer mon premier jeu" });
  await expect(createFirstGame).toHaveAttribute("href", "/campaigns/new/guided");
  await expect(page.getByTestId("activity-plot")).toContainText("Aucune activité enregistrée");
  await expect(page.getByTestId("activity-plot").getByRole("img")).toHaveCount(0);

  await openScenario(page, "published-empty");
  const diffusion = page.getByTestId("dashboard-guidance");
  await expect(diffusion.getByRole("heading", { name: "Votre jeu est prêt !" })).toBeVisible();
  const createGame = page.getByRole("main").getByRole("link", { name: "Créer un jeu" });
  await expect(createGame).toHaveAttribute("href", "/campaigns/new/guided");
  await expect(createGame).toHaveAttribute("class", /okado-secondary-action/);
  const qrButton = diffusion.getByRole("button", { name: "Afficher mon QR code" });
  await expect(qrButton).toBeVisible();
  await expect(qrButton).toHaveAttribute("class", /okado-filled-action/);
  await expect(diffusion.getByRole("link", { name: "Personnaliser l’affiche" }))
    .toHaveAttribute("href", "/campaigns/dashboard-published-empty-0/visuals");
  await qrButton.focus();
  await expect(qrButton).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("img", { name: "QR code de diffusion du jeu" })).toBeVisible();
  await expect(page.getByText("QR code de diffusion", { exact: true })).toBeVisible();

  await openScenario(page, "expired-access");
  await expect(page.getByTestId("dashboard-guidance")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Afficher mon QR code" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Personnaliser l’affiche" })).toHaveCount(0);

  for (const scenario of ["regular"]) {
    await openScenario(page, scenario);
    await expect(page.getByTestId("dashboard-guidance")).toHaveCount(0);
    await expect(page.getByTestId("activity-plot").getByRole("img", { name: /évolution des scans et participations/ })).toBeVisible();
  }

  await openScenario(page, "first-results");
  await expect(page.getByTestId("dashboard-guidance").getByRole("heading", { name: "Votre première participation est enregistrée" })).toBeVisible();
  await expect(page.getByTestId("dashboard-guidance").getByRole("link", { name: "Voir mes résultats" })).toHaveAttribute("href", "/data");

  await openScenario(page, "inactive");
  await expect(page.getByTestId("dashboard-guidance")).toHaveCount(0);
  await expect(recentCampaigns(page).getByRole("img", { name: "Jeu inactif", exact: true })).toBeVisible();
  await expect(recentCampaigns(page).getByRole("img", { name: /Brouillon|en pause/i })).toHaveCount(0);

  await openScenario(page, "workspace");
  await expect(page.getByTestId("dashboard-guidance")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Personnaliser l’affiche" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Afficher mon QR code" })).toHaveCount(0);

  await openScenario(page, "trial");
  await expect(page.getByText(/Essai gratuit/)).toBeVisible();
  await expect(page.getByTestId("dashboard-guidance")).toBeVisible();

  await openScenario(page, "regular");
  await expect(page.getByText("Abonnement actif", { exact: true })).toBeVisible();
  await expect(page.getByText(/Essai gratuit/)).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("link", { name: "Créer un jeu" })).toHaveAttribute("class", /okado-filled-action/);

  for (const width of [320, 390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 900 : 1000 });
    await openScenario(page, "published-empty");
    await assertNoPageOverflow(page);
    await expect(page.getByRole("button", { name: "Afficher mon QR code" })).toBeVisible();
  }
});

test("ResizeObserver suit les transitions vide/activité et les changements de largeur", async ({ page }) => {
  const openChart = async () => page.getByTestId("activity-plot");
  const expectChartToFit = async () => {
    const chart = await openChart();
    await expect.poll(() => chart.evaluate((element) => {
      const svg = element.querySelector("svg");
      return Boolean(svg && Math.abs(svg.viewBox.baseVal.width - element.clientWidth) <= 1);
    })).toBe(true);
  };

  await page.setViewportSize({ width: 1280, height: 720 });
  await openScenario(page, "chart-transition");
  const period = page.getByLabel("Période d'analyse");
  await expect(await openChart()).toContainText("Aucune activité enregistrée");
  await period.selectOption("30");
  await expect((await openChart()).getByRole("img", { name: /évolution des scans et participations/ })).toBeVisible();
  await expectChartToFit();

  await page.setViewportSize({ width: 390, height: 844 });
  await expectChartToFit();
  await period.selectOption("7");
  await expect(await openChart()).toContainText("Aucune activité enregistrée");

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(await openChart()).toContainText("Aucune activité enregistrée");
  await period.selectOption("30");
  await expectChartToFit();
  await period.selectOption("7");
  await expect(await openChart()).toContainText("Aucune activité enregistrée");
  await period.selectOption("30");
  await expectChartToFit();
});

test("@visual-1280 : actions de diffusion alignées et aperçu QR réutilisé", async ({ page }, info) => {
  let previewRequests = 0;
  let releaseFirstRequest!: () => void;
  const firstRequest = new Promise<void>((resolve) => { releaseFirstRequest = resolve; });
  await page.route("**/api/campaigns/dashboard-published-empty-0/qr?inline=1", async (route) => {
    previewRequests++;
    if (previewRequests === 1) {
      await firstRequest;
      return route.fulfill({ status: 500 });
    }
    return route.fallback();
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await openScenario(page, "published-empty");
  const guidance = page.getByTestId("dashboard-guidance");
  const qrButton = guidance.getByRole("button", { name: "Afficher mon QR code" });
  const posterLink = guidance.getByRole("link", { name: "Personnaliser l’affiche" });
  const dialog = page.getByRole("dialog", { name: "QR code de diffusion" });
  const qrDownload = dialog.getByRole("button", { name: "Télécharger le QR code" });
  await expect(page.getByRole("main").getByRole("link", { name: "Créer un jeu" })).toHaveAttribute("class", /okado-secondary-action/);
  await expect(qrButton).toHaveAttribute("class", /okado-filled-action/);
  await expect(posterLink).toBeInViewport();
  const qrBox = (await qrButton.boundingBox())!;
  const posterBox = (await posterLink.boundingBox())!;
  expect(posterBox.height).toBe(qrBox.height);
  expect(posterBox.width).toBeCloseTo(qrBox.width, 0);
  expect(posterBox.x).toBeGreaterThanOrEqual(qrBox.x + qrBox.width);
  await captureVisualAt1280(page, info, "dashboard-diffusion-prioritaire");

  await qrButton.click();
  await expect(dialog.getByRole("status")).toContainText("Préparation de votre QR code");
  await captureVisualAt1280(page, info, "dashboard-qr-preparation");
  releaseFirstRequest();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await captureVisualAt1280(page, info, "dashboard-qr-erreur");
  await dialog.getByRole("button", { name: "Réessayer" }).click();
  await expect(qrDownload).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(qrButton).toBeFocused();
  await qrButton.click();
  await expect(qrDownload).toBeEnabled();
  await expect(dialog.getByRole("img", { name: "QR code de diffusion du jeu" })).toBeVisible();
  await expect(dialog.getByRole("status")).toContainText("Vous pouvez enregistrer l’image");
  await expect(dialog.getByText(/Scannez ce QR code ou|Préparation de votre QR code/)).toHaveCount(0);
  await captureVisualAt1280(page, info, "dashboard-qr-reouvert");
  expect(previewRequests).toBe(2);

  await page.setViewportSize({ width: 390, height: 844 });
  await openScenario(page, "published-empty");
  await expect(page.getByRole("main").getByRole("link", { name: "Créer un jeu" })).toHaveAttribute("class", /okado-secondary-action/);
  await expect(qrButton).toBeInViewport();
  await expect(posterLink).toBeInViewport();
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("dashboard-diffusion-mobile.png"), fullPage: false });
  await qrButton.click();
  await expect(qrDownload).toBeEnabled();
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("dashboard-qr-mobile.png"), fullPage: false });
  await openScenario(page, "expired-access");
  await expect(page.getByTestId("dashboard-guidance")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Afficher mon QR code" })).toHaveCount(0);
  await openScenario(page, "trial");
  await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await expect(page.getByText(/Essai gratuit/)).toBeVisible();
  await page.getByRole("button", { name: "Fermer le menu" }).first().click();
  await expect(page.getByTestId("dashboard-guidance")).toBeVisible();

  await page.route("**/api/merchant/email-alerts", (route) => route.fulfill({ json: { lowStockCount: 1, stockCampaignId: "dashboard-regular-0" } }));
  await page.setViewportSize({ width: 1280, height: 720 });
  await openScenario(page, "regular");
  const create = page.getByRole("main").getByRole("link", { name: "Créer un jeu" });
  const title = page.getByRole("heading", { name: "Pilotez votre activité" });
  await expect(create).toBeInViewport();
  expect((await create.boundingBox())!.x).toBeGreaterThan((await title.boundingBox())!.x);
  const stockLink = page.getByRole("region", { name: "Alerte stock" }).getByRole("link");
  await expect(stockLink).toHaveAttribute("href", "/data?campaign=dashboard-regular-0");
  await expect(stockLink).toContainText("Stock faible sur 1 lot");
  await expect(page.getByRole("main").getByRole("link", { name: "Valider un retrait" })).toHaveAttribute("href", "/caisse");
  await captureVisualAt1280(page, info, "dashboard-alerte-stock");
});

test("captures les principaux états avec la vraie interface et des fixtures locales", async ({ page }, info) => {
  const scenarios = ["current", "no-games", "inactive", "published-empty", "expired-access", "first-results", "regular", "trial", "workspace"];
  for (const scenario of scenarios) {
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      await openScenario(page, scenario);
      await expect(page.getByRole("heading", { name: "Pilotez votre activité" })).toBeVisible();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      });
      await assertNoPageOverflow(page);
      await page.screenshot({ path: info.outputPath(`${scenario}-${viewport.width}x${viewport.height}.png`),
        fullPage: false, animations: "disabled" });
    }
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await openScenario(page, "regular");
  await page.getByRole("heading", { name: "Contacts récents" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("regular-contacts-desktop.png"), fullPage: false, animations: "disabled" });
  await page.getByRole("heading", { name: "Lots à remettre et stock disponible" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("regular-stock-desktop.png"), fullPage: false, animations: "disabled" });

  await page.setViewportSize({ width: 390, height: 844 });
  await openScenario(page, "regular");
  await page.getByRole("heading", { name: "Contacts récents" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("regular-contacts-mobile.png"), fullPage: false, animations: "disabled" });
  await page.getByRole("heading", { name: "Lots à remettre et stock disponible" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("regular-stock-mobile.png"), fullPage: false, animations: "disabled" });
});
