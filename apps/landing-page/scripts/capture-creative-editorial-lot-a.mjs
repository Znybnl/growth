import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const url = process.env.OKADO_CAPTURE_URL ?? "http://127.0.0.1:3200/";
const outputDirectory = resolve(repoDirectory, process.env.OKADO_CAPTURE_DIR ?? "docs/design/homepage-redesign/creative-editorial/2026-12-12/captures/candidate");
const viewportMatrix = [[1920, 1080], [1440, 900], [1280, 720], [1280, 600], [1152, 900], [1024, 900], [768, 1024], [390, 844], [320, 844]];
const sectionViewports = [[1440, 900], [768, 1024], [390, 844], [320, 844]];
const failures = [];

await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ headless: true });

async function saveScreenshot(page, locator, name, fullPage = false) {
  const png = locator
    ? await locator.screenshot({ style: "[data-site-header], .okado-cookie-trigger { display: none !important; }", animations: "disabled", caret: "hide", timeout: 30000 })
    : await page.screenshot({ fullPage, style: fullPage ? "main#contenu > section { content-visibility: visible !important; } .okado-cookie-trigger { display: none !important; }" : undefined, animations: "disabled", caret: "hide", timeout: 45000 });
  await sharp(png).webp({ quality: 82, effort: 5 }).toFile(resolve(outputDirectory, `${name}.webp`));
}

try {
  for (const [width, height] of viewportMatrix) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", error => failures.push(`${width}x${height}: ${error.message}`));
    page.on("request", request => {
      const requestUrl = new URL(request.url());
      if (request.method() !== "GET" && request.method() !== "HEAD") failures.push(`${width}x${height}: unexpected ${request.method()} ${requestUrl.origin}${requestUrl.pathname}`);
    });
    await page.route(/https:\/\/[^/]*(posthog\.com|vercel-insights\.com)\//, route => route.abort());
    await context.addCookies([{
      name: "okado_analytics_consent",
      value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })),
      url,
    }]);
    await page.goto(url, { waitUntil: "load", timeout: 45000 });
    await page.evaluate(() => document.fonts.ready);
    const assets = await page.evaluate(async () => {
      const images = [...document.images].filter(image => {
        const source = image.currentSrc || image.src;
        return source && new URL(source, document.baseURI).origin === location.origin;
      });
      images.forEach(image => { image.loading = "eager"; });
      await Promise.all(images.map(image => image.decode().catch(() => undefined)));
      return {
        brokenImages: images.filter(image => !image.complete || image.naturalWidth === 0).map(image => image.currentSrc),
        failedFonts: [...document.fonts].filter(font => font.status === "error").map(font => font.family),
        documentWidth: document.documentElement.scrollWidth,
      };
    });
    if (assets.brokenImages.length) failures.push(`${width}x${height}: broken images ${assets.brokenImages.join(", ")}`);
    if (assets.failedFonts.length) failures.push(`${width}x${height}: failed fonts ${assets.failedFonts.join(", ")}`);
    if (assets.documentWidth > width) failures.push(`${width}x${height}: horizontal overflow to ${assets.documentWidth}px`);

    await saveScreenshot(page, page.locator("#demo"), `demo-${width}x${height}`);
    if (sectionViewports.some(([sectionWidth]) => sectionWidth === width)) {
      await saveScreenshot(page, page.locator("#benefices"), `benefices-${width}x${height}`);
      await saveScreenshot(page, page.locator("#fonctionnement"), `fonctionnement-${width}x${height}`);
    }
    if (width === 1440 || width === 390) {
      await saveScreenshot(page, page.locator("#hero"), `hero-${width}x${height}`);
      await page.evaluate(() => {
        const hero = document.querySelector("#hero");
        if (!hero) throw new Error("Hero section not found for transition capture");
        const top = hero.getBoundingClientRect().bottom + window.scrollY - 240;
        window.scrollTo(0, Math.max(0, top));
      });
      await page.screenshot({ path: resolve(outputDirectory, `transition-hero-demo-${width}x${height}.png`), animations: "disabled", caret: "hide" });
      if (width === 1440) {
        await page.evaluate(async () => {
          for (const section of document.querySelectorAll("main#contenu > section")) {
            section.scrollIntoView({ block: "start" });
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          }
          window.scrollTo(0, 0);
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        await saveScreenshot(page, null, "full-page-1440x900", true);
      }
    }
    await context.close();
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.on("pageerror", error => failures.push(`demo states: ${error.message}`));
  await page.route(/https:\/\/[^/]*(posthog\.com|vercel-insights\.com)\//, route => route.abort());
  await context.addCookies([{
    name: "okado_analytics_consent",
    value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })),
    url,
  }]);
  await page.goto(url, { waitUntil: "load", timeout: 45000 });
  const demo = page.locator("#demo");
  await saveScreenshot(page, demo.getByTestId("demo-phone"), "demo-state-restaurant-wheel-initial");
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await demo.getByRole("button", { name: "Jouer maintenant" }).click();
  await demo.getByRole("heading", { name: /Félicitations/ }).waitFor({ state: "visible", timeout: 20000 });
  await saveScreenshot(page, demo.getByTestId("demo-phone"), "demo-state-restaurant-wheel-gain");
  await demo.getByLabel("E-mail de démonstration").fill("preview@example.test");
  await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
  await demo.getByRole("button", { name: "Voir l’e-mail" }).click();
  await saveScreenshot(page, demo.getByTestId("demo-phone"), "demo-state-restaurant-wheel-email");
  await saveScreenshot(page, demo.getByRole("link", { name: /Créer un jeu comme celui-ci/ }), "demo-state-signup-cta");

  await page.goto(`${url.replace(/\/$/, "")}/#demo-retail`);
  const retailDemo = page.locator("#demo");
  await retailDemo.getByRole("button", { name: "Jouer", exact: true }).click();
  await retailDemo.getByRole("button", { name: "Jouer maintenant" }).click();
  await saveScreenshot(page, retailDemo.getByTestId("demo-phone"), "demo-state-retail-scratch-play");
  await retailDemo.getByRole("button", { name: "Révéler le ticket" }).click();
  await retailDemo.getByRole("heading", { name: /Félicitations/ }).waitFor({ state: "visible", timeout: 20000 });
  await saveScreenshot(page, retailDemo.getByTestId("demo-phone"), "demo-state-retail-scratch-gain");
  await retailDemo.getByLabel("E-mail de démonstration").fill("preview@example.test");
  await retailDemo.getByRole("button", { name: "Recevoir mon gain" }).click();
  await retailDemo.getByRole("button", { name: "Voir l’e-mail" }).click();
  await saveScreenshot(page, retailDemo.getByTestId("demo-phone"), "demo-state-retail-scratch-email");
  await context.close();
} finally {
  await browser.close();
}

await writeFile(resolve(outputDirectory, "capture-manifest.json"), JSON.stringify({ url, viewports: viewportMatrix.map(([width, height]) => ({ width, height })), sectionViewports, createdAt: new Date().toISOString() }, null, 2));
if (failures.length) throw new Error(`Capture failures:\n${failures.join("\n")}`);
console.log(`Captured Creative Editorial lot A screens to ${outputDirectory}`);
