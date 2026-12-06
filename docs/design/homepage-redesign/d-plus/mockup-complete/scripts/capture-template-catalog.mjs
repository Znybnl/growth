import sharp from "sharp";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const mockup = resolve(scriptDir, "..");
const catalogPath = resolve(mockup, "assets/gallery/catalog.json");
const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
const selectableTemplates = catalog.templates.filter((template) => template.status !== "existing_campaign");
if (selectableTemplates.length !== catalog.availableCount) throw new Error(`Le catalogue annonce ${catalog.availableCount} modèles sélectionnables mais en contient ${selectableTemplates.length}.`);
if (new Set(catalog.templates.map((template) => template.id)).size !== catalog.templates.length) throw new Error("Le catalogue contient des identifiants de modèle en double.");
const previewUrl = process.argv[2] ?? "http://127.0.0.1:3108/dev/template-rendering-proof";
const outputDir = resolve(mockup, "assets/gallery");
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 420, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("requestfailed", (request) => errors.push(`requestfailed: ${request.url()} · ${request.failure()?.errorText}`));
const outputs = [];

try {
  await mkdir(outputDir, { recursive: true });
  for (const template of catalog.templates) {
    const file = `catalog-${template.id}.webp`;
    const destination = resolve(outputDir, file);
    if (template.status === "existing_campaign") {
      const source = resolve(outputDir, "model-confetti.webp");
      await sharp(source).webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(destination);
      const metadata = await sharp(destination).metadata();
      outputs.push({ id: template.id, file: `assets/gallery/${file}`, width: metadata.width, height: metadata.height, format: metadata.format, bytes: (await stat(destination)).size, source: "apps/landing-page/public/images/game-commerce.webp · aperçu marketing déjà présent dans la maquette" });
      continue;
    }
    const url = new URL(previewUrl);
    url.search = new URLSearchParams({
      template: template.id,
      business: template.business,
      background: template.background,
    }).toString();
    const response = await page.goto(url.toString(), { waitUntil: "networkidle", timeout: 60000 });
    if (!response?.ok()) throw new Error(`${template.id}: la prévisualisation a répondu ${response?.status() ?? "sans réponse"}.`);
    await page.evaluate(() => document.fonts.ready);
    const preview = page.locator("main");
    const bounds = await preview.boundingBox();
    if (!bounds || Math.round(bounds.width) !== 390) throw new Error(`${template.id}: largeur de prévisualisation inattendue (${bounds?.width ?? "absente"}).`);
    const png = await preview.screenshot({ type: "png", animations: "disabled", timeout: 60000 });
    await sharp(png).webp({ quality: 90, effort: 6, smartSubsample: true }).toFile(destination);
    const metadata = await sharp(destination).metadata();
    outputs.push({ id: template.id, file: `assets/gallery/${file}`, width: metadata.width, height: metadata.height, format: metadata.format, bytes: (await stat(destination)).size, source: "TemplateRenderingProof/CampaignLivePreview" });
  }

  if (errors.length) throw new Error(errors.join("\n"));
  await writeFile(resolve(outputDir, "catalog.js"), `window.okadoTemplateCatalog = ${JSON.stringify(catalog)};\n`, "utf8");
  const renderManifest = {
    capturedAt: new Date().toISOString(),
    source: "apps/web-app/src/app/dev/template-rendering-proof + TemplateRenderingProof/CampaignLivePreview ; aperçu marketing existant pour Confetti, non sélectionnable en nouvelle création",
    note: "Captures statiques des rendus de modèles existants. La fixture utilise des textes et lots synthétiques pour illustrer l'apparence des thèmes.",
    selectableCount: catalog.availableCount,
    existingCampaignExampleCount: catalog.existingCampaignExampleCount,
    retiredIds: catalog.retiredIds,
    previews: outputs,
  };
  await writeFile(resolve(outputDir, "catalog-renders-manifest.json"), `${JSON.stringify(renderManifest, null, 2)}\n`, "utf8");

  const assetManifestPath = resolve(mockup, "assets-manifest.json");
  const assetManifest = JSON.parse(await readFile(assetManifestPath, "utf8"));
  assetManifest.assets = assetManifest.assets.filter((asset) => !asset.file.startsWith("gallery/catalog-"));
  assetManifest.assets.push(...outputs.map(({ id, file, width, height, format, bytes }) => ({ id, file: file.replace("assets/", ""), width, height, format, bytes })));
  assetManifest.catalog = { inventoryDate: catalog.inventoryDate, selectableCount: catalog.availableCount, existingCampaignExampleCount: catalog.existingCampaignExampleCount, retiredCount: catalog.retiredCount };
  await writeFile(assetManifestPath, `${JSON.stringify(assetManifest, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify({ selectable: catalog.availableCount, existingCampaignExample: catalog.existingCampaignExampleCount, captured: outputs.length, totalBytes: outputs.reduce((total, item) => total + item.bytes, 0), errors }, null, 2)}\n`);
} finally {
  await browser.close();
}
