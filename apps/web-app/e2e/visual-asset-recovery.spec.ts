import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 les modèles restent disponibles après une interruption de téléchargement", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.fulfill({ json: { ok: true, items: [], assets: {} } }));
  let blocks = 0;
  await page.route("**/visual-supports/*.svg", async route => {
    const name = new URL(route.request().url()).pathname.split("/").at(-1)!;
    if (name === "affiche-botanique.svg") return route.abort();
    if (name !== "flyer-poke-graisse-700.svg") return route.continue();
    const range = route.request().headers().range?.match(/^bytes=(\d+)-(\d+)$/);
    if (!range) return route.abort();
    const file = await readFile(path.join(process.cwd(), "public", "visual-supports", name));
    const start = Number(range[1]);
    const end = Math.min(Number(range[2]), file.length - 1);
    blocks++;
    await route.fulfill({ status: 206, headers: { "content-type": "image/svg+xml", "content-range": `bytes ${start}-${end}/${file.length}` }, body: file.subarray(start, end + 1) });
  });
  await page.goto("/dev/visual-supports-proof");
  await expect(page.getByRole("button", { name: "Sélectionner le modèle PLV portrait personnalisable" }).locator("img")).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "Sélectionner le modèle Flyer Poké" }).click();
  await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 30000 });
  expect(blocks).toBeGreaterThan(1);
  await page.getByRole("button", { name: /Page 2 : modèles/ }).click();
  await page.getByRole("button", { name: "Sélectionner le modèle Botanique" }).click();
  await expect(page.getByText("Le modèle n’a pas pu être chargé. Vérifiez votre connexion et réessayez.")).toBeVisible();
  await page.getByRole("button", { name: "Sélectionner le modèle Affiche cadeau" }).click();
  await expect(page.getByRole("button", { name: "Télécharger le PNG" })).toBeEnabled({ timeout: 30000 });
});
