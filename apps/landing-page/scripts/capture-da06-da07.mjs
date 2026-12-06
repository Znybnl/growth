import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 1) {
  if (process.argv[index] === "--mockup") args.set("--mockup", true);
  else {
    args.set(process.argv[index], process.argv[index + 1]);
    index += 1;
  }
}

const isMockup = args.has("--mockup");
const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const url = isMockup
  ? pathToFileURL(resolve(repoDirectory, "docs/design/homepage-redesign/d-plus/mockup-complete/index.html")).href
  : (args.get("--url") ?? "http://127.0.0.1:3200/");
const shareUrl = args.get("--share-url");
const origin = isMockup ? null : new URL(url).origin;
const outputDirectory = resolve(repoDirectory, args.get("--out") ?? "docs/design/homepage-redesign/da-06-07/captures/local");
const failures = [];
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  for (const [width, height] of [[1440, 900], [1280, 720], [768, 900], [390, 844], [320, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on("pageerror", error => failures.push(`${width}px: ${error.message}`));

    if (!isMockup) {
      await context.addCookies([{
        name: "okado_analytics_consent",
        value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })),
        url,
      }]);
      await page.route("**/*", route => {
        const requestUrl = new URL(route.request().url());
        const analytics = /posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights");
        return requestUrl.origin !== origin || analytics ? route.abort() : route.continue();
      });
      if (shareUrl) await page.goto(shareUrl, { waitUntil: "domcontentloaded" });
    }

    await page.goto(url, { waitUntil: "load" });
    const appState = await page.evaluate(() => ({
      origin: location.origin,
      hasSiteHeader: document.querySelector("[data-site-header]") !== null,
      title: document.title,
    }));
    if (!isMockup && (appState.origin !== origin || !appState.hasSiteHeader)) {
      throw new Error(`Expected the app at ${origin}; got ${appState.origin}, app-header=${appState.hasSiteHeader} (${appState.title}).`);
    }
    await page.evaluate(() => document.fonts.ready);
    const failedFonts = await page.evaluate(() => [...document.fonts].filter(font => font.status === "error").map(font => font.family));
    if (failedFonts.length) throw new Error(`${width}px fonts unavailable: ${failedFonts.join(", ")}`);
    const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (horizontalOverflow) throw new Error(`${width}px has unintended horizontal overflow (${await page.evaluate(() => document.documentElement.scrollWidth)}px).`);
    const missingImages = await page.evaluate(async () => {
      const images = [...document.images].filter(image => {
        const source = image.currentSrc || image.getAttribute("src") || image.getAttribute("srcset");
        return Boolean(source?.trim() && new URL(source, document.baseURI).origin === location.origin);
      });
      images.forEach(image => { image.loading = "eager"; });
      await Promise.all(images.map(image => image.decode().catch(() => undefined)));
      return images.filter(image => !image.complete || image.naturalWidth === 0).map(image => image.currentSrc || image.src);
    });
    if (missingImages.length) throw new Error(`${width}px images unavailable: ${missingImages.join(", ")}`);

    await page.addStyleTag({ content: ".skip-link, .skip-to-content { display: none !important; }" });
    await page.evaluate(async () => {
      for (const section of document.querySelectorAll("main#contenu > section")) {
        section.scrollIntoView({ block: "start" });
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      window.scrollTo(0, 0);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await page.addStyleTag({
      content: "main#contenu > section { content-visibility: visible !important; contain-intrinsic-block-size: auto !important; }",
    });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.screenshot({ path: resolve(outputDirectory, `full-page-${width}.png`), fullPage: true, animations: "disabled" });
    await page.addStyleTag({ content: "header.sticky, [data-site-header], .site-header { display: none !important; }" });

    const sections = isMockup
      ? [["[data-section='demo']", "demo"], ["[data-section='gallery']", "modeles"], ["[data-section='merchant']", "merchant"], ["[data-section='rewards']", "rewards"]]
      : [["#demo", "demo"], ["#modeles", "modeles"], ["#suivi", "merchant"], ["#fonctionnalites", "rewards"], ["#cas-usage", "sectors"], ["#tarifs", "pricing"]];
    for (const [selector, fileName] of sections) {
      const section = page.locator(selector);
      if (!(await section.count())) throw new Error(`Missing ${selector} at ${width}px on ${url}`);
      await section.scrollIntoViewIfNeeded();
      await section.screenshot({
        path: resolve(outputDirectory, `${fileName}-${width}x${height}.png`),
        animations: "disabled",
        caret: "hide",
      });
    }
    if (!isMockup) {
      await page.goto(new URL("/?country=CA#tarifs", url).href, { waitUntil: "load" });
      await page.addStyleTag({ content: "header.sticky, [data-site-header], .site-header { display: none !important; }" });
      const localizedPricing = page.locator("#tarifs");
      await localizedPricing.scrollIntoViewIfNeeded();
      await localizedPricing.screenshot({
        path: resolve(outputDirectory, `pricing-ca-${width}x${height}.png`),
        animations: "disabled",
        caret: "hide",
      });
    }
    await context.close();
  }
} finally {
  await browser.close();
}

if (failures.length) throw new Error(`Browser errors:\n${failures.join("\n")}`);
console.log(`Captured homepage sections and full-page snapshots at five widths to ${outputDirectory}`);
