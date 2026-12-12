import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const gameType of ["wheel", "scratch"] as const) {
  test(`@visual-1280 supports visuels ${gameType} : personnalisation et export`, async ({ page, context, baseURL }, info) => {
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
    await page.goto(`/dev/visual-supports-proof?game=${gameType}`);

    await expect(page.getByRole("heading", { name: "Créez un visuel prêt à partager" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Affiche imprimable A4 \/ A5/ })).toHaveAttribute("href", /\/poster$/);
    await captureVisualAt1280(page, info, `supports-visuels-${gameType}-formats`);

    await page.getByRole("button", { name: /Story.*9:16/ }).click();
    await page.getByRole("button", { name: /Botanique/ }).click();
    await expect(page.getByRole("heading", { name: "Ajustez votre composition" })).toBeVisible();
    const preview = page.getByTestId("visual-support-preview");
    await expect(preview).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled();
    await page.getByLabel("Titre", { exact: true }).fill("Votre prochain cadeau");
    await expect(page.getByRole("button", { name: "Télécharger le PNG", exact: true })).toBeEnabled({ timeout: 20_000 });
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page.getByText("Personnalisation enregistrée pour ce format.", { exact: true })).toBeVisible();
    expect(savedRequest.payload).toMatchObject({ format: "story" });
    expect(savedRequest.payload?.settings).toMatchObject({ headline: "Votre prochain cadeau", templateId: "botanical" });
    expect(savedRequest.payload).not.toHaveProperty("poster");
    expect(savedRequest.payload).not.toHaveProperty("presentation");

    await captureVisualAt1280(page, info, `supports-visuels-${gameType}-edition`);
    await page.setViewportSize({ width: 1280, height: 600 });
    await captureVisualAt1280(page, info, `supports-visuels-${gameType}-edition-dense`, 600);
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath(`supports-visuels-${gameType}-mobile-form.png`), fullPage: false, animations: "disabled" });
    await preview.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`supports-visuels-${gameType}-mobile-preview.png`), fullPage: false, animations: "disabled" });

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Télécharger le PNG", exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("visual-support-fixture-campaign-story-1080x1920.png");
    const outputPath = info.outputPath(`supports-visuels-${gameType}.png`);
    await download.saveAs(outputPath);
    const imageBytes = await readFile(outputPath);
    const image = await sharp(imageBytes).metadata();
    expect(image).toMatchObject({ format: "png", width: 1080, height: 1920 });
  });
}
