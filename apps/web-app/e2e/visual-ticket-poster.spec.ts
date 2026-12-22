import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 affiche ticket : texte, couleurs et export", async ({ page, context, baseURL }, info) => {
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
  await page.getByRole("button", { name: "Sélectionner le modèle Affiche jeu ticket" }).click();
  await expect(page.getByRole("button", { name: "Sélectionner le modèle Affiche jeu ticket" })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Texte du bas").fill("UN REPAS OFFERT\nET DES CADEAUX");
  await page.getByLabel("Couleur principale").fill("#123456");
  await page.getByLabel("Couleur secondaire").fill("#E3EF95");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect.poll(() => saved?.secondaryColor).toBe("#E3EF95");
  expect(saved).toMatchObject({ templateId: "affiche-jeu-ticket", headline: "UN REPAS OFFERT\nET DES CADEAUX", primaryColor: "#123456" });
  await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
  await page.getByLabel("Texte du bas").scrollIntoViewIfNeeded();
  await captureVisualAt1280(page, info, "affiche-ticket");
  await captureVisualAt1280(page, info, "affiche-ticket-dense", 600);
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("affiche-ticket-mobile.png"), animations: "disabled" });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Télécharger le PNG" }).click();
  expect((await download).suggestedFilename()).toContain("1024x1453.png");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole("button", { name: "Sélectionner le modèle Botanique" }).click();
  await page.getByRole("button", { name: "Sélectionner le modèle Affiche jeu ticket" }).click();
  await expect(page.getByLabel("Texte du bas")).toHaveValue("UN REPAS OFFERT\nET DES CADEAUX");
  await expect(page.getByLabel("Couleur secondaire")).toHaveValue("#e3ef95");
});
