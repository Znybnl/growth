import { execFileSync } from "node:child_process";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) args.set(process.argv[index], process.argv[index + 1]);
const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const baseUrl = args.get("--url") ?? "http://127.0.0.1:3200/";
const outputDirectory = resolve(repoDirectory, args.get("--out") ?? "docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator");
const viewports = [[1440, 900], [768, 1024], [390, 844], [320, 844]];
const origin = new URL(baseUrl).origin;
const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repoDirectory, encoding: "utf8" }).trim();
const results = [];
const failures = [];
await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ headless: true });

async function rejectConsent(page) {
  const preferences = page.locator("#okado-cookie-preferences");
  await preferences.waitFor({ state: "visible", timeout: 15000 });
  await preferences.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();
  await preferences.waitFor({ state: "hidden", timeout: 10000 });
  const choice = await page.evaluate(() => {
    const cookie = document.cookie.split("; ").find((value) => value.startsWith("okado_analytics_consent="));
    try { return JSON.parse(decodeURIComponent(cookie?.slice(cookie.indexOf("=") + 1) ?? ""))?.choice ?? null; }
    catch { return null; }
  });
  if (choice !== "rejected") throw new Error("Le refus du consentement n’a pas été enregistré depuis l’interface.");
}

try {
  for (const country of ["FR", "CA"]) {
    for (const [width, height] of viewports) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
      const page = await context.newPage();
      const pageErrors = [];
      const failedResponses = [];
      await page.addInitScript(() => {
        (window).__pricingLayoutShift = 0;
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              const affectsPricing = entry.sources?.some((source) => source.node instanceof Element && source.node.closest("#tarifs"));
              if (affectsPricing && !entry.hadRecentInput) (window).__pricingLayoutShift += entry.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
        } catch { /* Layout-shift entries are not available in every browser. */ }
      });
      page.on("pageerror", (error) => pageErrors.push(error.message));
      page.on("response", (response) => {
        const requestUrl = new URL(response.url());
        if (requestUrl.origin === origin && response.status() >= 400) failedResponses.push(`${response.status()} ${requestUrl.pathname}`);
      });
      await page.route("**/*", (route) => {
        const requestUrl = new URL(route.request().url());
        if (/posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights")) return route.abort();
        return route.continue();
      });

      const destination = new URL(`/?country=${country}#tarifs`, baseUrl).href;
      const response = await page.goto(destination, { waitUntil: "load", timeout: 45000 });
      if (response?.status() !== 200) throw new Error(`${country} ${width}px : HTTP ${response?.status() ?? "sans réponse"}`);
      await rejectConsent(page);
      await page.evaluate(() => document.fonts.ready);
      const section = page.locator("#tarifs");
      const expectedPlan = country === "CA"
        ? "Abonnement Canada · 29 $ CAD par mois. Taxes calculées au moment de la facturation."
        : "Abonnement France · 20 € HT par mois.";
      await section.getByText(expectedPlan, { exact: true }).waitFor({ state: "visible" });
      const inputs = section.getByRole("spinbutton");
      const sliders = section.getByRole("slider");
      if (await inputs.count() !== 4 || await sliders.count() !== 4) failures.push(`${country} ${width}px : les quatre champs et curseurs ne sont pas présents.`);
      const layout = await page.evaluate(() => {
        const section = document.querySelector("#tarifs");
        const heading = section?.querySelector("h2");
        const amount = section?.querySelector("output");
        return {
          scrollWidth: document.documentElement.scrollWidth,
          font: heading ? getComputedStyle(heading).fontFamily : null,
          simulator: section?.getBoundingClientRect().toJSON() ?? null,
          result: amount?.getBoundingClientRect().toJSON() ?? null,
          pricingLayoutShift: (window).__pricingLayoutShift ?? null,
        };
      });
      if (layout.scrollWidth > width) failures.push(`${country} ${width}px : débordement horizontal vers ${layout.scrollWidth}px.`);
      if (!layout.font?.toLowerCase().includes("manrope")) failures.push(`${country} ${width}px : Manrope n’est pas calculée pour le titre du simulateur.`);
      if (pageErrors.length) failures.push(`${country} ${width}px : erreur JavaScript (${pageErrors.join("; ")}).`);
      if (failedResponses.length) failures.push(`${country} ${width}px : erreurs HTTP (${failedResponses.join(", ")}).`);
      if (layout.pricingLayoutShift !== null && layout.pricingLayoutShift > 0.01) failures.push(`${country} ${width}px : déplacement de mise en page du simulateur ${layout.pricingLayoutShift}.`);

      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(100);
      const screenshot = await section.screenshot({ animations: "disabled", caret: "hide", timeout: 45000 });
      const filename = `${country.toLowerCase()}-${width}x${height}.webp`;
      const path = resolve(outputDirectory, filename);
      await sharp(screenshot).webp({ quality: 90, effort: 5 }).toFile(path);
      results.push({ country, viewport: `${width}x${height}`, plan: expectedPlan, consent: "rejected via interface", layout, path: filename, bytes: (await stat(path)).size, pageErrors, failedResponses });
      await context.close();
    }
  }

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await context.newPage();
    const pageErrors = [];
    await page.route("**/*", (route) => {
      const requestUrl = new URL(route.request().url());
      if (/posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights")) return route.abort();
      return route.continue();
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const home = await page.goto(new URL("/?country=FR", baseUrl).href, { waitUntil: "load", timeout: 45000 });
    if (home?.status() !== 200) throw new Error(`Hero ${width}px : HTTP ${home?.status() ?? "sans réponse"}`);
    await rejectConsent(page);
    await page.evaluate(() => document.fonts.ready);
    const hero = page.locator("#hero");
    const heroImage = hero.locator("img");
    await heroImage.evaluate((image) => image.decode());
    const imagePath = await heroImage.evaluate((image) => {
      const current = new URL(image.currentSrc);
      return current.pathname === "/_next/image"
        ? decodeURIComponent(current.searchParams.get("url") ?? current.pathname)
        : current.pathname;
    });
    if (!imagePath.includes("hero-header-2")) failures.push(`Hero ${width}px : la nouvelle photographie n’est pas chargée (${imagePath}).`);
    const heroScreenshot = await hero.screenshot({ animations: "disabled", caret: "hide", timeout: 45000 });
    const heroFilename = `hero-${width}x${height}.webp`;
    const heroPath = resolve(outputDirectory, heroFilename);
    await sharp(heroScreenshot).webp({ quality: 90, effort: 5 }).toFile(heroPath);
    results.push({ section: "hero", viewport: `${width}x${height}`, imagePath, consent: "rejected via interface", path: heroFilename, bytes: (await stat(heroPath)).size, pageErrors });

    for (const variant of ["beauty", "restaurant"]) {
      const destination = new URL(`/?country=FR#demo-${variant}`, baseUrl).href;
      const response = await page.goto(destination, { waitUntil: "load", timeout: 45000 });
      if (response && response.status() !== 200) throw new Error(`${variant} ${width}px : HTTP ${response.status()}`);
      await page.evaluate(() => document.fonts.ready);
      const phone = page.locator(`[data-testid="demo-game"][data-variant="${variant}"]`).getByTestId("demo-phone");
      const expectedBrand = variant === "beauty" ? "L’Institut" : "Le Comptoir";
      if (!(await phone.innerText()).includes(expectedBrand)) failures.push(`${variant} ${width}px : marque attendue « ${expectedBrand} » absente.`);
      const phoneScreenshot = await phone.screenshot({ animations: "disabled", caret: "hide", timeout: 45000 });
      const filename = `${variant}-wheel-phone-${width}x${height}.webp`;
      const path = resolve(outputDirectory, filename);
      await sharp(phoneScreenshot).webp({ quality: 90, effort: 5 }).toFile(path);
      results.push({ section: `${variant} interactive wheel`, viewport: `${width}x${height}`, brand: expectedBrand, consent: "rejected via interface", path: filename, bytes: (await stat(path)).size, pageErrors });
    }
    if (pageErrors.length) failures.push(`${width}px Hero/démo : erreur JavaScript (${pageErrors.join("; ")}).`);
    await context.close();
  }
} finally {
  await browser.close();
}

const manifest = { commit, baseUrl, capturedAt: new Date().toISOString(), consent: "refused through public preferences UI", results, failures };
await writeFile(resolve(outputDirectory, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
if (failures.length) throw new Error(`Échecs de recette/capture :\n${failures.join("\n")}`);
console.log(`8 captures du simulateur, 2 captures du Hero et 4 captures de roues, sans erreur visible, commit ${commit}.`);
