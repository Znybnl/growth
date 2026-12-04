import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, extname, resolve, sep } from "node:path";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const mockup = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const screenshots = resolve(mockup, "screenshots-review");
const fullDir = resolve(screenshots, "full");
const sectionDir = resolve(screenshots, "sections");
const demoDir = resolve(screenshots, "demo");
const stateDir = resolve(screenshots, "states");
const templateCatalog = JSON.parse(await readFile(resolve(mockup, "assets/gallery/catalog.json"), "utf8"));
const catalogCounts = {
  selectableWheels: templateCatalog.templates.filter((template) => template.status !== "existing_campaign" && template.gameType === "wheel").length,
  selectableScratch: templateCatalog.templates.filter((template) => template.status !== "existing_campaign" && template.gameType === "scratch").length,
  existingExamples: templateCatalog.templates.filter((template) => template.status === "existing_campaign").length,
  all: templateCatalog.templates.length,
};
const axeSource = resolve(mockup, "../../../../../node_modules/axe-core/axe.min.js");
assert.ok(existsSync(axeSource), "axe-core must be available from the repository workspace.");
for (const directory of [fullDir, sectionDir, demoDir, stateDir]) await mkdir(directory, { recursive: true });


const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname).replace(/^\/+/, "");
  const filename = resolve(mockup, pathname || "index.html");
  if (filename !== mockup && !filename.startsWith(`${mockup}${sep}`)) {
    response.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(filename);
    response.writeHead(200, { "content-type": contentTypes[extname(filename).toLowerCase()] ?? "application/octet-stream", "x-content-type-options": "nosniff" });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolveListen, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", resolveListen);
});
server.unref();
const prototypeUrl = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
const errors = [];
await page.route("**/*", route => new URL(route.request().url()).origin === new URL(prototypeUrl).origin ? route.continue() : route.abort());
page.on("response", response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} · ${response.url()}`); });
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("requestfailed", (request) => errors.push(`requestfailed: ${request.url()} · ${request.failure()?.errorText}`));
await page.goto(prototypeUrl, { waitUntil: "networkidle" });
await page.addScriptTag({ path: axeSource });

async function prepareImages() {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = [...document.images];
    for (const image of images) {
      image.loading = "eager";
      image.decoding = "sync";
    }
    await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
  });
}
async function settle() {
  await page.evaluate(() => new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
}
async function saveScreenshot(path, locator) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    document.documentElement.classList.add("screenshot-capture");
  });
  await settle();
  const png = await locator.screenshot({ animations: "disabled", type: "png", timeout: 30000 });
  await page.evaluate(() => document.documentElement.classList.remove("screenshot-capture"));
  const pngMetadata = await sharp(png).metadata();
  const longPage = path.startsWith("full/page-") && pngMetadata.height > 16383;
  const outputPath = longPage ? path.replace(/\.webp$/, ".jpg") : path;
  if (path.startsWith("full/page-")) await rm(resolve(screenshots, longPage ? path : path.replace(/\.webp$/, ".jpg")), { force: true });
  const destination = resolve(screenshots, outputPath);
  await mkdir(dirname(destination), { recursive: true });
  if (longPage) await writeFile(destination, await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toBuffer());
  else await writeFile(destination, await sharp(png).webp({ quality: 87, effort: 4 }).toBuffer());
  const metadata = await sharp(destination).metadata();
  return { file: outputPath.replaceAll("\\", "/"), width: metadata.width, height: metadata.height, bytes: (await stat(destination)).size, format: metadata.format };
}

const viewports = [
  { width: 1440, height: 1000, name: "1440" },
  { width: 768, height: 1024, name: "768" },
  { width: 390, height: 844, name: "390" },
  { width: 320, height: 760, name: "320" },
];
const full = [];
const responsive = [];
const sections = [];
const prototypeInteractions = [];
const accessibility = [];
for (const viewport of viewports) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.evaluate(() => window.scrollTo(0, 0));
  await prepareImages();
  await settle();
  const measures = await page.evaluate(() => {
    const ctas = [...document.querySelectorAll("a.button")].filter((item) => item.getBoundingClientRect().height > 0);
    const images = [...document.images].filter((item) => item.hasAttribute("src") || item.currentSrc);
    const sections = [...document.querySelectorAll("[data-section]")];
    const minFont = (items) => items.map((item) => Number.parseFloat(getComputedStyle(item).fontSize));
    return {
      viewport: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
      bodyWidth: document.body.scrollWidth,
      ctaFontSizes: minFont(ctas),
      ctaHeights: ctas.map((item) => Math.round(item.getBoundingClientRect().height)),
      images: { total: images.length, loaded: images.filter((item) => item.naturalWidth > 0).length, failed: images.filter((item) => item.naturalWidth === 0).map((item) => item.currentSrc || item.src) },
      fonts: { inter: document.fonts.check("16px Inter"), playfair: document.fonts.check('16px "Playfair Display"') },
      stylesheetLoaded: [...document.styleSheets].some((sheet) => sheet.href === new URL("styles.css", document.URL).href && sheet.cssRules.length > 0),
      sections: sections.map((item) => ({ id: item.dataset.section, top: Math.round(item.getBoundingClientRect().top + scrollY), height: Math.round(item.getBoundingClientRect().height) })),
    };
  });
  const accessibilityResult = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
    }));
  });
  accessibility.push({ viewport: viewport.width, violations: accessibilityResult });
  responsive.push(measures);
  full.push(await saveScreenshot(`full/page-${viewport.name}.webp`, page.locator("body")));
  await page.evaluate(() => { document.documentElement.dataset.hero = "h2"; });
  await prepareImages();
  sections.push(await saveScreenshot(`sections/hero-h2-${viewport.name}.webp`, page.locator("#hero")));
  await page.evaluate(() => { document.documentElement.dataset.hero = "h1"; });
  {
    for (const section of measures.sections) {
      sections.push(await saveScreenshot(`sections/${section.id}-${viewport.name}.webp`, page.locator(`[data-section="${section.id}"]`)));
    }
  }
}

for (const viewport of viewports) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await prepareImages();

  const demo = page.locator("[data-demo-explorer]");
  for (const [sector, reward] of [["restaurant", "1 dessert"], ["beauty", "un soin découverte"], ["retail", "un produit découverte"]]) {
    for (const [mechanic, label] of [["wheel", "Roue de la fortune"], ["scratch", "Ticket à gratter"]]) {
      await demo.locator('a[href="#demo-' + sector + '"]').click();
      await demo.getByRole("button", { name: label, exact: true }).click();
      const play = demo.getByRole("button", { name: "Jouer", exact: true });
      await play.focus();
      await page.keyboard.press("Enter");
      await demo.getByRole("button", { name: "Jouer maintenant" }).click();
      if (mechanic === "scratch") {
        full.push(await saveScreenshot("demo/" + sector + "-scratch-" + viewport.name + ".webp", page.locator("#demo")));
        const reveal = demo.getByRole("button", { name: "Révéler le ticket" });
        if (viewport.width === 1440) {
          const canvas = demo.getByTestId("demo-scratch");
          await canvas.scrollIntoViewIfNeeded();
          const box = await canvas.boundingBox();
          await page.mouse.move(box.x + 10, box.y + box.height * .25);
          await page.mouse.down();
          await page.mouse.move(box.x + box.width - 10, box.y + box.height * .25, { steps: 20 });
          await page.mouse.move(box.x + box.width - 10, box.y + box.height * .65, { steps: 10 });
          await page.mouse.move(box.x + 10, box.y + box.height * .65, { steps: 20 });
          await page.mouse.up();
        } else {
          await reveal.press("Enter");
        }
      }
      const email = demo.getByRole("textbox", { name: "E-mail de démonstration" });
      await email.waitFor();
      assert.equal(await email.getAttribute("readonly"), "");
      assert.equal(await email.inputValue(), "camille@exemple.test");
      await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
      await demo.getByText(new RegExp(reward, "i")).first().waitFor();
      await demo.getByRole("button", { name: /Voir l’e-mail/ }).click();
      await demo.getByText(new RegExp(reward, "i")).first().waitFor();
      await demo.getByRole("link", { name: "Créer un jeu comme celui-ci" }).waitFor();
      full.push(await saveScreenshot("demo/" + sector + "-" + mechanic + "-mail-" + viewport.name + ".webp", page.locator("#demo")));
      await demo.getByRole("button", { name: "Redémarrer la démo" }).click();
      await play.waitFor();
      prototypeInteractions.push({ interaction: "demo", sector, mechanic, viewport: viewport.width, reward });
    }
  }
  await demo.locator('a[href="#demo-restaurant"]').click();
  {
    assert.equal(await page.locator('.model-card[data-status="available"]:visible').count(), 39);
    await page.locator('[data-sector-filter]').selectOption('beauty');
    assert.equal(await page.locator('.model-card:visible').count(), 33);
    await page.locator('[data-sector-filter]').selectOption('all');
    await page.locator('[data-filter="wheel"]').click();
    assert.equal(await page.locator('[data-model-grid] .model-card:visible').count(), catalogCounts.selectableWheels, "The wheel filter must show every selectable wheel model.");
    prototypeInteractions.push({ interaction: "gallery-filter", selected: "wheel", visibleModels: catalogCounts.selectableWheels });
    full.push(await saveScreenshot(`states/gallery-wheels-${viewport.name}.webp`, page.locator("#modeles")));
    await page.locator('[data-filter="scratch"]').click();
    assert.equal(await page.locator('[data-model-grid] .model-card:visible').count(), catalogCounts.selectableScratch + catalogCounts.existingExamples, "The scratch filter must show all selectable tickets and the separate existing campaign example.");
    prototypeInteractions.push({ interaction: "gallery-filter", selected: "scratch", visibleModels: catalogCounts.selectableScratch + catalogCounts.existingExamples });
    await page.locator('[data-filter="all"]').click();
    assert.equal(await page.locator('[data-model-grid] .model-card:visible').count(), catalogCounts.all, "The all-models filter must show the complete catalog and its existing campaign example.");
    await page.locator('[data-gallery-scroll="right"]').click();
    await page.waitForFunction(() => document.querySelector("[data-model-grid]").scrollLeft > 0);
    const galleryScroll = await page.locator('[data-model-grid]').evaluate((grid) => Math.round(grid.scrollLeft));
    assert.ok(galleryScroll > 0, "The gallery next control must scroll the model rail.");
    prototypeInteractions.push({ interaction: "gallery-scroll", direction: "right", scrollLeft: galleryScroll });
    await page.locator('[data-gallery-scroll="left"]').click();
    await page.waitForFunction(() => document.querySelector("[data-model-grid]").scrollLeft === 0);
    await page.locator('[data-model-open="beauty-pop"]').click();
    await settle();
    assert.equal(await page.locator("[data-model-dialog]").evaluate((dialog) => dialog.open), true, "The model preview dialog did not open.");
    assert.equal((await page.locator("[data-model-title]").textContent()).trim(), "Beauty Pop", "The model dialog must show Beauty Pop.");
    prototypeInteractions.push({ interaction: "model-preview", selected: "Beauty Pop", open: true });
    full.push(await saveScreenshot(`states/gallery-beauty-pop-preview-${viewport.name}.webp`, page.locator("[data-model-dialog]")));
    await page.keyboard.press("Escape");
    assert.equal(await page.locator('[data-model-open="beauty-pop"]:focus').count(), 1);
    await page.locator("[data-zoom-src]").first().click();
    await settle();
    assert.equal(await page.locator("[data-image-dialog]").evaluate((dialog) => dialog.open), true, "The merchant image preview did not open.");
    prototypeInteractions.push({ interaction: "merchant-image-zoom", open: true });
    full.push(await saveScreenshot(`states/merchant-dashboard-zoom-${viewport.name}.webp`, page.locator("[data-image-dialog]")));
    await page.locator("[data-image-dialog] form button").click();
  }
}

await page.setViewportSize({ width: 1440, height: 1000 });
const basketInput = page.locator('[data-calc="basket"]');
const basketRange = page.locator('[data-calc-range="basket"]');
await basketRange.evaluate((range) => { range.value = "50"; range.dispatchEvent(new Event("input", { bubbles: true })); });
assert.equal(await basketInput.inputValue(), "50", "The numeric basket field must follow its slider.");
const numericAfterSlider = await basketInput.inputValue();
await basketInput.fill("40");
assert.equal(await basketRange.inputValue(), "40", "The basket slider must follow its numeric field.");
const sliderAfterNumeric = await basketRange.inputValue();
assert.equal((await page.locator("[data-calc-output]").textContent()).trim(), "1 achat supplémentaire par mois", "The prototype calculator must recompute using the existing formula.");
await basketInput.fill("");
assert.match(await page.locator("[data-calc-output]").innerText(), /Vérifiez/);
await basketInput.fill("0");
assert.match(await page.locator("[data-calc-output]").innerText(), /doit être positive/);
await basketInput.fill("350");
assert.equal(await basketRange.inputValue(), "350");
await basketInput.fill("35");
assert.equal((await page.locator("[data-calc-output]").textContent()).trim(), "2 achats supplémentaires par mois", "The default prototype calculation must remain two additional purchases.");
prototypeInteractions.push({ interaction: "calculator", sliderInput: 50, numericAfterSlider, numericInput: 40, sliderAfterNumeric, synchronized: numericAfterSlider === "50" && sliderAfterNumeric === "40", recalculated: "1 achat supplémentaire par mois", resetDefault: "2 achats supplémentaires par mois" });

await page.setViewportSize({ width: 390, height: 844 });
await page.locator("[data-menu-toggle]").click();
const menuOpen = await page.evaluate(() => ({ expanded: document.querySelector("[data-menu-toggle]").getAttribute("aria-expanded"), visible: !document.querySelector("#navigation-mobile").hidden }));
assert.deepEqual(menuOpen, { expanded: "true", visible: true }, "The prototype mobile navigation did not open.");
responsive.push({ viewport: 390, mobileMenu: menuOpen });
prototypeInteractions.push({ interaction: "mobile-navigation", ...menuOpen });
await page.keyboard.press("Escape");
assert.equal(await page.locator("[data-menu-toggle]").getAttribute("aria-expanded"), "false", "The prototype mobile navigation did not close.");
await page.setViewportSize({ width: 1440, height: 1000 });
await page.evaluate(() => window.scrollTo(0, 0));
await prepareImages();

const manifest = {
  generatedAt: new Date().toISOString(),
  source: "index.html",
  note: "Static visual review only. DemoExplorer bundled locally with analytics disabled and read-only fixtures.",
  full,
  sections,
  responsive,
  prototypeInteractions,
  accessibility,
  pageErrors: errors,
};
await writeFile(resolve(screenshots, "render-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
await browser.close();
await new Promise((resolveClose) => server.close(resolveClose));

const failures = [];
if (errors.length) failures.push("Browser errors or failed local asset requests occurred.");
if (responsive.some((result) => result.horizontalOverflow)) failures.push("Horizontal page overflow occurred.");
if (responsive.some((result) => result.ctaFontSizes?.some((size) => size < 16))) failures.push("A primary action is smaller than 16px.");
if (responsive.some((result) => result.images && result.images.loaded !== result.images.total)) failures.push("One or more page images did not load.");
if (responsive.some((result) => result.fonts && (!result.fonts.inter || !result.fonts.playfair))) failures.push("A required local font did not load.");
if (responsive.some((result) => result.stylesheetLoaded === false)) failures.push("The local stylesheet did not load fully.");
if (accessibility.some((result) => result.violations.length)) failures.push("axe-core reported one or more accessibility violations.");
if (failures.length) {
  process.stderr.write(`${failures.join("\n")}\n${JSON.stringify({ responsive, errors }, null, 2)}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`${JSON.stringify({ full, sections: sections.length, responsive, errors }, null, 2)}\n`);
}
