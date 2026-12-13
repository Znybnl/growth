import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) args.set(process.argv[index], process.argv[index + 1]);
const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const url = args.get("--url") ?? "http://127.0.0.1:3200/";
const outputDirectory = resolve(repoDirectory, args.get("--out") ?? "docs/design/homepage-redesign/creative-editorial/lot-d/captures/candidate");
const viewports = [[1920,1080],[1440,900],[1280,720],[1280,600],[1152,900],[1024,900],[768,1024],[390,844],[320,844]];
const sectionViewports = new Set([1440,768,390,320]);
const origin = new URL(url).origin;
const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repoDirectory, encoding: "utf8" }).trim();
const failures = [];
const manifest = { commit, url, capturedAt: new Date().toISOString(), consent: "reject via UI", viewports: [] };
await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ headless: true });

async function saveWebp(page, locator, name, fullPage = false) {
  const screenshot = locator
    ? await locator.screenshot({ style: "[data-site-header], .okado-cookie-trigger { display: none !important; }", animations: "disabled", caret: "hide", timeout: 45000 })
    : await page.screenshot({ fullPage, style: fullPage ? "main#contenu > section { content-visibility: visible !important; contain-intrinsic-size: auto !important; } [data-site-header], .okado-cookie-trigger { display: none !important; }" : undefined, animations: "disabled", caret: "hide", timeout: 60000 });
  const metadata = await sharp(screenshot).metadata();
  const destination = resolve(outputDirectory, `${name}.${metadata.height > 16383 ? "png" : "webp"}`);
  if (metadata.height > 16383) await sharp(screenshot).png({ compressionLevel: 9 }).toFile(destination);
  else await sharp(screenshot).webp({ quality: 86, effort: 5 }).toFile(destination);
  return destination;
}

async function rejectConsent(page) {
  const preferences = page.locator("#okado-cookie-preferences");
  await preferences.waitFor({ state: "visible", timeout: 15000 });
  await preferences.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();
  await preferences.waitFor({ state: "hidden", timeout: 10000 });
  const choice = await page.evaluate(() => {
    const cookie = document.cookie.split("; ").find((value) => value.startsWith("okado_analytics_consent="));
    if (!cookie) return null;
    try { return JSON.parse(decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1)))?.choice ?? null; }
    catch { return null; }
  });
  if (choice !== "rejected") throw new Error("Le refus du consentement n’a pas été enregistré depuis l’interface.");
  await page.locator(".okado-cookie-trigger").evaluate((button) => { button.style.visibility = "hidden"; });
  return choice;
}

async function loadAndSettle(page, destination = url) {
  const response = await page.goto(destination, { waitUntil: "load", timeout: 45000 });
  if (response?.status() !== 200) throw new Error(`Accueil non disponible: HTTP ${response?.status() ?? "sans réponse"}`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator("img").evaluateAll(async (nodes) => {
    const images = nodes;
    images.forEach((image) => { image.loading = "eager"; });
    await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
  });
  await page.addStyleTag({ content: "main#contenu > section { content-visibility: visible !important; contain-intrinsic-size: auto !important; } [data-site-header] { display: none !important; }" });
  return response.status();
}

try {
  for (const [width, height] of viewports) {
    const viewport = `${width}x${height}`;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await context.newPage();
    const pageErrors = [];
    const analyticsRequests = [];
    const failedLocalResponses = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("request", (request) => {
      const requestUrl = new URL(request.url());
      if (/posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights")) analyticsRequests.push(requestUrl.href);
    });
    await page.route("**/*", (route) => {
      const requestUrl = new URL(route.request().url());
      if (/posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights")) return route.abort();
      return route.continue();
    });
    page.on("response", (response) => {
      const requestUrl = new URL(response.url());
      if (requestUrl.origin === origin && response.status() >= 400) failedLocalResponses.push(`${response.status()} ${requestUrl.pathname}`);
    });

    await loadAndSettle(page);
    const consent = await rejectConsent(page);
    const assets = await page.evaluate(() => {
      const localImages = [...document.images].filter((image) => new URL(image.currentSrc || image.src, document.baseURI).origin === location.origin);
      const faq = document.querySelector("#faq h2");
      const price = document.querySelector("#tarifs h2");
      const cta = document.querySelector("#final-cta-title");
      const footer = document.querySelector("footer");
      return {
        brokenImages: localImages.filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.currentSrc),
        failedFonts: [...document.fonts].filter((font) => font.status === "error").map((font) => font.family),
        documentWidth: document.documentElement.scrollWidth,
        fonts: {
          faq: faq ? getComputedStyle(faq).fontFamily : null,
          pricing: price ? getComputedStyle(price).fontFamily : null,
          cta: cta ? getComputedStyle(cta).fontFamily : null,
          footer: footer ? getComputedStyle(footer).fontFamily : null,
        },
        footerBackground: footer ? getComputedStyle(footer).backgroundColor : null,
        ctaDecoration: getComputedStyle(document.querySelector("[data-testid='final-cta-decoration']")).backgroundImage,
      };
    });
    if (assets.brokenImages.length) failures.push(`${viewport}: images non chargées: ${assets.brokenImages.join(", ")}`);
    if (assets.failedFonts.length) failures.push(`${viewport}: polices en erreur: ${assets.failedFonts.join(", ")}`);
    if (assets.documentWidth > width) failures.push(`${viewport}: débordement horizontal vers ${assets.documentWidth}px`);
    if (!assets.fonts.faq?.toLowerCase().includes("manrope") || !assets.fonts.pricing?.toLowerCase().includes("manrope") || !assets.fonts.cta?.toLowerCase().includes("manrope") || !assets.fonts.footer?.toLowerCase().includes("manrope")) failures.push(`${viewport}: une section du lot D ne calcule pas Manrope (${JSON.stringify(assets.fonts)}).`);
    if (assets.footerBackground !== "rgb(250, 247, 242)") failures.push(`${viewport}: fond du footer homepage inattendu (${assets.footerBackground}).`);
    if (!assets.ctaDecoration.includes("final-cta-editorial.svg")) failures.push(`${viewport}: SVG de décoration CTA introuvable (${assets.ctaDecoration}).`);

    await saveWebp(page, page.locator("#tarifs"), `${viewport}-pricing-france`);
    if (sectionViewports.has(width)) {
      await saveWebp(page, page.locator("#faq"), `${viewport}-faq-closed`);
      await page.locator("#faq details").first().locator("summary").click();
      await saveWebp(page, page.locator("#faq"), `${viewport}-faq-open`);
      await page.locator("#faq details").first().locator("summary").click();
      await saveWebp(page, page.locator("section[aria-labelledby='final-cta-title']"), `${viewport}-final-cta`);
      await saveWebp(page, page.locator("footer"), `${viewport}-footer`);
      await saveWebp(page, page.locator("#fonctionnalites"), `${viewport}-lot-c-rewards`);
      await saveWebp(page, page.locator("#cas-usage"), `${viewport}-lot-c-sectors`);
      const localVisibility = page.locator("[aria-labelledby='local-visibility-title']");
      if (await localVisibility.count()) await saveWebp(page, localVisibility, `${viewport}-lot-c-local-visibility`);
    }

    if (width === 1440 || width === 390) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await saveWebp(page, null, `${viewport}-full-page`, true);
      const pricingTop = await page.locator("#tarifs").evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
      await page.evaluate((position) => window.scrollTo(0, Math.max(0, position - Math.round(window.innerHeight * .42))), pricingTop);
      await saveWebp(page, null, `${viewport}-transition-local-visibility-to-pricing`);
    }

    if (width === 1440) {
      await loadAndSettle(page, `${url.replace(/\/$/, "")}/?country=CA`);
      await saveWebp(page, page.locator("#tarifs"), `${viewport}-pricing-canada`);
      const basket = page.getByRole("spinbutton", { name: "Panier moyen HT (€)" });
      const gift = page.getByRole("spinbutton", { name: "Coût du cadeau par achat supplémentaire (€)" });
      const rate = page.getByRole("spinbutton", { name: "Taux de marge (%)" });
      await basket.fill("350");
      await saveWebp(page, page.locator("#tarifs"), `${viewport}-simulator-range-capped`);
      await basket.fill("35");
      await gift.fill("21");
      await saveWebp(page, page.locator("#tarifs"), `${viewport}-simulator-no-positive-margin`);
      await gift.fill("4");
      await rate.fill("101");
      await saveWebp(page, page.locator("#tarifs"), `${viewport}-simulator-invalid-rate`);
    }

    const overflow = assets.documentWidth > width;
    if (pageErrors.length) failures.push(`${viewport}: erreur JavaScript: ${pageErrors.join("; ")}`);
    if (analyticsRequests.length) failures.push(`${viewport}: requête analytique après refus: ${analyticsRequests.join(", ")}`);
    if (failedLocalResponses.length) failures.push(`${viewport}: erreurs HTTP locales: ${failedLocalResponses.join(", ")}`);
    manifest.viewports.push({ viewport, consentChoice: consent, pageErrors, analyticsRequests, failedLocalResponses, overflow, assets });
    await context.close();
  }
} finally {
  await browser.close();
}

await writeFile(resolve(outputDirectory, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
if (failures.length) throw new Error(`Échecs de capture:\n${failures.join("\n")}`);
console.log(`Captures lot D générées sur ${manifest.viewports.length} dimensions, consentement refusé par l’interface, commit ${commit}.`);
