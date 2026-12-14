import { chromium } from "@playwright/test";
import { access, mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const repositoryCommit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
const appCommit = process.env.CAPTURE_APP_COMMIT ?? repositoryCommit;
const label = process.env.CAPTURE_SET ?? `preview-${appCommit.slice(0, 7)}`;
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3200";
const publicBaseURL = baseURL.split("?")[0];
const captureRoot = process.env.CAPTURE_ROOT ?? path.resolve(root, "docs/design/homepage-redesign/lot-g-final/captures");
const outputDir = path.resolve(captureRoot, label);
const viewports = (process.env.CAPTURE_VIEWPORTS ?? "1920x1080,1440x900,1280x720,1280x600,1024x900,768x1024,390x844,320x844")
  .split(",")
  .map(value => {
    const [width, height] = value.split("x").map(Number);
    if (!width || !height) throw new Error(`Viewport invalide : ${value}; format attendu largeurxhauteur.`);
    return { width, height };
  });
const errors = [];
const consentOnly = process.env.CAPTURE_CONSENT_ONLY === "true";

try {
  await access(outputDir);
  throw new Error(`Le dossier de capture existe déjà; choisissez un nouveau CAPTURE_SET : ${outputDir}`);
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const results = [];

async function newPage(width, height, { dismissConsent = true } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: "reduce",
  });
  await context.route(/(posthog\.com|vercel-insights\.com|va\.vercel-scripts\.com)/i, route => route.abort());
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  const response = await page.goto(baseURL, { waitUntil: "load" });
  if (response?.status() !== 200) throw new Error(`La page d’accueil a répondu ${response?.status() ?? "sans réponse"} à ${baseURL}`);
  await page.waitForTimeout(300);

  const consentPanel = page.locator("#okado-cookie-preferences");
  if (dismissConsent && await consentPanel.isVisible().catch(() => false)) {
    await consentPanel.getByRole("button", { name: "Refuser" }).click();
  }

  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.querySelectorAll("main img"), async image => {
      const element = image;
      element.loading = "eager";
      try { await element.decode(); } catch { /* failures are recorded below */ }
    }));
  });
  await page.evaluate(async () => {
    const sections = Array.from(document.querySelectorAll("main > *"));
    for (const section of sections) {
      section.scrollIntoView({ block: "start" });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  return { context, page, response };
}

async function scrollSectionBelowHeader(section) {
  await section.evaluate(element => {
    const header = document.querySelector("[data-site-header]");
    const offset = (header?.getBoundingClientRect().height ?? 0) + 12;
    const top = element.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  });
  await section.page().evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function captureConsent(choice, width) {
  const { context, page } = await newPage(width, 844, { dismissConsent: false });
  const panel = page.locator("#okado-cookie-preferences");
  if (!(await panel.isVisible().catch(() => false))) {
    const launcher = page.getByRole("button", { name: "Gérer les cookies" });
    if (!(await launcher.isVisible().catch(() => false))) {
      await context.close();
      results.push({ type: "consent", consent: choice, width, available: false, reason: "Le contrôle de gestion des cookies est absent." });
      return;
    }
    await launcher.click();
    await panel.waitFor({ state: "visible" });
  }
  await panel.getByRole("button", { name: choice }).click();
  await panel.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Gérer les cookies" }).click();
  await panel.waitFor({ state: "visible" });
  await page.screenshot({
    path: path.join(outputDir, `consent-${choice === "Accepter" ? "accepted" : "refused"}-${width}.jpg`),
    type: "jpeg",
    quality: 88,
    animations: "disabled",
  });
  results.push({ type: "consent", consent: choice, width, available: true, screenshot: `consent-${choice === "Accepter" ? "accepted" : "refused"}-${width}.jpg` });
  await context.close();
}

if (!consentOnly) for (const { width, height } of viewports) {
  const { context, page } = await newPage(width, height);
  const imageStatus = await page.locator("main img").evaluateAll(images => images.map(image => ({
    src: image.getAttribute("src"),
    loaded: (image).complete && (image).naturalWidth > 0,
  })));
  const failedImages = imageStatus.filter(image => !image.loaded);
  if (failedImages.length) throw new Error(`Images non chargées à ${width}px : ${JSON.stringify(failedImages)}`);
  const typography = await page.evaluate(() => {
    const heading = document.querySelector("#faq-title");
    const answer = document.querySelector("#faq summary");
    const display = heading ? getComputedStyle(heading) : null;
    const body = answer ? getComputedStyle(answer) : null;
    return {
      display: display?.fontFamily ?? null,
      body: body?.fontFamily ?? null,
      displayWeight: display?.fontWeight ?? null,
      bodyWeight: body?.fontWeight ?? null,
      fontStatus: document.fonts.status,
      loadedFaces: Array.from(document.fonts).filter(face => face.status === "loaded").map(face => face.family),
    };
  });
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  if (scrollWidth > width) throw new Error(`Débordement horizontal : ${scrollWidth}px à ${width}px`);

  const orbit = await page.request.get(new URL("/images/homepage/da-12/vis-38-orbite-prune.svg", baseURL).href);
  if (!orbit.ok()) throw new Error(`VIS-38 indisponible : HTTP ${orbit.status()}`);

  await page.addStyleTag({ content: "main > *, main > * * { content-visibility: visible !important; }" });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({
    path: path.join(outputDir, `full-${width}x${height}.jpg`),
    type: "jpeg",
    quality: 82,
    fullPage: true,
    animations: "disabled",
  });
  const faqSection = page.locator("#faq");
  await scrollSectionBelowHeader(faqSection);
  await page.screenshot({ path: path.join(outputDir, `faq-${width}x${height}.jpg`), type: "jpeg", quality: 90, animations: "disabled" });
  const finalCta = page.locator('section[aria-labelledby="final-cta-title"]');
  await scrollSectionBelowHeader(finalCta);
  await page.screenshot({ path: path.join(outputDir, `final-cta-${width}x${height}.jpg`), type: "jpeg", quality: 90, animations: "disabled" });
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await page.screenshot({ path: path.join(outputDir, `footer-${width}x${height}.jpg`), type: "jpeg", quality: 90, animations: "disabled" });

  if (width === 1280) {
    for (const [sectionName, section] of [["faq", faqSection], ["final-cta", finalCta], ["footer", page.locator("footer")]]) {
      await scrollSectionBelowHeader(section);
      await page.screenshot({
        path: path.join(outputDir, `${sectionName}-viewport-${width}x${height}.jpg`),
        type: "jpeg",
        quality: 90,
        animations: "disabled",
      });
    }
  }

  if ([1440, 768, 390, 320].includes(width)) {
    const sections = page.locator("main > section");
    for (let index = 0; index < await sections.count(); index++) {
      const section = sections.nth(index);
      const label = (await section.getAttribute("id")) ?? (await section.getAttribute("aria-labelledby")) ?? `chapter-${index + 1}`;
      const safeLabel = label.replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
      await scrollSectionBelowHeader(section);
      await page.waitForTimeout(100);
      await section.screenshot({
        path: path.join(outputDir, `section-${safeLabel}-${width}.jpg`),
        type: "jpeg",
        quality: 86,
        animations: "disabled",
      });
    }
  }

  if ([1440, 390, 320].includes(width)) {
    const faq = faqSection;
    for (const index of [3, 5, 9]) await faq.locator("details").nth(index).locator("summary").click();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: path.join(outputDir, `faq-open-${width}.jpg`),
      type: "jpeg",
      quality: 90,
      fullPage: true,
      animations: "disabled",
    });
    await scrollSectionBelowHeader(faq);
    const summaries = faq.locator("summary");
    await summaries.nth(1).focus();
    await page.keyboard.press("Shift+Tab");
    const keyboardFocusVisible = await summaries.first().evaluate(element =>
      element === document.activeElement && element.matches(":focus-visible"),
    );
    if (!keyboardFocusVisible) throw new Error(`Le focus clavier de la FAQ n'est pas visible à ${width}px`);
    await page.screenshot({
      path: path.join(outputDir, `faq-keyboard-focus-${width}.jpg`),
      type: "jpeg",
      quality: 90,
      animations: "disabled",
    });
  }

    results.push({ type: "viewport", width, height, status: 200, scrollWidth, typography, images: imageStatus, orbitStatus: orbit.status() });
  await context.close();
}

await captureConsent("Accepter", 390);
await captureConsent("Refuser", 320);
await browser.close();

if (errors.length) throw new Error(`Erreurs JavaScript : ${JSON.stringify(errors)}`);
await writeFile(path.join(outputDir, "manifest.json"), JSON.stringify({
  captureMode: consentOnly ? "consent-only" : "full-responsive",
  appCommit,
  repositoryCommit,
  baseURL: publicBaseURL,
  accessProtectedPreview: baseURL.includes("_vercel_share="),
  captureOverride: "Content-visibility forced visible for complete screenshot painting only; no application styles changed.",
  errors,
  results,
}, null, 2));
console.log(JSON.stringify({ outputDir, appCommit, repositoryCommit, captureMode: consentOnly ? "consent-only" : "full-responsive", viewports: results.filter(result => result.type === "viewport").map(({ width, height }) => `${width}x${height}`), consent: results.filter(result => result.type === "consent").map(({ consent, width, available }) => ({ consent, width, available })), errors }, null, 2));
