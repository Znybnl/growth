import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(scriptDir, "../../..");
const catalog = JSON.parse(await readFile(resolve(scriptDir, "../src/lib/homepage-template-catalog.json"), "utf8"));
const sourceDir = resolve(scriptDir, "../public/images/homepage/catalog");
const outputDir = resolve(root, "docs/design/homepage-redesign/da-08-09/galerie");
await mkdir(outputDir, { recursive: true });

function safeText(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

async function createSheet(templates, { filename, previewWidth, title }) {
  const previewHeight = Math.round(previewWidth * 844 / 390);
  const frame = 10;
  const phoneWidth = previewWidth + frame * 2;
  const phoneHeight = previewHeight + frame * 2;
  const cellWidth = phoneWidth + 26;
  const cellHeight = phoneHeight + 62;
  const columns = 4;
  const rows = Math.ceil(templates.length / columns);
  const sheetWidth = columns * cellWidth + (columns + 1) * 18;
  const sheetHeight = rows * cellHeight + 98;
  const composites = [];

  for (const [index, template] of templates.entries()) {
    const imagePath = resolve(sourceDir, `catalog-${template.id}.webp`);
    const image = await sharp(imagePath).resize(previewWidth, previewHeight, { fit: "fill" }).png().toBuffer();
    const label = `${index + 1}. ${safeText(template.name)}`;
    const typeLabel = template.gameType === "wheel" ? "ROUE" : "TICKET À GRATTER";
    const x = 18 + (index % columns) * cellWidth;
    const y = 82 + Math.floor(index / columns) * cellHeight;
    const phoneSvg = Buffer.from(`<svg width="${phoneWidth}" height="${phoneHeight}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" rx="25" fill="#29242d"/><rect x="5" y="5" width="${phoneWidth - 10}" height="${phoneHeight - 10}" rx="21" fill="#fff"/><rect x="${frame}" y="${frame}" width="${previewWidth}" height="${previewHeight}" rx="15" fill="#fff"/></svg>`);
    const notchSvg = Buffer.from(`<svg width="${previewWidth}" height="12" xmlns="http://www.w3.org/2000/svg"><rect x="${Math.round(previewWidth * .4)}" y="2" width="${Math.round(previewWidth * .2)}" height="4" rx="2" fill="#29242d"/></svg>`);
    const labelSvg = Buffer.from(`<svg width="${cellWidth}" height="56" xmlns="http://www.w3.org/2000/svg"><text x="4" y="17" fill="#302039" font-family="Arial,sans-serif" font-size="14" font-weight="700">${label}</text><text x="4" y="39" fill="#6b5674" font-family="Arial,sans-serif" font-size="10" font-weight="700" letter-spacing="1">${typeLabel}</text></svg>`);
    composites.push({ input: phoneSvg, left: x, top: y });
    composites.push({ input: image, left: x + frame, top: y + frame });
    composites.push({ input: notchSvg, left: x + frame, top: y + frame });
    composites.push({ input: labelSvg, left: x, top: y + phoneHeight + 7 });
  }

  const titleSvg = Buffer.from(`<svg width="${sheetWidth}" height="64" xmlns="http://www.w3.org/2000/svg"><text x="18" y="43" fill="#302039" font-family="Arial,sans-serif" font-size="27" font-weight="700">${safeText(title)}</text></svg>`);
  const sheet = await sharp({ create: { width: sheetWidth, height: sheetHeight, channels: 4, background: "#f6f1f8" } })
    .composite([{ input: titleSvg, left: 0, top: 0 }, ...composites])
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(resolve(outputDir, filename), sheet);
  return { file: filename, width: sheetWidth, height: sheetHeight, models: templates.length };
}

const wheelModels = catalog.filter((template) => template.gameType === "wheel");
const scratchModels = catalog.filter((template) => template.gameType === "scratch");
const sheets = [
  await createSheet(wheelModels, { filename: `planches-cartes-${wheelModels.length}-roues.png`, previewWidth: 132, title: `Cartes de galerie · ${wheelModels.length} roues` }),
  await createSheet(scratchModels, { filename: `planches-cartes-${scratchModels.length}-tickets.png`, previewWidth: 132, title: `Cartes de galerie · ${scratchModels.length} tickets à gratter` }),
  await createSheet(wheelModels, { filename: `planches-modales-${wheelModels.length}-roues.png`, previewWidth: 208, title: `Aperçus agrandis · ${wheelModels.length} roues` }),
  await createSheet(scratchModels, { filename: `planches-modales-${scratchModels.length}-tickets.png`, previewWidth: 208, title: `Aperçus agrandis · ${scratchModels.length} tickets à gratter` }),
];
const report = { capturedAt: new Date().toISOString(), source: "Ressources catalogue générées depuis CampaignLivePreview en viewport mobile 390×844, puis contrôlées dans le ratio des cartes et modales de la galerie.", sheets };
await writeFile(resolve(outputDir, "contact-sheets-manifest.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
