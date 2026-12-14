import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const captureRoot = resolve(here, "captures/2026-12-12");
await mkdir(captureRoot, { recursive: true });

const viewports = [
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];
const browser = await chromium.launch({ headless: true });
const manifest = {
  kind: "conception statique",
  sourceCommit: "7044ca6",
  generatedAt: new Date().toISOString(),
  browser: browser.version(),
  viewports: [],
};

try {
  for (const option of ["option-a", "option-b"]) {
    for (const viewport of viewports) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(pathToFileURL(join(here, `${option}.html`)).href, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const audit = await page.evaluate(() => ({
        title: document.title,
        fontLoaded: document.fonts.check("16px Manrope"),
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        images: [...document.images].map((image) => ({
          src: new URL(image.currentSrc || image.src).pathname,
          complete: image.complete,
          width: image.naturalWidth,
          height: image.naturalHeight,
        })),
      }));

      if (audit.documentWidth > viewport.width + 1) {
        throw new Error(`${option} ${viewport.width}: overflow ${audit.documentWidth}px`);
      }
      const broken = audit.images.filter((image) => !image.complete || image.width === 0);
      if (broken.length) throw new Error(`${option} ${viewport.width}: ${broken.length} image(s) unavailable`);
      if (!audit.fontLoaded) throw new Error(`${option} ${viewport.width}: Manrope did not load`);
      if (errors.length) throw new Error(`${option} ${viewport.width}: ${errors.join("; ")}`);

      for (const section of ["modeles", "suivi"]) {
        const locator = page.locator(`#${section}`);
        const file = `${option}-${section}-${viewport.width}x${viewport.height}.webp`;
        const buffer = await locator.screenshot({ type: "png", animations: "disabled" });
        await sharp(buffer).webp({ quality: 91, effort: 5 }).toFile(join(captureRoot, file));
        const size = await sharp(join(captureRoot, file)).metadata();
        manifest.viewports.push({
          option,
          section,
          ...viewport,
          image: `captures/2026-12-12/${file}`,
          imageWidth: size.width,
          imageHeight: size.height,
          documentWidth: audit.documentWidth,
          manropeLoaded: audit.fontLoaded,
          imageCount: audit.images.length,
          brokenImages: 0,
        });
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}

await writeFile(join(captureRoot, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(JSON.stringify({ browser: manifest.browser, captures: manifest.viewports.length, results: manifest.viewports }, null, 2));
