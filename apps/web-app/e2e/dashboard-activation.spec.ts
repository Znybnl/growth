import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

const proofUrl = (scenario: string) => `/dev/dashboard-activation-proof?scenario=${scenario}`;
const recentCampaigns = (page: import("@playwright/test").Page) =>
  page.getByRole("region", { name: "Vos dernières campagnes" });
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
  const qrButton = diffusion.getByRole("button", { name: "Afficher mon QR code" });
  await expect(qrButton).toBeVisible();
  await expect(qrButton).toHaveAttribute("class", /okado-filled-action/);
  await expect(diffusion.getByRole("link", { name: "Personnaliser l’affiche" }))
    .toHaveAttribute("href", "/campaigns/dashboard-published-empty-0/poster");
  await qrButton.focus();
  await expect(qrButton).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("img", { name: "QR code de diffusion du jeu" })).toBeVisible();
  await expect(page.getByText("QR code de diffusion", { exact: true })).toBeVisible();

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
  await expect(recentCampaigns(page).getByRole("img", { name: "Campagne inactive", exact: true })).toBeVisible();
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

  for (const width of [320, 390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 900 : 1000 });
    await openScenario(page, "published-empty");
    await assertNoPageOverflow(page);
    await expect(page.getByRole("button", { name: "Afficher mon QR code" })).toBeVisible();
  }
});

test("captures les principaux états avec la vraie interface et des fixtures locales", async ({ page }, info) => {
  const scenarios = ["current", "no-games", "inactive", "published-empty", "first-results", "regular", "trial", "workspace"];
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
