import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import QRCode from "qrcode";
import sharp from "sharp";
import { assertNoPageOverflow, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const label of ["Noël rose champagne", "Noël sauge et or"]) {
  for (const game of ["wheel", "scratch"]) {
    test(`${label} · ${game} : miniature, aperçu et export`, async ({ page, context, baseURL }, info) => {
      await rejectAnalyticsForVisualTests(context, baseURL!);
      await page.route(/https:\/\//, route => route.abort());
      await page.route("**/api/**", route => route.fulfill({ json: { ok: true, items: [], assets: {} } }));
      await page.setViewportSize({ width: 1280, height: 720 });
      const template = game === "scratch" ? "beauty-scratch-nude" : "classic";
      await page.goto(`/dev/template-rendering-proof?mode=poster-download&template=${template}&secondary=Une%20surprise%20pour%20les%20fêtes`);
      const option = page.getByRole("button", { name: new RegExp(`^${label}`) });
      const thumbnail = option.getByTestId("christmas-poster-thumbnail");
      await expect(thumbnail.locator('[data-poster-game="wheel"]')).toHaveCount(1);
      await expect(thumbnail.getByText("SCANNEZ POUR JOUER", { exact: true })).toBeVisible();
      const artworkSources = await thumbnail.locator('svg image[href^="/backgrounds/christmas-"]').evaluateAll(images =>
        images.map(image => image.getAttribute("href"))
      );
      const palette = label === "Noël rose champagne" ? "rose" : "sage";
      expect(artworkSources).toContain(`/backgrounds/christmas-${palette}-poster.png`);
      expect(artworkSources).toContain(`/backgrounds/christmas-${palette}-wheel.png`);
      for (const source of artworkSources) {
        const artworkResponse = await page.request.get(new URL(source!, baseURL).toString());
        expect(artworkResponse.ok(), `${source} must be served with the poster editor`).toBe(true);
        expect(artworkResponse.headers()["content-type"]).toMatch(/^image\/png/);
      }
      await option.scrollIntoViewIfNeeded();
      await option.screenshot({ path: info.outputPath("miniature.png"), animations: "disabled" });
      await option.click();
      await expect(option).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("checkbox", { name: /Afficher le texte secondaire sur l.affiche/ }).check();
      const downloadButton = page.getByRole("button", { name: "Télécharger le PNG", exact: true });
      const preview = page.getByAltText("Prévisualisation affiche");
      await expect(downloadButton).toBeEnabled();
      await expect(preview).toBeVisible();
      await expect(page.getByText(/Impossible de charger le décor Noël/)).toHaveCount(0);
      const frame = page.getByTestId("poster-preview-frame");
      const spacing = await frame.evaluate(element => ({
        headlineSize: Number(element.getAttribute("data-headline-size")),
        headlineLastBaseline: Number(element.getAttribute("data-headline-last-baseline")),
        subtitleBaseline: Number(element.getAttribute("data-subtitle-first-baseline")),
      }));
      expect(spacing.headlineSize).toBeGreaterThan(74);
      expect(spacing.subtitleBaseline - spacing.headlineLastBaseline).toBeLessThan(72);
      const bytes = Buffer.from(await preview.evaluate(async img => {
        const response = await fetch((img as HTMLImageElement).src);
        return Array.from(new Uint8Array(await response.arrayBuffer()));
      }));
      await sharp(bytes).toFile(info.outputPath("apercu-affiche.png"));
      expect((await sharp(bytes).metadata()).width).toBe(794);
      expect((await sharp(bytes).metadata()).height).toBe(1123);

      const matrix = QRCode.create(`${baseURL}/campaign/template-proof-campaign`, { errorCorrectionLevel: "M" }).modules;
      for (const width of [794, 562]) {
        const { data, info: dimensions } = await sharp(bytes).resize({ width }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        const scale = width / 794;
        const pixel = (x: number, y: number) => data[(Math.floor(y * scale) * width + Math.floor(x * scale)) * dimensions.channels];
      const moduleSize = 260 / (matrix.size + 2);
        let mismatches = 0;
        for (let row = 0; row < matrix.size; row++) {
          for (let col = 0; col < matrix.size; col++) {
            if ((pixel(448 + moduleSize * (col + 1.5), 500 + moduleSize * (row + 1.5)) < 128) !== Boolean(matrix.get(row, col))) mismatches++;
          }
        }
        expect(mismatches).toBe(0);
        const quiet = 3.8 * moduleSize;
        expect(pixel(448 + moduleSize - quiet, 624)).toBeGreaterThan(245);
        expect(pixel(696 - moduleSize + quiet, 624)).toBeGreaterThan(245);
      }

      const downloading = page.waitForEvent("download");
      await downloadButton.click();
      await page.getByRole("dialog", { name: "Enregistrer avant le téléchargement ?" })
        .getByRole("button", { name: "Enregistrer et télécharger" }).click();
      const download = await downloading;
      const path = info.outputPath("export-affiche-a4-a5.png");
      await download.saveAs(path);
      expect(await readFile(path)).toEqual(bytes);
      await page.getByRole("dialog").getByRole("button", { name: /Fermer/ }).first().click();

      await page.setViewportSize({ width: 390, height: 844 });
      await preview.scrollIntoViewIfNeeded();
      await assertNoPageOverflow(page);
      await preview.screenshot({ path: info.outputPath("apercu-mobile.png"), animations: "disabled" });
    });
  }
}
