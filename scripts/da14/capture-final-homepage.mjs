import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 1) {
  if (process.argv[index].startsWith("--")) args.set(process.argv[index], process.argv[index + 1]);
}

const url = args.get("--url") ?? "http://127.0.0.1:3200/";
const outputDirectory = resolve(args.get("--out") ?? "docs/design/homepage-redesign/creative-editorial/final-receipt");
const minimumSections = Number(args.get("--min-sections") ?? 11);
const requireManrope = args.get("--require-manrope") !== "false";
const captureTransition = args.get("--capture-transition") !== "false";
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
const sectionWidths = new Set([1440, 768, 390]);
const sourceOrigin = new URL(url).origin;
const browser = await chromium.launch({ headless: true });
const failures = [];
const captures = [];
const commit = args.get("--source-sha") ?? execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();

await mkdir(outputDirectory, { recursive: true });

try {
  for (const [width, height] of viewports) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    await context.grantPermissions([]).catch(() => undefined);
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/*", route => {
      const requestUrl = new URL(route.request().url());
      const analytics = /(^|\.)posthog\.com$/i.test(requestUrl.hostname)
        || /(^|\.)i\.posthog\.com$/i.test(requestUrl.hostname)
        || requestUrl.pathname.startsWith("/_vercel/insights");
      return analytics ? route.abort() : route.continue();
    });

    await page.goto(url, { waitUntil: "load" });
    await page.getByRole("button", { name: "Gérer les cookies", exact: true }).click();
    await page.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();
    await page.locator("#okado-cookie-preferences").waitFor({ state: "hidden" });
    const choice = await context.cookies(sourceOrigin).then(cookies => {
      const cookie = cookies.find(({ name }) => name === "okado_analytics_consent");
      return cookie ? decodeURIComponent(cookie.value) : "";
    });
    if (!choice.includes('"choice":"rejected"')) throw new Error(`Le refus public n'a pas été enregistré à ${width}px.`);
    await page.getByRole("button", { name: "Gérer les cookies", exact: true }).waitFor({ state: "visible" });
    await page.evaluate(() => document.fonts.ready);
    // The production page defers offscreen section layout with content-visibility.
    // Disable that optimization only in this receipt browser so full-page captures
    // contain the rendered sections instead of their reserved placeholder heights.
    await page.addStyleTag({ content: "main.okado-dplus > section { content-visibility: visible !important; contain-intrinsic-size: none !important; }" });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    // Visit the complete document before capturing so native lazy images and
    // interactive section assets are actually requested and decoded.
    const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    const sweepStep = Math.max(420, Math.floor(height * 0.72));
    for (let y = 0; y < pageHeight; y += sweepStep) {
      await page.evaluate(scrollY => window.scrollTo(0, scrollY), y);
      await page.waitForTimeout(100);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(180);

    const sections = page.locator("main > section, main > [role='region'], footer");
    const sectionCount = await sections.count();
    if (sectionCount < minimumSections) throw new Error(`Seulement ${sectionCount} régions trouvées à ${width}px; minimum attendu ${minimumSections}.`);

    for (let index = 0; index < sectionCount; index += 1) {
      const section = sections.nth(index);
      await section.scrollIntoViewIfNeeded();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await section.locator("img").evaluateAll(async images => {
        const isVisible = image => {
          const bounds = image.getBoundingClientRect();
          const style = getComputedStyle(image);
          let left = Math.max(0, bounds.left);
          let right = Math.min(innerWidth, bounds.right);
          let top = Math.max(0, bounds.top);
          let bottom = Math.min(innerHeight, bounds.bottom);
          for (let parent = image.parentElement; parent && parent !== document.documentElement; parent = parent.parentElement) {
            const parentStyle = getComputedStyle(parent);
            const parentBounds = parent.getBoundingClientRect();
            if (parentStyle.overflowX !== "visible") {
              left = Math.max(left, parentBounds.left);
              right = Math.min(right, parentBounds.right);
            }
            if (parentStyle.overflowY !== "visible") {
              top = Math.max(top, parentBounds.top);
              bottom = Math.min(bottom, parentBounds.bottom);
            }
          }
          return style.display !== "none" && style.visibility !== "hidden" && right > left && bottom > top;
        };
        const visible = images.filter(isVisible);
        await Promise.all(visible.map(image => new Promise(resolve => {
          if (image.complete) {
            resolve();
            return;
          }
          const finish = () => {
            clearTimeout(timeout);
            image.removeEventListener("load", finish);
            image.removeEventListener("error", finish);
            resolve();
          };
          const timeout = setTimeout(finish, 10_000);
          image.addEventListener("load", finish, { once: true });
          image.addEventListener("error", finish, { once: true });
        })));
      });
      const visibleImageFailures = await section.evaluate(element => [...element.querySelectorAll("img")]
        .filter(image => {
          const bounds = image.getBoundingClientRect();
          const style = getComputedStyle(image);
          let left = Math.max(0, bounds.left);
          let right = Math.min(innerWidth, bounds.right);
          let top = Math.max(0, bounds.top);
          let bottom = Math.min(innerHeight, bounds.bottom);
          for (let parent = image.parentElement; parent && parent !== document.documentElement; parent = parent.parentElement) {
            const parentStyle = getComputedStyle(parent);
            const parentBounds = parent.getBoundingClientRect();
            if (parentStyle.overflowX !== "visible") {
              left = Math.max(left, parentBounds.left);
              right = Math.min(right, parentBounds.right);
            }
            if (parentStyle.overflowY !== "visible") {
              top = Math.max(top, parentBounds.top);
              bottom = Math.min(bottom, parentBounds.bottom);
            }
          }
          return style.display !== "none" && style.visibility !== "hidden" && right > left && bottom > top;
        })
        .filter(image => !image.complete || image.naturalWidth === 0)
        .map(image => image.currentSrc || image.src));
      if (visibleImageFailures.length) failures.push(`${width}px : images visibles non chargées ${visibleImageFailures.join(", ")}`);
      if (sectionWidths.has(width)) {
        const label = await section.evaluate((element, ordinal) => {
          const heading = element.querySelector("h1, h2, h3");
          return element.id || element.getAttribute("aria-label") || heading?.textContent?.trim() || `section-${ordinal + 1}`;
        }, index);
        const name = slugify(label);
        const target = resolve(outputDirectory, "sections", `${width}x${height}`, `${String(index + 1).padStart(2, "0")}-${name}.webp`);
        await mkdir(resolve(target, ".."), { recursive: true });
        await saveWebp(await section.screenshot({
          type: "png",
          animations: "disabled",
          caret: "hide",
          style: "header.sticky { visibility: hidden !important; }",
        }), target);
        captures.push({ type: "section", width, height, index: index + 1, name, path: target.slice(outputDirectory.length + 1) });
      }
    }

    const documentState = await page.evaluate(async () => {
      const images = [...document.images];
      const visibleImages = images.filter(image => {
        const bounds = image.getBoundingClientRect();
        const style = getComputedStyle(image);
        let left = Math.max(0, bounds.left);
        let right = Math.min(innerWidth, bounds.right);
        let top = Math.max(0, bounds.top);
        let bottom = Math.min(innerHeight, bounds.bottom);
        for (let parent = image.parentElement; parent && parent !== document.documentElement; parent = parent.parentElement) {
          const parentStyle = getComputedStyle(parent);
          const parentBounds = parent.getBoundingClientRect();
          if (parentStyle.overflowX !== "visible") {
            left = Math.max(left, parentBounds.left);
            right = Math.min(right, parentBounds.right);
          }
          if (parentStyle.overflowY !== "visible") {
            top = Math.max(top, parentBounds.top);
            bottom = Math.min(bottom, parentBounds.bottom);
          }
        }
        return style.display !== "none" && style.visibility !== "hidden" && right > left && bottom > top;
      });
      const failedImages = visibleImages.filter(image => !image.complete || image.naturalWidth === 0).map(image => image.currentSrc || image.src);
      return {
        scrollWidth: document.documentElement.scrollWidth,
        imageCount: images.length,
        failedImages,
        loadedFonts: [...document.fonts].filter(font => font.status === "loaded").map(font => font.family),
        heroImage: document.querySelector("#hero img")?.currentSrc ?? null,
        regions: document.querySelectorAll("main > section, main > [role='region'], footer").length,
      };
    });
    if (documentState.scrollWidth > width) failures.push(`${width}px : débordement horizontal ${documentState.scrollWidth}px`);
    if (documentState.failedImages.length) failures.push(`${width}px : images non chargées ${documentState.failedImages.join(", ")}`);
    if (requireManrope && !documentState.loadedFonts.some(family => family.toLowerCase().includes("manrope"))) failures.push(`${width}px : Manrope non chargée`);
    failures.push(...pageErrors.map(error => `${width}px : ${error}`));

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => document.fonts.ready);
    const fullPageBuffer = await page.screenshot({ type: "png", fullPage: true, animations: "disabled", caret: "hide" });
    const fullPageHeight = (await sharp(fullPageBuffer).metadata()).height ?? 0;
    // WebP cannot encode a page taller than 16,383 pixels. Preserve full
    // resolution for long screenshots by keeping those captures as PNG.
    const fullPageExtension = fullPageHeight > 16_383 ? "png" : "webp";
    const fullPagePath = resolve(outputDirectory, "full-page", `${width}x${height}.${fullPageExtension}`);
    await mkdir(resolve(fullPagePath, ".."), { recursive: true });
    await saveScreenshot(fullPageBuffer, fullPagePath);
    captures.push({ type: "full-page", width, height, path: fullPagePath.slice(outputDirectory.length + 1) });

    const viewportPath = resolve(outputDirectory, "viewport", `${width}x${height}.webp`);
    await saveWebp(await page.screenshot({ type: "png", animations: "disabled", caret: "hide" }), viewportPath);
    captures.push({ type: "viewport", width, height, path: viewportPath.slice(outputDirectory.length + 1) });

    if (captureTransition && width === 1440) {
      const transition = await page.evaluate(() => {
        const previous = document.querySelector("#fonctionnement");
        const gallery = document.querySelector("#modeles");
        const merchant = document.querySelector("#fonctionnalites");
        if (!previous || !gallery || !merchant) return null;
        const start = Math.max(0, Math.round(previous.getBoundingClientRect().top + scrollY));
        const end = Math.round(merchant.getBoundingClientRect().bottom + scrollY);
        return { start, end, width: document.documentElement.clientWidth };
      });
      if (!transition) {
        failures.push("1440px : impossible de calculer la capture de transition fonctionnement / galerie / espace marchand");
      } else {
        const transitionPath = resolve(outputDirectory, "transitions", "1440x-gallery-context.webp");
        const transitionBuffer = await sharp(fullPageBuffer)
          .extract({ left: 0, top: transition.start, width: transition.width, height: transition.end - transition.start })
          .png()
          .toBuffer();
        await saveWebp(transitionBuffer, transitionPath);
        captures.push({ type: "transition", width: 1440, sections: ["fonctionnement", "modeles", "fonctionnalites"], path: transitionPath.slice(outputDirectory.length + 1) });
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}

const manifest = {
  createdAt: new Date().toISOString(),
  commit,
  source: url,
  consent: "Rejected through the public cookie preferences UI. The visible settings launcher was kept in all screenshots.",
  analytics: "PostHog and Vercel Analytics network endpoints were locally blocked for this visual capture only; consent tests verify the product behavior separately.",
  viewportMatrix: viewports.map(([width, height]) => ({ width, height })),
  sectionViewports: [...sectionWidths],
  captureCount: captures.length,
  captures,
  failures,
};
await writeFile(resolve(outputDirectory, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
if (failures.length) throw new Error(`Capture validation failed:\n${failures.join("\n")}`);
console.log(`Captured ${captures.length} screenshots from ${commit} to ${outputDirectory}`);

async function saveWebp(buffer, path) {
  await mkdir(resolve(path, ".."), { recursive: true });
  await sharp(buffer).webp({ quality: 88, effort: 5 }).toFile(path);
}

async function saveScreenshot(buffer, path) {
  if (path.endsWith(".png")) {
    await sharp(buffer).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(path);
    return;
  }
  await saveWebp(buffer, path);
}

function slugify(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "section";
}
