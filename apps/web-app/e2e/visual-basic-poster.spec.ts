import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 affiche basique : titre, contour du QR, logo et export", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  let saved: Record<string, unknown> | undefined;
  await page.route("**/api/**", async (route) => {
    if (route.request().url().includes("/visual-supports") && route.request().method() === "POST") {
      saved = route.request().postDataJSON().settings;
      await route.fulfill({ json: { campaignId: "visual-support-fixture-campaign" } });
    } else await route.fulfill({ json: { ok: true, items: [], assets: {} } });
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dev/visual-supports-proof");
  await page.getByRole("button", { name: /Page 3 : modèles/ }).click();
  await expect(page.getByRole("button", { name: "Sélectionner le modèle Affiche basique" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Couleur principale")).toHaveValue("#000000");
  await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
  await page.getByRole("heading", { name: "Personnalisation" }).scrollIntoViewIfNeeded();
  await captureVisualAt1280(page, info, "affiche-basique-defaut");
  await page.getByLabel("Titre principal").fill("JOUEZ\nET GAGNEZ");
  await page.getByLabel("Couleur principale").fill("#A02538");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect.poll(() => saved?.primaryColor).toBe("#A02538");
  expect(saved).toMatchObject({ templateId: "affiche-basique", headline: "JOUEZ\nET GAGNEZ" });
  await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
  await page.getByRole("heading", { name: "Personnalisation" }).scrollIntoViewIfNeeded();
  await captureVisualAt1280(page, info, "affiche-basique");
  await captureVisualAt1280(page, info, "affiche-basique-dense", 600);
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("affiche-basique-mobile.png"), animations: "disabled" });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Télécharger le PNG" }).click();
  expect((await download).suggestedFilename()).toContain("1024x1453.png");
});

for (const logo of ["text", "image", "none"] as const) {
  test(`@visual-1280 affiche basique : titre long et logo ${logo}, aperçu identique à l’export`, async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.route("**/api/**", route => route.fulfill({ json: { ok: true, items: [], assets: {} } }));
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`/dev/visual-supports-proof?logo=${logo}`);
    await page.getByRole("button", { name: /Page 3 : modèles/ }).click();
    await expect(page.getByRole("button", { name: "Sélectionner le modèle Affiche basique" })).toHaveAttribute("aria-pressed", "true");
    await page.getByLabel("Titre principal").fill("JOUEZ POUR GAGNER DE TRÈS BEAUX CADEAUX EN BOUTIQUE");
    const downloadButton = page.getByRole("button", { name: "Télécharger le PNG" });
    await expect(downloadButton).toBeEnabled({ timeout: 20000 });
    const preview = page.getByTestId("visual-support-preview");
    await expect(preview).toHaveAttribute("src", /^blob:/);
    const previewBytes = await preview.evaluate(async (node) => Array.from(new Uint8Array(await (await fetch((node as HTMLImageElement).src)).arrayBuffer())));
    const downloadPromise = page.waitForEvent("download");
    await downloadButton.click();
    const download = await downloadPromise;
    const path = info.outputPath(`affiche-basique-${logo}.png`);
    await download.saveAs(path);
    expect(await readFile(path)).toEqual(Buffer.from(previewBytes));
    await page.getByLabel("Titre principal").scrollIntoViewIfNeeded();
    await captureVisualAt1280(page, info, `basique-logo-${logo}`);
    await captureVisualAt1280(page, info, `basique-logo-${logo}-dense`, 600);
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoPageOverflow(page);
    await preview.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`basique-logo-${logo}-mobile.png`), animations: "disabled" });
  });
}
