import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const [template, mechanic] of [["classic", "roue"], ["beauty-scratch-nude", "ticket à gratter"]] as const) {
  test(`téléchargement PNG haute résolution en prévisualisation ${mechanic}`, async ({ page, context, baseURL }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await rejectAnalyticsForVisualTests(context, baseURL!);
    const writes: string[] = [];
    page.on("request", (request) => {
      if (["POST", "PATCH", "PUT", "DELETE"].includes(request.method())) writes.push(request.url());
    });
    await page.route(/https:\/\//, (route) => route.abort());
    await page.route("**/api/**", (route) => route.fulfill({ json: { campaign: { actions: [] }, suggestions: [], items: [], assets: {}, emailCount: 0 } }));
    await page.goto(`/dev/template-rendering-proof?mode=game-preview&template=${template}`);

    const button = page.getByRole("button", { name: "Télécharger l’aperçu", exact: true });
    await expect(button).toBeVisible();
    const mobileButtonMetrics = await button.evaluate((element) => {
      const style = getComputedStyle(element);
      return { lineHeight: Number.parseFloat(style.lineHeight), fontSize: Number.parseFloat(style.fontSize) };
    });
    expect(mobileButtonMetrics.lineHeight).toBeLessThanOrEqual(mobileButtonMetrics.fontSize);
    const capturedSize = await page.locator(".okado-public-experience").evaluate((element) => ({
      width: element.clientWidth,
      scrollWidth: element.scrollWidth,
      height: element.scrollHeight,
    }));
    expect(capturedSize.width).toBeLessThanOrEqual(390);
    expect(capturedSize.scrollWidth).toBeGreaterThanOrEqual(capturedSize.width);
    if (template === "classic") expect(capturedSize.scrollWidth).toBeGreaterThan(capturedSize.width);
    const downloadPromise = page.waitForEvent("download");
    await button.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("apercu-jeu-okado.png");
    const path = testInfo.outputPath(`${template}-preview.png`);
    await download.saveAs(path);
    const image = await sharp(path).metadata();
    expect(image.format).toBe("png");
    expect(image.width).toBe(capturedSize.width * 3);
    expect(image.height).toBe(capturedSize.height * 3);
    expect(writes).toEqual([]);
  });
}
