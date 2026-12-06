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

test("l’export PNG conserve la transparence d’un logo face aux URLs d’images paramétrées", async ({ page }) => {
  const transparentLogo = Buffer.alloc(100 * 100 * 4);
  for (let y = 0; y < 100; y += 1) {
    for (let x = 0; x < 100; x += 1) {
      const offset = (y * 100 + x) * 4;
      const border = x < 12 || x >= 88 || y < 12 || y >= 88;
      transparentLogo[offset] = border ? 255 : 0;
      transparentLogo[offset + 1] = border ? 255 : 0;
      transparentLogo[offset + 2] = border ? 255 : 0;
      transparentLogo[offset + 3] = border ? 255 : 0;
    }
  }
  const transparentLogoWebp = await sharp(transparentLogo, { raw: { width: 100, height: 100, channels: 4 } }).webp({ quality: 85, effort: 4 }).toBuffer();
  const backgroundResourceWebp = await sharp({ create: { width: 100, height: 100, channels: 4, background: "#a527d4" } }).webp().toBuffer();
  const opaqueLogo = await sharp(transparentLogoWebp).flatten({ background: "#000000" }).jpeg().toBuffer();
  await page.route(/\/preview-resource\?/, (route) => {
    const variant = new URL(route.request().url()).searchParams.get("variant");
    const losesAlpha = variant === "logo" && !route.request().headers().accept?.includes("image/webp");
    return route.fulfill({
      contentType: losesAlpha ? "image/jpeg" : "image/webp",
      body: losesAlpha ? opaqueLogo : variant === "logo" ? transparentLogoWebp : backgroundResourceWebp,
      headers: { "cache-control": "no-store", vary: "Accept" },
    });
  });
  await page.goto("/dev/template-rendering-proof?mode=image-export-alpha-proof");
  const target = page.getByTestId("transparent-logo-capture");
  await target.evaluate(async (element) => {
    const url = getComputedStyle(element).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    if (!url) throw new Error("Image de fond de preuve introuvable.");
    const background = new Image();
    background.src = url;
    await background.decode();
  });
  const screen = await target.screenshot();
  const screenPixel = await sharp(screen).extract({ left: 32, top: 32, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
  expect([...screenPixel]).toEqual([165, 39, 212]);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Télécharger le test" }).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).not.toBeNull();
  const image = await sharp(path!).metadata();
  expect(image.format).toBe("png");
  expect(image.width).toBe(192);
  expect(image.height).toBe(192);
  const exportedTransparentPixel = await sharp(path!).extract({ left: 96, top: 96, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
  expect([...exportedTransparentPixel]).toEqual([165, 39, 212]);
  const exportedLogoPixel = await sharp(path!).extract({ left: 15, top: 96, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
  expect([...exportedLogoPixel]).toEqual([255, 255, 255]);
  await download.delete();
});
