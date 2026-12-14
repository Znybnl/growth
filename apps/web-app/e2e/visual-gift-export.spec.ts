import { test, expect } from "@playwright/test";

test("export PNG du modèle cadeau", async ({ page }) => {
  await page.goto("/dev/visual-supports-proof");
  await page.getByRole("button", { name: /Page 2 : modèles/ }).click();
  await expect(page.getByTestId("visual-support-preview")).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Télécharger le PNG" }).click();
  expect((await download).suggestedFilename()).toContain(".png");
});
