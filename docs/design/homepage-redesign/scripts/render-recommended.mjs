import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile, stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mockup = resolve(root, "mockups/recommended.html");
const out = resolve(root, "mockups");
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ deviceScaleFactor: 1, reducedMotion: "reduce" });
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("requestfailed", (request) => pageErrors.push(`${request.url()}: ${request.failure()?.errorText}`));
await page.goto(pathToFileURL(mockup).href, { waitUntil: "load" });
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)));
});

const results = [];
for (const [width, height] of [[1440, 1000], [768, 1024], [390, 844], [320, 760]]) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(100);
  const metrics = await page.evaluate(() => ({
    viewport: innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
    pageHeight: document.documentElement.scrollHeight,
    mainSections: document.querySelectorAll("main section").length,
    trustStrip: document.querySelectorAll("main > aside.trust-strip").length,
    loadedImages: [...document.images].filter((image) => image.naturalWidth > 0).length,
    totalImages: document.images.length,
    interLoaded: document.fonts.check("16px Inter"),
  }));
  const png = await page.screenshot({ fullPage: true, animations: "disabled", type: "png" });
  const file = resolve(out, `recommended-${width}.webp`);
  await sharp(png).webp({ quality: 80, effort: 5 }).toFile(file);
  results.push({ ...metrics, width, height, file: file.split(/[\\/]/).at(-1), bytes: (await stat(file)).size });
}
await browser.close();
const report = { capturedAt: new Date().toISOString(), source: "recommended.html", pageErrors, results };
await writeFile(resolve(out, "render-manifest.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
