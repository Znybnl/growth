import sharp from "sharp";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const mockup = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const screenshots = resolve(mockup, "screenshots");
const types = { ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname).replace(/^\/+/, "");
  const filename = resolve(mockup, pathname || "index.html");
  if (filename !== mockup && !filename.startsWith(`${mockup}${sep}`)) return response.writeHead(403).end();
  try {
    response.writeHead(200, { "content-type": types[extname(filename).toLowerCase()] ?? "application/octet-stream", "x-content-type-options": "nosniff" });
    response.end(await readFile(filename));
  } catch {
    response.writeHead(404).end();
  }
});

await mkdir(resolve(screenshots, "full"), { recursive: true });
await mkdir(resolve(screenshots, "sections"), { recursive: true });
await mkdir(resolve(screenshots, "states"), { recursive: true });
await new Promise((resolveListen, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolveListen); });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
const errors = [];
const captures = { full: [], sections: [], states: [] };
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("requestfailed", (request) => errors.push(`requestfailed: ${request.url()} · ${request.failure()?.errorText}`));

async function prepareImages() {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = [...document.images];
    for (const image of images) image.loading = "eager";
    await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
  });
}

async function save(path, capture) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    document.documentElement.classList.add("screenshot-capture");
  });
  await page.evaluate(() => new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
  const png = await capture.screenshot({ animations: "disabled", type: "png", timeout: 60000 });
  await page.evaluate(() => document.documentElement.classList.remove("screenshot-capture"));
  const source = await sharp(png).metadata();
  const isLong = path.startsWith("full/page-") && source.height > 16383;
  const output = isLong ? path.replace(/\.webp$/, ".jpg") : path;
  const destination = resolve(screenshots, output);
  if (!isLong && path.startsWith("full/page-")) await rm(resolve(screenshots, path.replace(/\.webp$/, ".jpg")), { force: true });
  if (isLong) {
    await rm(resolve(screenshots, path), { force: true });
    await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(destination);
  }
  else await sharp(png).webp({ quality: 87, effort: 6 }).toFile(destination);
  const metadata = await sharp(destination).metadata();
  return { file: output.replaceAll("\\", "/"), width: metadata.width, height: metadata.height, format: metadata.format, bytes: (await stat(destination)).size };
}

try {
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await prepareImages();
  const widths = [1440, 768, 390, 320];
  for (const width of widths) {
    const viewport = { width, height: width <= 390 ? 844 : 1000 };
    await page.setViewportSize(viewport);
    await page.evaluate(() => window.scrollTo(0, 0));
    await prepareImages();
    const full = await save(`full/page-${width}.webp`, page.locator("body"));
    captures.full.push(full);
    if (width === 1440 || width === 390) {
      for (const section of ["gallery", "merchant"]) {
        captures.sections.push(await save(`sections/${section}-${width}.webp`, page.locator(`[data-section="${section}"]`)));
      }
    }
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await prepareImages();
  for (const filter of ["wheel", "scratch"]) {
    await page.locator(`[data-filter="${filter}"]`).click();
    captures.states.push(await save(`states/gallery-${filter === "wheel" ? "wheels" : "scratch"}-1440.webp`, page.locator("#modeles")));
  }
  await page.locator('[data-filter="all"]').click();
  for (const sector of ["beauty", "travel"]) {
    await page.locator("[data-sector-filter]").selectOption(sector);
    captures.states.push(await save(`states/gallery-${sector}-1440.webp`, page.locator("#modeles")));
  }

  const manifest = { capturedAt: new Date().toISOString(), source: "Prototype statique mockup-complete/index.html", note: "Captures visuelles statiques, sans exécuter les contrôles de recette ni analyser l’accessibilité.", widths, captures, pageErrors: errors };
  await writeFile(resolve(screenshots, "capture-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify({ full: captures.full.length, sections: captures.sections.length, states: captures.states.length, errors }, null, 2)}\n`);
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
