import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 titres : retours manuels, flyers et quatre lignes", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.fulfill({ json: { ok: true, items: [], assets: {} } }));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dev/visual-supports-proof");
  const cases = [
    { page: 1, name: "PLV portrait personnalisable", text: "JOUEZ\nET GAGNEZ" },
    { page: 1, name: "Flyer Poké", text: "GAGNEZ VOTRE PIZZA" },
    { page: 1, name: "Flyer repas", text: "UN REPAS ET DES CADEAUX POUR TOUS LES PARTICIPANTS" },
    { page: 2, name: "Affiche cadeau", text: "JOUEZ\nET GAGNEZ\nUN BEAU\nCADEAU" },
    { page: 2, name: "Botanique", text: "JOUEZ\nET GAGNEZ\nUN BEAU\nCADEAU" },
    { page: 3, name: "Affiche basique", text: "JOUEZ\nET GAGNEZ" },
  ];
  for (const [index, item] of cases.entries()) {
    await page.getByRole("button", { name: new RegExp(`Page ${item.page} : modèles`) }).click();
    await page.getByRole("button", { name: `Sélectionner le modèle ${item.name}` }).click();
    const title = page.getByLabel("Titre principal");
    if (item.name === "Flyer Poké" || item.name === "Flyer repas") await expect(title).toHaveAttribute("maxlength", "50");
    if (item.name === "Flyer Poké") {
      await title.fill("PIZZA");
      await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
      await expect(page.getByText("La prévisualisation ne peut pas être convertie en PNG.")).toHaveCount(0);
    }
    await title.fill(item.text);
    await expect(title).toHaveValue(item.text);
    await expect(page.getByText("Vérifiez les longueurs et le nombre de lignes avant d’enregistrer.")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
    await expect(page.getByText("La prévisualisation ne peut pas être convertie en PNG.")).toHaveCount(0);
    await title.scrollIntoViewIfNeeded();
    await captureVisualAt1280(page, info, `titre-modele-${index + 1}`);
    await captureVisualAt1280(page, info, `titre-modele-${index + 1}-dense`, 600);
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoPageOverflow(page);
    await page.getByTestId("visual-support-preview").scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`titre-modele-${index + 1}-mobile.png`), animations: "disabled" });
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Télécharger le PNG" }).click();
    expect((await download).suggestedFilename()).toContain("1024x1453.png");
    await page.setViewportSize({ width: 1280, height: 720 });
  }
});


test("@visual-1280 un titre de cinq lignes ne fait pas planter les modèles 1 et 7", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.fulfill({ json: { ok: true, items: [], assets: {} } }));
  const errors: Error[] = [];
  page.on("pageerror", error => errors.push(error));
  await page.goto("/dev/visual-supports-proof");
  for (const [modelPage, name] of [[1, "PLV portrait personnalisable"], [3, "Affiche basique"]] as const) {
    await page.getByRole("button", { name: new RegExp(`Page ${modelPage} : modèles`) }).click();
    await page.getByRole("button", { name: `Sélectionner le modèle ${name}` }).click();
    const title = page.getByLabel("Titre principal");
    await title.fill("JOUEZ\nPOUR\nGAGNER\nDES\nGOODIES");
    await expect(page.getByText("Vérifiez les longueurs et le nombre de lignes avant d’enregistrer.")).toBeVisible();
    await expect(title).toBeVisible();
    await title.fill("JOUEZ\nPOUR\nGAGNER\nDES GOODIES");
    await expect(page.getByText("Vérifiez les longueurs et le nombre de lignes avant d’enregistrer.")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 20000 });
  }
  expect(errors).toEqual([]);
});


test("@visual-1280 export PDF portrait A4 et deux A5", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.fulfill({ json: { ok: true, items: [], assets: {} } }));
  await page.goto("/dev/visual-supports-proof");
  for (const [label, expected] of [["Télécharger le PDF A4", /\/MediaBox \[0 0 595\.\d+ 841\.\d+\]/], ["Télécharger le PDF 2 × A5 sur A4", /\/MediaBox \[0 0 841\.\d+ 595\.\d+\]/]] as const) {
    const button = page.getByRole("button", { name: label });
    await expect(button).toBeEnabled({ timeout: 20000 });
    const downloadPromise = page.waitForEvent("download");
    await button.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.pdf$/);
    const content = await readFile((await download.path())!);
    expect(content.subarray(0, 5).toString()).toBe("%PDF-");
    expect(content.toString("latin1")).toMatch(expected);
  }
});
