import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 actions des jeux : supports visuels sans entrée Affiche", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dev/campaign-list-proof");
  await page.getByRole("button", { name: "Ouvrir les actions du jeu" }).first().click();
  await expect(page.getByRole("menuitem", { name: "Supports visuels", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Affiche", exact: true })).toHaveCount(0);
  await captureVisualAt1280(page, info, "actions-campagne");
  await captureVisualAt1280(page, info, "actions-campagne-dense", 600);
  await page.getByRole("menuitem", { name: "Supprimer", exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("menuitem", { name: "Supprimer", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("actions-campagne-mobile.png"), animations: "disabled" });
});
