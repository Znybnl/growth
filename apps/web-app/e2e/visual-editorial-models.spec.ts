import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 modèles Botanique et cadeau : personnalisation et export", async ({ page, context, baseURL }, info) => {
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
  await page.getByRole("button", { name: /Page 2 : modèles/ }).click();
  await expect(page.getByRole("button", { name: "Sélectionner le modèle Élégance" })).toHaveCount(0);
  await page.getByRole("button", { name: "Sélectionner le modèle Affiche cadeau" }).click();
  await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
  await page.getByRole("heading", { name: "Personnalisation" }).scrollIntoViewIfNeeded();
  await captureVisualAt1280(page, info, "modele-cadeau");
  await captureVisualAt1280(page, info, "modele-cadeau-dense", 600);
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("modele-cadeau-mobile.png"), animations: "disabled" });
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const name of ["Botanique"]) {
    await page.getByRole("button", { name: `Sélectionner le modèle ${name}` }).click();
    await expect(page.getByTestId("visual-support-preview")).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
    if (name === "Botanique") {
      await page.getByLabel("Texte de la bulle").fill("JOLIS\nCADEAUX !");
      await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
      await expect.poll(() => saved?.bubbleText).toBe("JOLIS\nCADEAUX !");
    }
    await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
    await page.getByRole("heading", { name: "Personnalisation" }).scrollIntoViewIfNeeded();
    await captureVisualAt1280(page, info, `modele-${name.toLowerCase()}`);
    await captureVisualAt1280(page, info, `modele-${name.toLowerCase()}-dense`, 600);
    if (name === "Botanique") {
      await page.getByLabel("Texte de la bulle").scrollIntoViewIfNeeded();
      await captureVisualAt1280(page, info, "modele-botanique-bulle");
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath(`modele-${name.toLowerCase()}-mobile.png`), animations: "disabled" });
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Télécharger le PNG" }).click();
    expect((await download).suggestedFilename()).toContain("1024x1453.png");
    await page.setViewportSize({ width: 1280, height: 720 });
  }
  await page.getByRole("button", { name: "Sélectionner le modèle Botanique" }).click();
  await expect(page.getByLabel("Texte de la bulle")).toHaveValue("JOLIS\nCADEAUX !");
});
