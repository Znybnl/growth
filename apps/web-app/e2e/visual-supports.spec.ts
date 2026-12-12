import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

const formats = [
  { id: "portrait", label: "portrait", width: 1024, height: 1453 },
  { id: "square", label: "carré", width: 1024, height: 1024 },
] as const;

for (const format of formats) {
  test(`@visual-1280 supports visuels ${format.label} : page unique, aperçu fixe et export`, async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    const savedRequest: { payload?: Record<string, unknown> } = {};
    await page.route("**/api/**", async (route) => {
      if (route.request().url().includes("/visual-supports") && route.request().method() === "POST") {
        savedRequest.payload = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({ json: { campaignId: "visual-support-fixture-campaign" } });
        return;
      }
      await route.fulfill({ json: { ok: true, items: [], assets: {} } });
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/dev/visual-supports-proof");

    await expect(page.getByRole("heading", { name: "Créez une PLV personnalisée" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Format du support" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Modèle" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Personnalisation" })).toBeVisible();
    const previewPanel = page.getByRole("region", { name: "Aperçu en direct" });
    await expect(previewPanel).toBeVisible();
    await expect(previewPanel).toHaveCSS("position", "sticky");

    if (format.id === "square") {
      await page.getByRole("button", { name: /Carré/ }).click();
    }
    await expect(page.getByRole("button", { name: new RegExp(format.id === "square" ? "Carré" : "Portrait") })).toHaveAttribute("aria-pressed", "true");
    const preview = page.getByTestId("visual-support-preview");
    await expect(preview).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20_000 });

    await page.getByLabel("Titre principal").fill("VOTRE JEU\nEN BOUTIQUE");
    await page.getByLabel("Couleur principale").fill("#7B2A88");
    await expect(page.getByText("#7B2A88", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20_000 });
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page.getByText(`Personnalisation enregistrée pour le format ${format.label}.`, { exact: true })).toBeVisible();
    expect(savedRequest.payload).toMatchObject({ format: format.id });
    expect(savedRequest.payload?.settings).toMatchObject({
      headline: "VOTRE JEU\nEN BOUTIQUE",
      primaryColor: "#7B2A88",
      templateId: "plv-personnalisable",
    });
    expect(savedRequest.payload).not.toHaveProperty("poster");
    expect(savedRequest.payload).not.toHaveProperty("presentation");

    await captureVisualAt1280(page, info, `supports-visuels-${format.id}-edition`);
    await page.setViewportSize({ width: 1280, height: 600 });
    await captureVisualAt1280(page, info, `supports-visuels-${format.id}-edition-dense`, 600);
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath(`supports-visuels-${format.id}-mobile-form.png`), fullPage: false, animations: "disabled" });

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Télécharger le PNG", exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(`visual-support-fixture-campaign-plv-${format.id}-${format.width}x${format.height}.png`);
    const outputPath = info.outputPath(`supports-visuels-${format.id}.png`);
    await download.saveAs(outputPath);
    const imageBytes = await readFile(outputPath);
    const image = await sharp(imageBytes).metadata();
    expect(image).toMatchObject({ format: "png", width: format.width, height: format.height });
  });
}
