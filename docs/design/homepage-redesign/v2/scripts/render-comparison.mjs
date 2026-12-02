import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile, stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "comparatif.html");
const out = resolve(root, "screenshots");
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ deviceScaleFactor: 1, reducedMotion: "reduce" });
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("requestfailed", (request) => pageErrors.push(request.url() + ": " + request.failure()?.errorText));
await page.goto(pathToFileURL(source).href, { waitUntil: "load" });
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)));
});

const directions = ["a", "b", "c", "d"];
const captures = [];
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
  await page.waitForTimeout(120);
  for (const direction of directions) {
    for (const [kind, selector] of [
      ["hero", "#direction-" + direction + " .hero-board"],
      ["merchant", "#direction-" + direction + " .merchant-board"],
    ]) {
      const file = direction + "-" + kind + "-" + width + ".webp";
      const png = await page.locator(selector).screenshot({ animations: "disabled", type: "png" });
      await sharp(png).webp({ quality: 84, effort: 5 }).toFile(resolve(out, file));
      const metadata = await sharp(resolve(out, file)).metadata();
      captures.push({ direction, kind, width, file, pixelWidth: metadata.width, pixelHeight: metadata.height, bytes: (await stat(resolve(out, file))).size });
    }
  }
}

const responsive = [];
for (const [width, height] of [[1440, 1000], [768, 1024], [390, 844], [320, 760]]) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(80);
  const metrics = await page.evaluate(() => {
    const boardStats = [...document.querySelectorAll(".hero-board, .merchant-board")].map((board) => {
      const rect = board.getBoundingClientRect();
      return {
        id: board.closest(".direction")?.id,
        kind: board.classList.contains("hero-board") ? "hero" : "merchant",
        width: Math.round(rect.width),
        scrollWidth: board.scrollWidth,
        clientWidth: board.clientWidth,
        overflow: board.scrollWidth > board.clientWidth + 1,
      };
    });
    return {
      viewport: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      interLoaded: document.fonts.check("16px Inter"),
      images: {
        loaded: [...document.images].filter((image) => image.naturalWidth > 0).length,
        total: document.images.length,
        failed: [...document.images].filter((image) => image.naturalWidth === 0).map((image) => image.getAttribute("src")),
      },
      primaryCtaFontSizes: [...document.querySelectorAll(".hero-board .cta")].map((el) => getComputedStyle(el).fontSize),
      boardStats,
    };
  });
  responsive.push({ width, height, ...metrics });
}

const fullPage = [];
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
  const png = await page.screenshot({ fullPage: true, animations: "disabled", type: "png" });
  const file = "comparatif-full-" + width + ".webp";
  await sharp(png).webp({ quality: 74, effort: 6 }).toFile(resolve(out, file));
  const metadata = await sharp(resolve(out, file)).metadata();
  fullPage.push({ file, pixelWidth: metadata.width, pixelHeight: metadata.height, bytes: (await stat(resolve(out, file))).size });
}

const contactSheets = [];
for (const spec of [
  { file: "heroes-desktop-comparatif.webp", kind: "hero", width: 1440, cellWidth: 720 },
  { file: "heroes-mobile-comparatif.webp", kind: "hero", width: 390, cellWidth: 390 },
  { file: "marchand-desktop-comparatif.webp", kind: "merchant", width: 1440, cellWidth: 720 },
  { file: "marchand-mobile-comparatif.webp", kind: "merchant", width: 390, cellWidth: 390 },
]) {
  const items = [];
  for (const direction of directions) {
    const sourceFile = resolve(out, direction + "-" + spec.kind + "-" + spec.width + ".webp");
    const inputMeta = await sharp(sourceFile).metadata();
    const scale = spec.cellWidth / inputMeta.width;
    const resizedHeight = Math.round(inputMeta.height * scale);
    const image = await sharp(sourceFile).resize({ width: spec.cellWidth }).toBuffer();
    const label = direction.toUpperCase() + " · " + spec.kind + " · " + spec.width + " px";
    const labelSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + spec.cellWidth + '" height="38">' +
      '<rect width="100%" height="100%" fill="#302039"/>' +
      '<text x="16" y="25" fill="#fffaf3" font-family="Arial,sans-serif" font-size="15" font-weight="700">' +
      label + "</text></svg>",
    );
    items.push({ image, labelSvg, resizedHeight, label });
  }
  const gap = 14;
  const barHeight = 38;
  const maxImageHeight = Math.max(...items.map((item) => item.resizedHeight));
  const cellHeight = barHeight + maxImageHeight;
  const canvasWidth = spec.cellWidth * 2 + gap;
  const canvasHeight = cellHeight * 2 + gap;
  const layers = [];
  for (let index = 0; index < items.length; index += 1) {
    const x = (index % 2) * (spec.cellWidth + gap);
    const y = Math.floor(index / 2) * (cellHeight + gap);
    layers.push({ input: items[index].labelSvg, left: x, top: y });
    layers.push({ input: items[index].image, left: x, top: y + barHeight });
  }
  const file = spec.file;
  const target = resolve(out, file);
  await sharp({
    create: {
      width: canvasWidth,
      height: canvasHeight,
      channels: 3,
      background: "#f5f0f6",
    },
  }).composite(layers).webp({ quality: 82, effort: 5 }).toFile(target);
  const metadata = await sharp(target).metadata();
  contactSheets.push({ file, pixelWidth: metadata.width, pixelHeight: metadata.height, bytes: (await stat(target)).size });
}

await browser.close();
const report = {
  capturedAt: new Date().toISOString(),
  source: "comparatif.html",
  pageErrors,
  captures,
  responsive,
  fullPage,
  contactSheets,
};
await writeFile(resolve(out, "render-manifest.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
