import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) args.set(process.argv[index], process.argv[index + 1]);

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const url = args.get("--url") ?? "http://127.0.0.1:3200/";
const outputDirectory = resolve(repoDirectory, args.get("--out") ?? "docs/design/homepage-redesign/creative-editorial/2026-12-12/lot-b/captures/candidate-7a50883/states");
const catalog = JSON.parse(await readFile(resolve(appDirectory, "src/lib/homepage-template-catalog.json"), "utf8"));
const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repoDirectory, encoding: "utf8" }).trim();
const origin = new URL(url).origin;
const captures = [];
const failures = [];

await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch({ headless: true });

try {
  for (const viewport of [{ name: "desktop-1440", width: 1440, height: 900 }, { name: "mobile-390", width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on("pageerror", (error) => failures.push(`${viewport.name}: ${error.message}`));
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
    await page.goto(`${url}#modeles`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const gallery = page.locator("#modeles");
    const rail = gallery.getByRole("region", { name: /Galerie des modèles Okado/ });
    const selectActivity = async (label, value) => {
      const filters = gallery.getByRole("group", { name: "Filtrer par activité" });
      const select = filters.locator("select");
      if (await select.isVisible()) await select.selectOption(value);
      else await filters.getByRole("button", { name: label, exact: true }).click();
    };
    const selectMechanic = async (label, value) => {
      const filters = gallery.getByRole("group", { name: "Filtrer par mécanique" });
      const select = filters.locator("select");
      if (await select.isVisible()) await select.selectOption(value);
      else await filters.getByRole("button", { name: label, exact: true }).click();
    };
    const capture = async (name, buffer) => {
      const destination = resolve(outputDirectory, `${viewport.name}-${name}.webp`);
      await sharp(buffer).webp({ quality: 90, effort: 6 }).toFile(destination);
      captures.push({ viewport: viewport.name, state: name, file: `${viewport.name}-${name}.webp` });
    };

    const activityStates = [
      ["all-activities", "Toutes", "all"],
      ["restaurants", "Restaurants & cafés", "restaurant"],
      ["beauty", "Beauté & bien-être", "beauty"],
      ["retail", "Boutiques & commerces", "retail"],
      ["travel", "Voyages & tourisme", "travel"],
    ];
    for (const [fileName, label, sector] of activityStates) {
      await selectActivity(label, sector);
      const expected = catalog.filter((model) => sector === "all" || model.sectors.includes(sector)).length;
      const visibleCount = await rail.locator("article").count();
      if (visibleCount !== expected) failures.push(`${viewport.name}/${fileName}: attendu ${expected}, obtenu ${visibleCount}.`);
      await rail.locator("img").evaluateAll(async (images) => {
        images.forEach((image) => { image.loading = "eager"; });
        await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
      });
      await page.addStyleTag({ content: "header.sticky { visibility: hidden !important; } .skip-link, .skip-to-content, nextjs-portal { display: none !important; }" });
      await capture(`activity-${fileName}`, await gallery.screenshot({ animations: "disabled", caret: "hide" }));
    }

    await selectActivity("Toutes", "all");
    for (const [fileName, label, gameType] of [["all-mechanics", "Tous", "all"], ["wheel", "Roue de la fortune", "wheel"], ["scratch", "Ticket à gratter", "scratch"]]) {
      await selectMechanic(label, gameType);
      const expected = catalog.filter((model) => gameType === "all" || model.gameType === gameType).length;
      const visibleCount = await rail.locator("article").count();
      if (visibleCount !== expected) failures.push(`${viewport.name}/${fileName}: attendu ${expected}, obtenu ${visibleCount}.`);
      await capture(`mechanic-${fileName}`, await gallery.screenshot({ animations: "disabled", caret: "hide" }));
    }

    await selectActivity("Beauté & bien-être", "beauty");
    await selectMechanic("Tous", "all");
    await rail.locator("article").first().getByRole("button").click();
    const dialog = page.getByRole("dialog");
    if (!(await dialog.isVisible())) failures.push(`${viewport.name}/modal: la prévisualisation ne s’est pas ouverte.`);
    await dialog.locator("img").evaluate(async (image) => { await image.decode(); });
    await capture("beauty-model-preview", await dialog.screenshot({ animations: "disabled" }));
    await page.keyboard.press("Escape");

    const merchant = page.locator("#suivi");
    const cards = merchant.getByTestId("merchant-bento").locator("article");
    const offerings = merchant.getByTestId("merchant-offerings").locator("section");
    if (await cards.count() !== 5) failures.push(`${viewport.name}/merchant: attendu 5 compositions, obtenu ${await cards.count()}.`);
    if (await offerings.count() !== 2) failures.push(`${viewport.name}/merchant: attendu 2 familles dans la composition Récompenses et supports, obtenu ${await offerings.count()}.`);
    const merchantProofs = [
      ["dashboard", cards.nth(0)],
      ["editor", cards.nth(1)],
      ["rewards", offerings.nth(0)],
      ["posters", offerings.nth(1)],
      ["gains", cards.nth(3)],
      ["contacts", cards.nth(4)],
    ];
    for (const [name, card] of merchantProofs) {
      await card.scrollIntoViewIfNeeded();
      await card.locator("img").evaluateAll(async (images) => {
        images.forEach((image) => { image.loading = "eager"; });
        await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
      });
      await capture(`merchant-${name}`, await card.screenshot({ animations: "disabled", caret: "hide" }));
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (overflow) failures.push(`${viewport.name}: débordement horizontal.`);
    const manropeLoaded = await page.evaluate(() => document.fonts.check('700 16px "Manrope"'));
    if (!manropeLoaded) failures.push(`${viewport.name}: Manrope indisponible.`);
    await context.close();
  }
} finally {
  await browser.close();
}

await writeFile(resolve(outputDirectory, "manifest.json"), `${JSON.stringify({ url, commit, capturedAt: new Date().toISOString(), captures }, null, 2)}\n`);
if (failures.length) throw new Error(`Échecs de capture :\n${failures.join("\n")}`);
console.log(`Captures galerie et espace marchand générées : ${captures.length} (${commit}).`);
