import { expect, type Page } from "@playwright/test";

/** Use the live inline preview when the workspace has enough room; otherwise open the preview dialog. */
export async function openWizardPreviewFrame(page: Page) {
  const wizard = page.locator(".okado-wizard");
  await expect.poll(() => wizard.evaluate(node => node.style.getPropertyValue("--wizard-toolbar-height")), { timeout: 15_000 }).not.toBe("");

  if (await wizard.getAttribute("data-inline-preview") === "true") {
    const preview = page.getByTestId("wizard-live-preview");
    await expect(preview).toBeVisible();
    return preview.frameLocator('iframe[data-replay-preview]');
  }

  await page.getByRole("button", { name: "Voir l’aperçu", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Aperçu du jeu" });
  await expect(dialog).toBeVisible();
  return dialog.frameLocator('iframe[data-replay-preview]');
}
