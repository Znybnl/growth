import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 1) {
  if (process.argv[index] === "--mockup") {
    args.set("--mockup", true);
  } else {
    args.set(process.argv[index], process.argv[index + 1]);
    index += 1;
  }
}

const outputDirectory = resolve(args.get("--out") ?? "docs/design/homepage-redesign/da-04-05/captures/local");
const isMockup = args.has("--mockup");
const url = isMockup
  ? pathToFileURL(resolve("docs/design/homepage-redesign/d-plus/mockup-complete/index.html")).href
  : (args.get("--url") ?? "http://127.0.0.1:3200/");
const sourceOrigin = isMockup ? null : new URL(url).origin;
const browser = await chromium.launch({ headless: true });
const failures = [];
await mkdir(outputDirectory, { recursive: true });

try {
  for (const [width, height] of [[1440, 900], [1280, 720], [768, 900], [390, 844], [320, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.on("pageerror", error => failures.push(`${width}px: ${error.message}`));
    if (!isMockup) {
      await page.context().addCookies([{
        name: "okado_analytics_consent",
        value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })),
        url,
      }]);
      await page.route("**/*", route => {
        const requestUrl = new URL(route.request().url());
        const analyticsRequest = /posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights");
        return requestUrl.origin !== sourceOrigin || analyticsRequest ? route.abort() : route.continue();
      });
    }
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const suffix = `${width}x${height}`;

    if (width === 1440 || width === 1280 || width === 390) {
      const missingImages = await page.evaluate(async ({ fullPage }) => {
        const images = [...document.images].filter(image => {
          if (fullPage) return true;
          const bounds = image.getBoundingClientRect();
          return bounds.bottom > 0 && bounds.top < window.innerHeight;
        });
        images.forEach(image => { image.loading = "eager"; });
        await Promise.all(images.map(image => image.decode().catch(() => undefined)));
        return images.filter(image => !image.complete || image.naturalWidth === 0).map(image => image.currentSrc || image.src);
      }, { fullPage: width === 1440 || width === 390 });
      if (missingImages.length) {
        throw new Error(`${width}px screenshot has unloaded images: ${missingImages.join(", ")}`);
      }
    }

    await page.addStyleTag({ content: ".skip-link, .skip-to-content { display: none !important; }" });
    if (width === 1280) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: resolve(outputDirectory, `viewport-${suffix}.png`), animations: "disabled" });
    }
    if (width === 1440 || width === 390) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: resolve(outputDirectory, `full-page-${width}.png`), fullPage: true, animations: "disabled" });
    }
    await page.addStyleTag({ content: "[data-site-header], .site-header { display: none !important; }" });

    for (const [id, name] of [["benefices", "benefices"], ["fonctionnement", "etapes"]]) {
      const section = page.locator(`#${id}`);
      if (!(await section.count())) throw new Error(`Missing #${id} on ${url}`);
      await section.scrollIntoViewIfNeeded();
      await page.evaluate(async () => {
        const images = [...document.querySelectorAll("#benefices img, #fonctionnement img")];
        images.forEach(image => { image.loading = "eager"; });
        await Promise.all(images.map(image => image.decode().catch(() => undefined)));
      });
      await section.screenshot({
        path: resolve(outputDirectory, `${name}-${suffix}.png`),
        animations: "disabled",
        caret: "hide",
      });
    }
    await page.close();
  }
} finally {
  await browser.close();
}

if (failures.length) {
  throw new Error(`Browser errors:\n${failures.join("\n")}`);
}

const reportedSource = isMockup ? "approved mockup" : new URL(url).origin;
console.log(`Captured ${reportedSource} to ${outputDirectory}`);
