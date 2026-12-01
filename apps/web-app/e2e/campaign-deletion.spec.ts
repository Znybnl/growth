import { expect, test, type Locator, type Page, type Route } from "@playwright/test";
import { signIn as cachedSignIn } from "./auth-session";
import { captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

const blockedDeletionMessage =
  "Cette animation possède des participations ou des gains. Désactivez-la plutôt que de la supprimer.";

async function createDraft(page: Page, title: string) {
  await cachedSignIn(page);
  await page.goto("/campaigns/new/guided");
  await expect(page.getByRole("heading", { name: "Le jeu", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByPlaceholder("Ex. La roue gourmande de juin").fill(title);
  await page
    .getByRole("button", { name: "Enregistrer le brouillon", exact: true })
    .last()
    .click();
  await expect(page.getByRole("heading", { name: "Votre jeu est enregistré." })).toBeVisible({
    timeout: 15_000,
  });
}

async function openCampaignRow(page: Page, title: string) {
  await page.goto(`/campaigns?q=${encodeURIComponent(title)}`);
  const row = page.getByRole("row").filter({ hasText: title });
  await expect(row).toBeVisible({ timeout: 15_000 });
  return row;
}

async function openDeleteDialog(page: Page, row: Locator) {
  await row.getByRole("button", { name: "Ouvrir les actions du jeu" }).click();
  await page.getByRole("menuitem", { name: "Supprimer", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Supprimer ce jeu ?" });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function blockNextDelete(page: Page, campaignId: string) {
  let shouldBlock = true;
  const url = `**/api/campaigns/${campaignId}`;
  const handler = async (route: Route) => {
    if (route.request().method() === "DELETE" && shouldBlock) {
      shouldBlock = false;
      await route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({ error: blockedDeletionMessage }),
      });
      return;
    }
    await route.continue();
  };
  await page.route(url, handler);
}

async function getCampaignEditPath(row: Locator, page: Page) {
  const editHref = await row.getByRole("link", { name: "Modifier" }).getAttribute("href");
  if (!editHref) throw new Error("Le lien de modification du jeu est introuvable.");
  const editPath = new URL(editHref, page.url()).pathname;
  const campaignId = editPath.match(/^\/campaigns\/([^/]+)\/edit\/guided$/)?.[1];
  if (!campaignId) throw new Error("L’identifiant du jeu est absent du lien de modification.");
  return { campaignId, editPath };
}

test.describe("Suppression d’un jeu sur mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("explique un refus puis permet de supprimer un brouillon", async ({ page }) => {
    const title = `E2E — suppression ${Date.now()}`;
    await createDraft(page, title);
    const row = await openCampaignRow(page, title);
    await expect(row.getByText("En pause", { exact: true })).toBeVisible();

    const firstDialog = await openDeleteDialog(page, row);
    await expect(firstDialog).toContainText(title);
    await page.keyboard.press("Escape");
    await expect(firstDialog).toBeHidden();

    await openDeleteDialog(page, row);
    await page.mouse.click(8, 8);
    await expect(firstDialog).toBeHidden();

    const { campaignId, editPath } = await getCampaignEditPath(row, page);
    await blockNextDelete(page, campaignId);
    const confirmation = await openDeleteDialog(page, row);
    await confirmation.getByRole("button", { name: "Supprimer définitivement" }).click();

    const blockedDialog = page.getByRole("dialog", { name: "Suppression impossible" });
    await expect(blockedDialog).toBeVisible();
    await expect(blockedDialog).toContainText("ne peut pas être supprimé");
    await expect(blockedDialog).toContainText("déjà en pause");
    await expect(blockedDialog.getByRole("button", { name: "Supprimer définitivement" })).toHaveCount(0);
    await expect(row).toBeVisible();

    await blockedDialog.getByRole("button", { name: "Modifier le jeu" }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(editPath);

    const refreshedRow = await openCampaignRow(page, title);
    const finalDialog = await openDeleteDialog(page, refreshedRow);
    await finalDialog.getByRole("button", { name: "Supprimer définitivement" }).click();
    await expect(finalDialog).toBeHidden({ timeout: 15_000 });
    await expect(refreshedRow).toBeHidden({ timeout: 15_000 });
  });
});

test.describe("Suppression d’un jeu sur desktop", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test("affiche le chemin à suivre après un refus @visual-1280", async ({ page }, testInfo) => {
    const title = `E2E — suppression desktop ${Date.now()}`;
    await createDraft(page, title);
    await rejectAnalyticsForVisualTests(page.context(), new URL(page.url()).origin);
    const row = await openCampaignRow(page, title);
    const { campaignId } = await getCampaignEditPath(row, page);
    await blockNextDelete(page, campaignId);
    const confirmation = await openDeleteDialog(page, row);
    await confirmation.getByRole("button", { name: "Supprimer définitivement" }).click();

    const blockedDialog = page.getByRole("dialog", { name: "Suppression impossible" });
    await expect(blockedDialog).toBeVisible();
    await expect(blockedDialog.getByRole("button", { name: "Modifier le jeu" })).toBeVisible();
    await expect(blockedDialog.getByRole("button", { name: "Fermer" })).toBeVisible();
    await captureVisualAt1280(page, testInfo, "campaign-deletion-blocked", 720);

    await blockedDialog.getByRole("button", { name: "Fermer" }).click();
    await expect(blockedDialog).toBeHidden();
    const finalDialog = await openDeleteDialog(page, row);
    await finalDialog.getByRole("button", { name: "Supprimer définitivement" }).click();
    await expect(finalDialog).toBeHidden({ timeout: 15_000 });
    await expect(row).toBeHidden({ timeout: 15_000 });
  });
});
