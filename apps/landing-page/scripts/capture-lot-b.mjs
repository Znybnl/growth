import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 1) {
  args.set(process.argv[index], process.argv[index + 1]);
  index += 1;
}

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const url = args.get("--url") ?? "http://127.0.0.1:3200/";
const outputDirectory = resolve(repoDirectory, args.get("--out") ?? "docs/design/homepage-redesign/creative-editorial/2026-12-12/lot-b/captures");
const viewports = [
  [1920, 1080],
  [1440, 900],
  [1280, 720],
  [1280, 600],
  [1152, 900],
  [1024, 900],
  [768, 1024],
  [390, 844],
  [320, 844],
];
const origin = new URL(url).origin;
const failures = [];
const captures = [];
const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repoDirectory, encoding: "utf8" }).trim();
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  for (const [width, height] of viewports) {
    const name = `${width}x${height}`;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on("pageerror", (error) => failures.push(`${name}: ${error.message}`));
    await context.addCookies([{
      name: "okado_analytics_consent",
      value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })),
      url,
    }]);
    await page.route("**/*", (route) => {
      const requestUrl = new URL(route.request().url());
      const analytics = /posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights");
      return requestUrl.origin !== origin || analytics ? route.abort() : route.continue();
    });
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "main#contenu > section { content-visibility: visible !important; contain-intrinsic-size: auto !important; } .skip-link, .skip-to-content, nextjs-portal { display: none !important; }" });

    const manropeLoaded = await page.evaluate(() => document.fonts.check('700 16px "Manrope"'));
    if (!manropeLoaded) failures.push(`${name}: police Manrope indisponible.`);
    const sectionImageResults = await page.locator("#modeles img, #suivi img").evaluateAll(async (images) => {
      const sectionImages = Array.from(images);
      sectionImages.forEach((image) => { image.loading = "eager"; });
      await Promise.all(sectionImages.map((image) => image.decode().catch(() => undefined)));
      return sectionImages.map((image) => ({ complete: image.complete, width: image.naturalWidth, source: image.currentSrc }));
    });
    const brokenSectionImages = sectionImageResults.filter((image) => !image.complete || image.width === 0);
    if (brokenSectionImages.length) failures.push(`${name}: images des sections indisponibles (${brokenSectionImages.map((image) => image.source).join(", ")}).`);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (overflow) failures.push(`${name}: débordement horizontal du document.`);

    const folder = resolve(outputDirectory, name);
    await mkdir(folder, { recursive: true });
    const writeWebp = async (fileName, buffer) => {
      const path = resolve(folder, `${fileName}.webp`);
      await sharp(buffer).webp({ quality: 90, effort: 6 }).toFile(path);
      return path;
    };
    const writeFullPage = async (buffer) => {
      const { height: imageHeight = 0 } = await sharp(buffer).metadata();
      const extension = imageHeight > 16_383 ? "png" : "webp";
      const path = resolve(folder, `full-page.${extension}`);
      const image = sharp(buffer);
      if (extension === "png") await image.png({ compressionLevel: 9 }).toFile(path);
      else await image.webp({ quality: 90, effort: 6 }).toFile(path);
      return path;
    };

    await writeWebp("viewport", await page.screenshot({ animations: "disabled", fullPage: false }));
    if ([1440, 768, 390, 320].includes(width)) {
      await page.locator("main#contenu > section").evaluateAll(async (sections) => {
        for (const section of sections) {
          section.scrollIntoView({ block: "start" });
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        }
        window.scrollTo(0, 0);
        const images = [...document.images];
        images.forEach((image) => { image.loading = "eager"; });
        await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
      });
      await writeFullPage(await page.screenshot({ animations: "disabled", fullPage: true }));
    }

    for (const [selector, fileName] of [["#modeles", "modeles"], ["#suivi", "merchant"]]) {
      const section = page.locator(selector);
      if (!(await section.count())) throw new Error(`Section ${selector} absente à ${name}.`);
      await section.scrollIntoViewIfNeeded();
      await section.locator("img").evaluateAll(async (images) => {
        const visible = images.filter((image) => {
          const rect = image.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && rect.left < window.innerWidth && rect.right > 0;
        });
        visible.forEach((image) => { image.loading = "eager"; });
        await Promise.all(visible.map((image) => image.decode().catch(() => undefined)));
      });
      await page.addStyleTag({ content: "header.sticky { visibility: hidden !important; }" });
      await page.evaluate(() => {
        const cookieControl = [...document.querySelectorAll("button, [role='button'], a")]
          .find((element) => element.textContent?.trim().toLocaleLowerCase("fr") === "gérer les cookies");
        cookieControl?.style.setProperty("visibility", "hidden", "important");
      });
      await writeWebp(fileName, await section.screenshot({ animations: "disabled", caret: "hide" }));
    }

    captures.push({ viewport: name, directory: name, manropeLoaded, sectionImages: sectionImageResults.length, brokenSectionImages: brokenSectionImages.length, horizontalOverflow: overflow });
    await context.close();
  }
} finally {
  await browser.close();
}

const manifest = { url, commit, capturedAt: new Date().toISOString(), viewports: captures };
await writeFile(resolve(outputDirectory, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
if (failures.length) throw new Error(`Échecs de capture :\n${failures.join("\n")}`);
console.log(`Captures lot B générées pour ${captures.length} formats (${commit}).`);
