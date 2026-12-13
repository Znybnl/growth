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
const phase = args.get("--phase") ?? "candidate";
const outputDirectory = resolve(repoDirectory, args.get("--out") ?? `docs/design/homepage-redesign/creative-editorial/lot-c/captures/${phase}`);
const viewports = [[1920,1080],[1440,900],[1280,720],[1280,600],[1152,900],[1024,900],[768,1024],[390,844],[320,844]];
const origin = new URL(url).origin;
const failures = [];
const captureManifest = [];
const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repoDirectory, encoding: "utf8" }).trim();
await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ headless: true });

try {
  for (const [width, height] of viewports) {
    const name = `${width}x${height}`;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const pageErrors = [];
    const analyticsRequests = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.route("**/*", (route) => {
      const requestUrl = new URL(route.request().url());
      if (/posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights")) {
        analyticsRequests.push(requestUrl.href);
        return route.abort();
      }
      return requestUrl.origin !== origin ? route.abort() : route.continue();
    });
    await page.goto(url, { waitUntil: "load" });
    const consent = page.locator("#okado-cookie-preferences");
    await consent.waitFor({ state: "visible", timeout: 10000 });
    await consent.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();
    await consent.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Gérer les cookies" }).evaluate((button) => { button.style.visibility = "hidden"; });
    const consentRecord = await page.evaluate(() => {
      const item = document.cookie.split("; ").find((value) => value.startsWith("okado_analytics_consent="));
      if (!item) return null;
      try { return JSON.parse(decodeURIComponent(item.slice(item.indexOf("=") + 1))); } catch { return null; }
    });
    if (consentRecord?.choice !== "rejected") failures.push(`${name}: le refus du consentement n’a pas été enregistré via l’interface.`);
    await page.evaluate(() => document.fonts.ready);
    await page.locator("img").evaluateAll(async (nodes) => {
      const images = nodes;
      images.forEach((image) => { image.loading = "eager"; });
      await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
    });
    const brokenPageImages = await page.locator("img").evaluateAll((nodes) => nodes.map((image) => ({ src: image.currentSrc, width: image.naturalWidth })).filter((image) => image.width === 0));
    if (brokenPageImages.length) failures.push(`${name}: images cassées sur la page: ${JSON.stringify(brokenPageImages)}`);
    await page.addStyleTag({ content: "main#contenu > section { content-visibility: visible !important; contain-intrinsic-size: auto !important; } header.sticky, .skip-link, .skip-to-content, nextjs-portal { visibility: hidden !important; }" });

    for (const selector of ["#fonctionnalites", "#cas-usage"]) {
      const section = page.locator(selector);
      if (!(await section.count())) {
        failures.push(`${name}: section ${selector} absente.`);
        continue;
      }
      await section.scrollIntoViewIfNeeded();
      await section.locator("img").evaluateAll(async (nodes) => {
        const images = nodes;
        images.forEach((image) => { image.loading = "eager"; });
        await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
      });
      const brokenImages = await section.locator("img").evaluateAll((nodes) => nodes.map((image) => ({ src: image.currentSrc, width: image.naturalWidth })).filter((image) => image.width === 0));
      if (brokenImages.length) failures.push(`${name}: images cassées dans ${selector}: ${JSON.stringify(brokenImages)}`);
      const path = resolve(outputDirectory, `${name}-${selector.slice(1)}.webp`);
      await sharp(await section.screenshot({ animations: "disabled", caret: "hide" })).webp({ quality: 90, effort: 5 }).toFile(path);
    }

    const rewardCards = page.locator("#fonctionnalites [role='region'][aria-label='Exemples de cadeaux selon votre activité'] > article");
    if (await rewardCards.count() !== 3) failures.push(`${name}: les trois photographies de récompense ne sont pas présentes.`);
    for (let index = 0; index < await rewardCards.count(); index += 1) {
      const card = rewardCards.nth(index);
      await card.scrollIntoViewIfNeeded();
      const label = (await card.locator("figcaption span").textContent())?.trim().toLowerCase() ?? `reward-${index + 1}`;
      await sharp(await card.screenshot({ animations: "disabled", caret: "hide" })).webp({ quality: 90, effort: 5 }).toFile(resolve(outputDirectory, `${name}-reward-${label}.webp`));
    }

    const sectorCards = page.locator("#cas-usage article");
    if (await sectorCards.count() !== 3) failures.push(`${name}: les trois cartes secteur ne sont pas présentes.`);
    for (let index = 0; index < await sectorCards.count(); index += 1) {
      const card = sectorCards.nth(index);
      await card.scrollIntoViewIfNeeded();
      const title = (await card.locator("h3").textContent())?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") ?? `sector-${index + 1}`;
      await sharp(await card.screenshot({ animations: "disabled", caret: "hide" })).webp({ quality: 90, effort: 5 }).toFile(resolve(outputDirectory, `${name}-sector-${title}.webp`));
    }

    const calculatedStyles = await page.evaluate(() => {
      const rewardTitle = document.querySelector("#gift-title");
      const visibility = document.querySelector("[aria-labelledby='local-visibility-title']");
      const visibilityTitle = visibility?.querySelector("h3");
      return {
        rewardTitleFont: rewardTitle ? getComputedStyle(rewardTitle).fontFamily : null,
        rewardTitleWeight: rewardTitle ? getComputedStyle(rewardTitle).fontWeight : null,
        visibilityBackground: visibility ? getComputedStyle(visibility).backgroundColor : null,
        visibilityTitleFont: visibilityTitle ? getComputedStyle(visibilityTitle).fontFamily : null,
      };
    });
    if (!calculatedStyles.rewardTitleFont?.toLowerCase().includes("manrope")) failures.push(`${name}: le H2 des récompenses n’utilise pas Manrope.`);
    if (calculatedStyles.visibilityBackground !== "rgb(217, 239, 152)") failures.push(`${name}: le fond de visibilité locale n’est pas le vert éditorial attendu (${calculatedStyles.visibilityBackground}).`);

    const localVisibility = page.locator("[aria-labelledby='local-visibility-title']");
    if (await localVisibility.count()) {
      await localVisibility.scrollIntoViewIfNeeded();
      const path = resolve(outputDirectory, `${name}-local-visibility.webp`);
      await sharp(await localVisibility.screenshot({ animations: "disabled", caret: "hide" })).webp({ quality: 90, effort: 5 }).toFile(path);
    } else failures.push(`${name}: chapitre de visibilité locale absent.`);

    if ([1440,390,320].includes(width)) {
      const group = page.locator("#fonctionnalites [aria-label='Activité des exemples de lots']");
      const library = group.locator("..");
      const decisionBand = library.locator("..");
      await library.scrollIntoViewIfNeeded();
      for (const sector of ["beauty", "restaurant", "retail"]) {
        const label = sector === "beauty" ? "Beauté" : sector === "restaurant" ? "Restaurant" : "Commerce";
        await group.getByRole("button", { name: label, exact: true }).click();
        await page.locator("#fonctionnalites [data-testid='gift-suggestion']").first().waitFor({ state: "attached" });
        const path = resolve(outputDirectory, `${name}-gift-${sector}.webp`);
        await sharp(await decisionBand.screenshot({ animations: "disabled", caret: "hide" })).webp({ quality: 90, effort: 5 }).toFile(path);
      }
    }

    if ([1440,390].includes(width)) {
      await page.evaluate(() => window.scrollTo(0, 0));
      const buffer = await page.screenshot({ fullPage: true, animations: "disabled" });
      const metadata = await sharp(buffer).metadata();
      const fullPagePath = resolve(outputDirectory, `${name}-full-page.${metadata.height > 16383 ? "png" : "webp"}`);
      if (metadata.height > 16383) await sharp(buffer).png({ compressionLevel: 9 }).toFile(fullPagePath);
      else await sharp(buffer).webp({ quality: 85, effort: 5 }).toFile(fullPagePath);

      for (const [sectionId, prefix] of [["fonctionnalites", "before-rewards"], ["tarifs", "before-pricing"]]) {
        const section = page.locator(`#${sectionId}`);
        if (!(await section.count())) continue;
        const top = await section.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
        await page.evaluate((position) => window.scrollTo(0, Math.max(0, position - Math.round(window.innerHeight * .42))), top);
        await page.waitForTimeout(100);
        await sharp(await page.screenshot({ animations: "disabled", caret: "hide" })).webp({ quality: 90, effort: 5 }).toFile(resolve(outputDirectory, `${name}-transition-${prefix}.webp`));
      }
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (overflow) failures.push(`${name}: débordement horizontal du document.`);
    if (pageErrors.length) failures.push(`${name}: erreur JavaScript: ${pageErrors.join("; ")}`);
    if (analyticsRequests.length) failures.push(`${name}: requête analytique navigateur après refus: ${analyticsRequests.join(", ")}`);
    captureManifest.push({ viewport: name, consentChoice: consentRecord?.choice ?? null, pageErrors, analyticsRequests, overflow, images: await page.locator("img").count(), calculatedStyles });
    await context.close();
  }
} finally {
  await browser.close();
}

await writeFile(resolve(outputDirectory, "manifest.json"), `${JSON.stringify({ phase, url, commit, capturedAt: new Date().toISOString(), viewports: captureManifest }, null, 2)}\n`);
if (failures.length) throw new Error(`Échecs de capture:\n${failures.join("\n")}`);
console.log(`Captures lot C (${phase}) générées à ${captureManifest.length} largeurs sur ${commit}.`);
