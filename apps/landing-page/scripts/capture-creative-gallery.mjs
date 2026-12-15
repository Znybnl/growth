import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const url = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3200/";
const origin = new URL(url).origin;
const commit = process.env.GALLERY_CAPTURE_COMMIT ?? execFileSync("git", ["rev-parse", "HEAD"], { cwd: repoDirectory, encoding: "utf8" }).trim();
const shortCommit = commit.slice(0, 7);
const outputDirectory = process.env.GALLERY_CAPTURE_OUTPUT
  ? resolve(process.env.GALLERY_CAPTURE_OUTPUT)
  : resolve(repoDirectory, `docs/design/homepage-redesign/creative-editorial/2026-12-12/lot-b/captures/creative-gallery-finish-${shortCommit}`);
const viewports = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1152, height: 900 },
  { width: 1024, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 844 },
];
const failures = [];
const captures = [];

await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ headless: true });

async function save(page, name, locator = null, fullPage = false) {
  const buffer = locator
    ? await locator.screenshot({ animations: "disabled", caret: "hide" })
    : await page.screenshot({ animations: "disabled", caret: "hide", fullPage });
  const metadata = await sharp(buffer).metadata();
  const usePng = Math.max(metadata.width ?? 0, metadata.height ?? 0) > 16_383;
  const file = `${name}.${usePng ? "png" : "webp"}`;
  const output = sharp(buffer);
  if (usePng) await output.png({ compressionLevel: 9 }).toFile(resolve(outputDirectory, file));
  else await output.webp({ quality: 90, effort: 6 }).toFile(resolve(outputDirectory, file));
  captures.push({ file, width: metadata.width, height: metadata.height });
}

async function routeAnalytics(page) {
  await page.route("**/*", (route) => {
    const requestUrl = new URL(route.request().url());
    const analytics = /posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights");
    return requestUrl.origin !== origin || analytics ? route.abort() : route.continue();
  });
}

async function setActivity(page, value) {
  await page.locator("#modeles").getByLabel("Votre activité").selectOption(value);
}

async function setMechanic(page, value) {
  const group = page.locator("#modeles").getByRole("group", { name: "Votre jeu" });
  const select = group.getByRole("combobox", { name: "Votre jeu" });
  if (await select.isVisible()) await select.selectOption(value);
  else await group.getByRole("button", { name: value === "all" ? "Tous" : value === "wheel" ? "Roue de la fortune" : "Ticket à gratter", exact: true }).click();
}

async function preparePage(context, errors) {
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await routeAnalytics(page);
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: "main section { content-visibility: visible !important; contain-intrinsic-size: auto !important; } .skip-link, .skip-to-content, nextjs-portal { display: none !important; }" });
  return page;
}

try {
  const firstVisitContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const firstVisitErrors = [];
  const firstVisit = await firstVisitContext.newPage();
  firstVisit.on("pageerror", (error) => firstVisitErrors.push(error.message));
  await routeAnalytics(firstVisit);
  await firstVisit.goto(url, { waitUntil: "load" });
  await firstVisit.evaluate(() => document.fonts.ready);
  const consentPanel = firstVisit.locator("#okado-cookie-preferences");
  await consentPanel.waitFor({ state: "visible", timeout: 5000 }).catch(() => undefined);
  if (await consentPanel.isVisible()) {
    await save(firstVisit, "premiere-visite-consentement", null, false);
    await consentPanel.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();
    await consentPanel.waitFor({ state: "hidden" });
    const cookie = (await firstVisitContext.cookies()).find((item) => item.name === "okado_analytics_consent");
    if (!cookie || !decodeURIComponent(cookie.value).includes('"choice":"rejected"')) failures.push("Le refus réel du consentement n’a pas persisté dans le cookie attendu.");
    for (const error of firstVisitErrors) failures.push(`1440x900 première visite: ${error}`);
    await firstVisitContext.close();

    const consentValue = cookie.value;
    for (const viewport of viewports) {
      const { width, height } = viewport;
      const name = `${width}x${height}`;
      const mobile = width < 600;
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
      await context.addCookies([{ name: "okado_analytics_consent", value: consentValue, url }]);
      const errors = [];
      const page = await preparePage(context, errors);
      const gallery = page.locator("#modeles");
      const rail = gallery.getByRole("region", { name: /Galerie des modèles Okado/ });
      if (width === 1440 || width === 390) {
        await page.evaluate(async () => {
          const images = Array.from(document.querySelectorAll("main img"));
          images.forEach((image) => { image.loading = "eager"; });
          await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
          window.scrollTo(0, 0);
        });
        await save(page, `accueil-pleine-page-${name}`, null, true);
      }
      await page.addStyleTag({ content: "header.sticky, .okado-cookie-trigger { visibility: hidden !important; }" });
      await gallery.scrollIntoViewIfNeeded();
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      if (scrollWidth > width) failures.push(`${name}: débordement horizontal du document (${scrollWidth}px).`);
      const manrope = await page.evaluate(() => document.fonts.check('700 16px "Manrope"'));
      if (!manrope) failures.push(`${name}: Manrope n’est pas chargée.`);
      const filterColumns = await gallery.getByTestId("home-model-explore").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length);
      const expectedFilterColumns = width <= 359 ? 1 : width <= 767 ? 2 : null;
      if (expectedFilterColumns !== null && filterColumns !== expectedFilterColumns) failures.push(`${name}: ${expectedFilterColumns} colonne(s) de filtres attendue(s), ${filterColumns} détectée(s).`);
      const galleryBackground = await gallery.evaluate((element) => getComputedStyle(element).backgroundColor);
      const stageBackground = await gallery.getByTestId("home-model-stage").evaluate((element) => ({
        color: getComputedStyle(element).backgroundColor,
        image: getComputedStyle(element).backgroundImage,
      }));
      if (galleryBackground !== "rgba(0, 0, 0, 0)") failures.push(`${name}: le conteneur externe de la galerie n’est pas transparent (${galleryBackground}).`);
      if (stageBackground.color !== "rgb(33, 19, 38)" || !stageBackground.image.includes("gallery-editorial-stage-v2.svg")) {
        failures.push(`${name}: le fond prune/SVG validé de la vitrine a changé.`);
      }
      const styles = await rail.getByTestId("home-model-art").evaluateAll((arts) => arts.map((art) => ({
        background: getComputedStyle(art).backgroundColor,
        pseudo: getComputedStyle(art, "::before").content,
        phoneStyle: art.querySelector('[data-testid="home-model-phone"]')?.getAttribute("style") ?? "",
      })));
      if (styles.length !== await rail.locator("article").count() || styles.some((style) => style.background !== "rgba(0, 0, 0, 0)" || style.pseudo !== "none" || /background/i.test(style.phoneStyle))) {
        failures.push(`${name}: les modèles ne sont pas exempts de surface pastel individuelle.`);
      }
      const visibleImages = await rail.locator("img").evaluateAll(async (images) => {
        const visible = images.filter((image) => {
          const box = image.getBoundingClientRect();
          return box.width > 0 && box.height > 0 && box.left < innerWidth && box.right > 0;
        });
        await Promise.all(visible.map((image) => image.decode().catch(() => undefined)));
        return visible.map((image) => ({ complete: image.complete, width: image.naturalWidth }));
      });
      if (visibleImages.some((image) => !image.complete || image.width === 0)) failures.push(`${name}: une image de modèle visible ne se charge pas.`);
      await save(page, `galerie-${name}`, gallery);

      if (width === 1440) {
        const transition = await page.evaluate(() => {
          const gallerySection = document.querySelector("#modeles");
          if (!gallerySection) throw new Error("Section galerie #modeles introuvable.");
          const sections = Array.from(document.querySelectorAll("main section"));
          const index = sections.indexOf(gallerySection);
          const previous = sections[index - 1];
          const next = sections[index + 1];
          if (!previous || !next) throw new Error("Sections adjacentes à la galerie introuvables.");
          const previousRect = previous.getBoundingClientRect();
          const galleryRect = gallerySection.getBoundingClientRect();
          const nextRect = next.getBoundingClientRect();
          return {
            top: Math.max(0, Math.round(previousRect.bottom + window.scrollY - 180)),
            height: Math.round(Math.min(nextRect.bottom, galleryRect.bottom + 320) - (previousRect.bottom - 180)),
          };
        });
        await page.setViewportSize({ width: 1440, height: Math.min(Math.max(transition.height, 1000), 1800) });
        await page.evaluate((top) => window.scrollTo(0, top), transition.top);
        await page.waitForTimeout(100);
        await save(page, `continuite-sections-1440x${Math.min(Math.max(transition.height, 1000), 1800)}`, null, false);
        await page.setViewportSize({ width, height });
        await page.evaluate(() => window.scrollTo(0, 0));
      }

      if (width === 1440 || width === 390) {
        for (const [file, activity] of [["restaurants", "restaurant"], ["beaute", "beauty"], ["boutiques", "retail"], ["voyages", "travel"]]) {
          await setActivity(page, activity);
          await setMechanic(page, "all");
          await save(page, `activite-${file}-${name}`, gallery);
        }
        await setActivity(page, "all");
        for (const [file, gameType] of [["roue", "wheel"], ["ticket-a-gratter", "scratch"]]) {
          await setMechanic(page, gameType);
          await save(page, `mecanique-${file}-${name}`, gallery);
        }
        await setActivity(page, "restaurant");
        await setMechanic(page, "scratch");
        await gallery.getByRole("status").waitFor({ state: "visible" });
        await save(page, `resultat-vide-${name}`, gallery);

        await setActivity(page, "all");
        await setMechanic(page, "all");
        await rail.evaluate((element) => { element.scrollLeft = 0; });
        await save(page, `premier-groupe-${name}`, gallery);
        await rail.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
        await save(page, `dernier-groupe-${name}`, gallery);
        for (const [file, index] of [["premier-modele", 0], ["dernier-modele", 39]]) {
          const opener = rail.locator("article").nth(index).getByRole("button");
          await opener.scrollIntoViewIfNeeded();
          await opener.click();
          const dialog = page.getByRole("dialog");
          await dialog.locator("img").evaluate((image) => image.decode());
          await save(page, `apercu-${file}-${name}`, dialog);
          await page.keyboard.press("Escape");
          await opener.waitFor({ state: "visible" });
        }
      }

      for (const error of errors) failures.push(`${name}: ${error}`);
      await context.close();
    }
  } else {
    failures.push("Le composant de préférences de cookies n’a pas affiché le panneau de premier choix sur la préversion locale ; la capture première visite et le refus réel restent à refaire dans un environnement configuré.");
    await save(firstVisit, "premiere-visite-consentement", null, false);
    await firstVisitContext.close();
  }
} finally {
  await browser.close();
}

await writeFile(resolve(outputDirectory, "manifest.json"), `${JSON.stringify({ url, commit, capturedAt: new Date().toISOString(), captures }, null, 2)}\n`);
if (failures.length) throw new Error(`Échecs de recette de capture :\n${failures.join("\n")}`);
console.log(`Galerie Creative Editorial capturée sur ${captures.length} états (${commit}).`);
