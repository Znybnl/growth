import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "index.html");
const output = resolve(root, "screenshots");
await mkdir(output, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ deviceScaleFactor: 1, reducedMotion: "reduce" });
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("requestfailed", (request) => pageErrors.push(`${request.url()}: ${request.failure()?.errorText}`));
await page.goto(pathToFileURL(source).href, { waitUntil: "load" });
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)));
});

const captures = [];
const widths = [1440, 768, 390, 320];
for (const width of widths) {
  await page.setViewportSize({ width, height: width >= 768 ? 1024 : 844 });
  await page.evaluate(() => new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
  const png = await page.locator("#hero").screenshot({ animations: "disabled", type: "png" });
  const file = `hero-${width}.webp`;
  const destination = resolve(output, file);
  await sharp(png).webp({ quality: 88, effort: 5 }).toFile(destination);
  const metadata = await sharp(destination).metadata();
  captures.push({ section: "hero", viewport: width, file, pixelWidth: metadata.width, pixelHeight: metadata.height, bytes: (await stat(destination)).size });
}

for (const [width, height] of [[1440, 1100], [390, 844]]) {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
  const png = await page.locator("#typographie").screenshot({ animations: "disabled", type: "png" });
  const file = `typographie-${width}.webp`;
  const destination = resolve(output, file);
  await sharp(png).webp({ quality: 88, effort: 5 }).toFile(destination);
  const metadata = await sharp(destination).metadata();
  captures.push({ section: "typographie", viewport: width, file, pixelWidth: metadata.width, pixelHeight: metadata.height, bytes: (await stat(destination)).size });
}

const responsive = [];
for (const [width, height] of [[1440, 1024], [768, 1024], [390, 844], [320, 760]]) {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
  responsive.push(await page.evaluate(() => {
    const bounds = (selector) => {
      const { x, y, width: w, height: h } = document.querySelector(selector).getBoundingClientRect();
      return { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) };
    };
    const intersects = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    const actions = [...document.querySelectorAll(".primary-cta,.secondary-cta")];
    const images = [...document.images];
    const phone = bounds(".phone-card");
    const poster = bounds(".poster-card");
    const confirmation = bounds(".confirmation-card");
    return {
      viewport: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      primaryCtaFontSizes: actions.map((element) => getComputedStyle(element).fontSize),
      primaryCtaHeights: actions.map((element) => Math.round(element.getBoundingClientRect().height)),
      heroTitleFits: document.querySelector("#hero-title").scrollWidth <= document.querySelector("#hero-title").clientWidth + 1,
      images: { loaded: images.filter((image) => image.naturalWidth > 0).length, total: images.length, failed: images.filter((image) => image.naturalWidth === 0).map((image) => image.getAttribute("src")) },
      fonts: {
        inter: document.fonts.check('16px Inter'),
        playfair: document.fonts.check('16px "Playfair Display"'),
        dmSerif: document.fonts.check('16px "DM Serif Display"'),
        georgia: document.fonts.check('16px Georgia'),
      },
      heroHeight: Math.round(document.querySelector("#hero").getBoundingClientRect().height),
      phone,
      poster,
      confirmation,
      visualOverlap: { phonePoster: intersects(phone, poster), phoneConfirmation: intersects(phone, confirmation), posterConfirmation: intersects(poster, confirmation) },
    };
  }));
}

const manifest = {
  generatedAt: new Date().toISOString(),
  source: "index.html",
  note: "Static visual review only. No application route or product tests are included.",
  captures,
  responsive,
  pageErrors,
};
await writeFile(resolve(output, "render-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
await browser.close();

const failures = [];
if (pageErrors.length) failures.push("Browser errors or failed requests occurred.");
if (responsive.some((result) => result.horizontalOverflow)) failures.push("Horizontal page overflow occurred.");
if (responsive.some((result) => result.primaryCtaFontSizes.some((size) => Number.parseFloat(size) < 16))) failures.push("A primary Hero action is smaller than 16px.");
if (responsive.some((result) => result.images.loaded !== result.images.total)) failures.push("One or more visual assets did not load.");
if (responsive.some((result) => !result.fonts.playfair || !result.fonts.dmSerif || !result.fonts.inter)) failures.push("A required local font did not load.");
if (responsive.some((result) => Object.values(result.visualOverlap).some(Boolean))) failures.push("The product, poster, and confirmation overlap at one or more review widths.");
if (failures.length) {
  process.stderr.write(`${failures.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`${JSON.stringify({ captures, responsive, pageErrors }, null, 2)}\n`);
}
