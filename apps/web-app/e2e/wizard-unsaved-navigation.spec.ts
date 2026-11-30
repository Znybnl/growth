import { expect, test } from "@playwright/test";
import { signIn as cachedSignIn } from "./auth-session";
import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import { selectWizardStep } from "./helpers/wizard-step";

async function openModifiedWizard(page: Parameters<typeof cachedSignIn>[0], title: string) {
  await cachedSignIn(page);
  await page.goto("/campaigns/new/guided");
  await expect(page.getByRole("heading", { name: "Le jeu", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByPlaceholder("Ex. La roue gourmande de juin").fill(title);
}

test.describe("Protection des modifications non enregistrées du wizard", () => {
  test("permet d’annuler puis de quitter sans enregistrer depuis le menu", async ({ page }) => {
    await openModifiedWizard(page, `E2E — garde abandon ${Date.now()}`);

    const dialog = page.getByRole("dialog", { name: "Quitter l’éditeur ?", exact: true });
    const campaignsLink = page.getByRole("link", { name: "Mes jeux", exact: true }).first();

    await campaignsLink.click();
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/campaigns\/new\/guided/);
    await dialog.getByRole("button", { name: "Annuler", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByPlaceholder("Ex. La roue gourmande de juin")).toHaveValue(/E2E — garde abandon/);

    await campaignsLink.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Quitter sans enregistrer", exact: true }).click();
    await expect(page).toHaveURL(/\/campaigns(?:\?|$)/);
  });

  test("enregistre avant de quitter depuis le menu", async ({ page }) => {
    const title = `E2E — garde sauvegarde ${Date.now()}`;
    await openModifiedWizard(page, title);

    const dialog = page.getByRole("dialog", { name: "Quitter l’éditeur ?", exact: true });
    await page.getByRole("link", { name: "Mes jeux", exact: true }).first().click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Enregistrer et quitter", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/campaigns(?:\?|$)/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: "Vos jeux", exact: true })).toBeVisible();
  });
});

test("depuis le tiroir mobile, le Wizard conserve le brouillon puis ferme le menu après sauvegarde", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.setViewportSize({ width: 390, height: 844 });
  let saves = 0;
  await page.route("**/api/campaigns/setup", (route) => {
    saves += 1;
    return route.fulfill({ json: { campaign: { id: "template-proof-campaign" } } });
  });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit");
  await selectWizardStep(page, 1);
  const title = page.getByPlaceholder("Ex. La roue gourmande de juin");
  await title.fill("Animation de recette");
  await page.getByRole("button", { name: "Ouvrir le menu", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Navigation de l’espace de travail" });
  const games = drawer.getByRole("link", { name: "Mes jeux", exact: true });
  const confirm = page.getByRole("dialog", { name: "Quitter l’éditeur ?", exact: true });

  await games.click();
  await expect(confirm).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(confirm).toBeHidden();
  await expect(drawer).toBeVisible();
  await expect(title).toHaveValue("Animation de recette");
  expect(saves).toBe(0);

  await games.click();
  await confirm.getByRole("button", { name: "Enregistrer et quitter", exact: true }).click();
  await expect.poll(() => saves).toBe(1);
  await expect(drawer).toBeHidden();
});
