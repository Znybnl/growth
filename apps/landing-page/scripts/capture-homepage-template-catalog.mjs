import sharp from "sharp";
import { chromium } from "playwright";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(scriptDir, "../../..");
const appCatalogPath = resolve(scriptDir, "../src/lib/homepage-template-catalog.json");
const productCatalogPath = resolve(root, "docs/design/homepage-redesign/d-plus/mockup-complete/assets/gallery/catalog.json");
const reportDir = resolve(root, "docs/design/homepage-redesign/da-08-09/galerie");
const outputDir = resolve(reportDir, "renders");
const previewUrl = process.argv[2] ?? "http://127.0.0.1:3108/dev/template-rendering-proof";
const ownerProvidedDesigns = new Map([
  ["beauty-editorial", { file: "owner-beauty-noir-or.webp", source: "Visuel de jeu fourni par le propriétaire — L’Institut, roue Beauté Noir & Or." }],
  ["restaurant-pop", { file: "owner-signature-lavender.webp", source: "Visuel de jeu fourni par le propriétaire — roue Signature florale Le Comptoir." }],
  ["signature-glossy", { file: "owner-signature-deep-teal.webp", source: "Visuel de jeu fourni par le propriétaire — roue Signature Glossy Le Comptoir." }],
]);
const appCatalog = JSON.parse(await readFile(appCatalogPath, "utf8"));
const productCatalog = JSON.parse(await readFile(productCatalogPath, "utf8"));
const productTemplates = new Map(productCatalog.templates.map((template) => [template.id, template]));

if (productTemplates.size !== appCatalog.length) {
  throw new Error(`Le catalogue D+ compte ${appCatalog.length} modèles, le catalogue produit en expose ${productTemplates.size}.`);
}
if (new Set(appCatalog.map((template) => template.id)).size !== appCatalog.length) {
  throw new Error("Le catalogue de l’application contient des identifiants en double.");
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce", colorScheme: "light" });
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("console", (message) => { if (message.type() === "error") errors.push(`console: ${message.text()}`); });
page.on("requestfailed", (request) => errors.push(`requestfailed: ${request.url()} · ${request.failure()?.errorText}`));
await page.route("**/*", (route) => {
  const url = new URL(route.request().url());
  if (url.pathname === "/_next/image") {
    const source = url.searchParams.get("url");
    if (!source?.startsWith("/")) return route.abort("blockedbyclient");
    return route.continue({ url: new URL(source, url.origin).toString() });
  }
  if (["127.0.0.1", "localhost"].includes(url.hostname)) return route.continue();
  return route.abort("blockedbyclient");
});

const captured = [];
try {
  await mkdir(outputDir, { recursive: true });
  await mkdir(reportDir, { recursive: true });
  for (const template of appCatalog) {
    const source = productTemplates.get(template.id);
    if (!source || source.gameType !== template.gameType) throw new Error(`${template.id}: l’inventaire source ne correspond pas au catalogue applicatif.`);
    const url = new URL(previewUrl);
    url.search = new URLSearchParams({ mode: "catalog-mobile", template: template.id, business: source.business, background: source.background }).toString();
    if (template.id === "restaurant-pop") {
      for (const [key, value] of Object.entries({
        brand: "Maison Sépia",
        background: "#f5f0e7",
        ink: "#36283e",
        wheelPrimary: "#573566",
        wheelSecondary: "#d7b87a",
        button: "#573566",
        buttonText: "#fffaf2",
        font: "playfair",
        headline: "Une surprise à savourer",
      })) url.searchParams.set(key, value);
    }
    const response = await page.goto(url.toString(), { waitUntil: "networkidle", timeout: 90000 });
    if (!response?.ok()) throw new Error(`${template.id}: rendu source ${response?.status() ?? "sans réponse"}.`);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((portal) => portal.remove()));
    const dimensions = await page.evaluate(() => ({
      viewportWidth: innerWidth,
      viewportHeight: innerHeight,
      documentWidth: document.documentElement.scrollWidth,
      documentHeight: document.documentElement.scrollHeight,
      main: document.querySelector("main")?.getBoundingClientRect().toJSON(),
      mainBackgroundColor: document.querySelector("main") ? getComputedStyle(document.querySelector("main")).backgroundColor : null,
      fontStatus: document.fonts.status,
      brokenImages: Array.from(document.images).filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.currentSrc),
    }));
    if (dimensions.viewportWidth !== 390 || dimensions.viewportHeight !== 844 || dimensions.documentWidth !== 390 || Math.round(dimensions.main?.width ?? 0) !== 390 || Math.round(dimensions.main?.height ?? 0) !== 844) {
      throw new Error(`${template.id}: viewport mobile inattendu (${JSON.stringify(dimensions)}).`);
    }
    if (dimensions.fontStatus !== "loaded" || dimensions.brokenImages.length) throw new Error(`${template.id}: ressource incomplète (${JSON.stringify(dimensions)}).`);

    const imageName = `catalog-${template.id}.webp`;
    const destination = resolve(outputDir, imageName);
    let screenshot = await page.locator("main").screenshot({ type: "png", scale: "device", animations: "disabled", timeout: 60000 });
    const ownerDesign = ownerProvidedDesigns.get(template.id);
    let trimmedBottomPx = 0;
    let assetSource = "CampaignLivePreview · mode mobile du fixture de rendu produit";
    if (ownerDesign) {
      screenshot = await readFile(resolve(outputDir, ownerDesign.file));
      assetSource = ownerDesign.source;
    } else if (template.id === "scratch-christmas-evergreen") {
      const { data, info } = await sharp(screenshot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const canvas = [245, 237, 221];
      const rowIsCanvas = (row) => {
        let matches = 0;
        for (let x = 0; x < info.width; x += 1) {
          const index = (row * info.width + x) * info.channels;
          if (Math.abs(data[index] - canvas[0]) <= 3 && Math.abs(data[index + 1] - canvas[1]) <= 3 && Math.abs(data[index + 2] - canvas[2]) <= 3) matches += 1;
        }
        return matches / info.width >= 0.985;
      };
      let lastArtworkRow = info.height - 1;
      while (lastArtworkRow >= 0 && rowIsCanvas(lastArtworkRow)) lastArtworkRow -= 1;
      trimmedBottomPx = info.height - 1 - lastArtworkRow;
      if (trimmedBottomPx < 80 || lastArtworkRow < 1200) throw new Error("scratch-christmas-evergreen: la bande vide de fond n’a pas été reconnue de façon sûre.");
      screenshot = await sharp(screenshot).extract({ left: 0, top: 0, width: info.width, height: lastArtworkRow + 1 }).png().toBuffer();
      assetSource += " · bande inférieure du canevas sans illustration rognée";
    }
    await sharp(screenshot).webp({ quality: 87, effort: 6, smartSubsample: true }).toFile(destination);
    const metadata = await sharp(destination).metadata();
    const previewRatio = metadata.width / metadata.height;
    if (previewRatio < 0.43 || previewRatio > 0.56) throw new Error(`${template.id}: proportions de téléphone inattendues (${metadata.width}×${metadata.height}).`);
    const bytes = (await stat(destination)).size;
    captured.push({ id: template.id, name: template.name, gameType: template.gameType, business: source.business, ...(ownerDesign ? { curatedByOwner: true } : {}), ...(trimmedBottomPx ? { trimmedBottomPx } : {}), file: `renders/${imageName}`, width: metadata.width, height: metadata.height, format: metadata.format, bytes, source: assetSource, viewport: ownerDesign ? "Visuel transmis par le propriétaire" : "390×844 CSS, DPR 2" });
  }
  if (errors.length) throw new Error(errors.join("\n"));

  const manifest = {
    capturedAt: new Date().toISOString(),
    source: "apps/web-app/src/components/merchant/campaign-live-preview.tsx via apps/web-app/e2e/fixtures/template-rendering.tsx?mode=catalog-mobile",
    fixture: "Rendus locaux isolés, sans requête vers une API ni collecte de données. Le composant produit réel est rendu en viewport mobile 390×844 CSS ; les boutons des roues Beauté reprennent la couleur principale de leur thème, et la bande de canevas vide est rognée sur Vert bouteille & rubans. Trois compositions Signature/Beauté transmises par le propriétaire sont conservées comme aperçus statiques authentiques.",
    count: captured.length,
    countsByMechanic: Object.fromEntries(["wheel", "scratch"].map((gameType) => [gameType, captured.filter((entry) => entry.gameType === gameType).length])),
    totalBytes: captured.reduce((total, entry) => total + entry.bytes, 0),
    previews: captured,
  };
  await writeFile(resolve(reportDir, "catalog-renders-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify({ count: captured.length, countsByMechanic: manifest.countsByMechanic, totalBytes: manifest.totalBytes, errors }, null, 2)}\n`);
} finally {
  await browser.close();
}
