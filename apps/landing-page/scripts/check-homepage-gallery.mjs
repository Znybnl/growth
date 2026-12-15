import sharp from "sharp";
import { readFile, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = resolve(appDir, "../..");
const productDir = resolve(repoDir, "apps/web-app/src");
const mockupGallery = resolve(repoDir, "docs/design/homepage-redesign/d-plus/mockup-complete/assets/gallery");
const catalog = JSON.parse(await readFile(resolve(appDir, "src/lib/homepage-template-catalog.json"), "utf8"));
const sourceCatalog = JSON.parse(await readFile(resolve(mockupGallery, "catalog.json"), "utf8"));
const renderDir = resolve(repoDir, "docs/design/homepage-redesign/da-08-09/galerie");
const sourceRenders = JSON.parse(await readFile(resolve(renderDir, "catalog-renders-manifest.json"), "utf8"));
const typeSource = await readFile(resolve(productDir, "lib/types.ts"), "utf8");
const hiddenSource = await readFile(resolve(productDir, "lib/beauty-scratch-templates.ts"), "utf8");
const galleryCatalogSource = await readFile(resolve(productDir, "lib/template-gallery-catalog.ts"), "utf8");
const merchantDashboard = await readFile(resolve(productDir, "components/merchant/merchant-dashboard-content.tsx"), "utf8");

const typeBlock = typeSource.match(/export type GamePageTemplateId\s*=([\s\S]*?);/);
const hiddenBlock = hiddenSource.match(/HIDDEN_SCRATCH_TEMPLATE_IDS\s*=\s*\[([\s\S]*?)\]/);
if (!typeBlock || !hiddenBlock) throw new Error("Sources du catalogue produit non reconnues.");
const productIds = [...typeBlock[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
const hiddenIds = [...hiddenBlock[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
const excludedFromGuided = [...hiddenIds, "cosmic-orbit", "sunburst-festival"];
const expected = productIds.filter((id) => !excludedFromGuided.includes(id)).sort();
const expectedRetired = productIds.filter((id) => excludedFromGuided.includes(id)).sort();
// The guided-template filter lives in the shared catalog, not CampaignWizard.
const galleryLoop = galleryCatalogSource.match(/for\s*\(const option of combined\)\s*\{([\s\S]*?)\n\s*\}/)?.[1];
const wheelExclusion = galleryLoop?.split("\n").find((line) => line.includes('gameType === "wheel"') && line.includes("cosmic-orbit"));
for (const id of ["cosmic-orbit", "sunburst-festival"]) {
  if (!wheelExclusion?.includes(`option.id === "${id}"`) || !wheelExclusion.includes("continue")) {
    throw new Error(`L’exclusion guidée de ${id} a changé dans le catalogue canonique. Mettre à jour la galerie après revue.`);
  }
}
if (!merchantDashboard.includes("/campaigns/new/guided")) throw new Error("Le parcours de création par défaut a changé. Réévaluer le périmètre de la galerie.");

if (JSON.stringify([...sourceCatalog.retiredIds].sort()) !== JSON.stringify(expectedRetired) || sourceCatalog.retiredCount !== expectedRetired.length) {
  throw new Error(`Le manifeste des modèles exclus doit contenir : ${expectedRetired.join(", ")}.`);
}
const rendered = sourceRenders.previews.map((item) => item.id).filter((id) => expected.includes(id)).sort();
const mockup = sourceCatalog.templates.map((item) => item.id).sort();
const products = catalog.filter((item) => item.kind !== "marketing");
const marketing = catalog.filter((item) => item.kind === "marketing");
const marketingIds = ["seasonal-forest-gold", "seasonal-festive-gifts", "cafe-botanical-cocoa", "cafe-vanilla-cream", "cafe-orange-espresso", "cafe-terracotta"];
const trimmed = new Map([["scratch-halloween-gold", 1480], ["scratch-christmas-rose", 1480], ["scratch-christmas-natural", 1480], ["scratch-christmas-traditional", 1481], ["halloween-gold", 1386], ["scratch-christmas-champagne", 1481], ["scratch-christmas-noir-or", 1480]]);
const actual = products.map((item) => item.id).sort();
const sourceById = new Map(sourceCatalog.templates.map((item) => [item.id, item]));
for (const [label, ids] of [["galerie applicative", actual], ["manifeste D+", mockup], ["aperçus produits", rendered]]) {
  if (JSON.stringify(ids) !== JSON.stringify(expected)) throw new Error(`${label}: ${ids.length} modèles; attendu ${expected.length} d’après le sélecteur guidé.`);
}
if (new Set(catalog.map((item) => item.id)).size !== catalog.length) throw new Error("Identifiants dupliqués dans la galerie.");
if (JSON.stringify(marketing.map((item) => item.id).sort()) !== JSON.stringify(marketingIds.sort()) || catalog.length !== expected.length + marketingIds.length) throw new Error("Aperçus marketing manquants ou surnuméraires.");
if (sourceCatalog.availableCount !== expected.length) throw new Error(`Le manifeste D+ annonce ${sourceCatalog.availableCount} modèles, attendu ${expected.length}.`);
for (const model of catalog) {
  const path = resolve(appDir, "public", model.preview.replace(/^\/+/, ""));
  const rendered = sourceRenders.previews.find((item) => item.id === model.id);
  const [copy, metadata] = await Promise.all([
    stat(path),
    sharp(path).metadata(),
  ]);
  if (metadata.format !== "webp" || metadata.width !== model.width || metadata.height !== model.height) throw new Error(`Dimensions de miniature incohérentes pour ${model.id}.`);
  if (model.previewHighRes) {
    const highResPath = resolve(appDir, "public", model.previewHighRes.replace(/^\/+/, ""));
    const [highRes, highResMetadata] = await Promise.all([stat(highResPath), sharp(highResPath).metadata()]);
    const thumbnailRatio = model.width / model.height;
    const highResRatio = model.previewHighResWidth / model.previewHighResHeight;
    if (metadata.format !== "webp"
      || metadata.width !== model.width
      || metadata.height !== model.height
      || highResMetadata.format !== "webp"
      || highResMetadata.width !== model.previewHighResWidth
      || highResMetadata.height !== model.previewHighResHeight
      || Math.abs(thumbnailRatio - highResRatio) > 0.001
      || highRes.size <= copy.size) {
      throw new Error(`Miniature et aperçu HD incohérents pour ${model.id}.`);
    }
  } else if (trimmed.has(model.id)) {
    if (!rendered || model.height !== trimmed.get(model.id) || !model.preview.endsWith("-trimmed.webp")) throw new Error(`Recadrage incohérent pour ${model.id}.`);
  } else if (model.kind !== "marketing") {
    if (!rendered) throw new Error(`Manifeste de rendu incomplet pour ${model.id}.`);
    const source = await stat(resolve(renderDir, rendered.file));
    if (source.size !== copy.size) throw new Error(`Aperçu optimisé divergent pour ${model.id}.`);
    if (copy.size !== rendered.bytes || metadata.width !== rendered.width || metadata.height !== rendered.height || model.width !== rendered.width || model.height !== rendered.height) {
      throw new Error(`Dimensions ou poids incohérents pour ${model.id}.`);
    }
  }
  if (model.id === "scratch-christmas-evergreen" && (!rendered?.trimmedBottomPx || metadata.height >= 1688)) {
    throw new Error("Vert bouteille & rubans doit conserver le recadrage de sa bande de canevas vide.");
  }
  const sector = model.kind === "marketing" ? (["seasonal-forest-gold", "seasonal-festive-gifts"].includes(model.id) ? "retail" : "restaurant") : sourceById.get(model.id)?.business;
  if (!sector || JSON.stringify(model.sectors) !== JSON.stringify([sector])) {
    throw new Error(`Le filtre sectoriel de ${model.id} ne correspond pas au secteur du modèle produit.`);
  }
  if (!model.name || !model.description || !["wheel", "scratch"].includes(model.gameType)) throw new Error(`Métadonnées incomplètes pour ${model.id}.`);
}
const totalBytes = await Promise.all(catalog.map((model) => stat(resolve(appDir, "public", model.preview.replace(/^\/+/, ""))).then((item) => item.size))).then((sizes) => sizes.reduce((sum, size) => sum + size, 0));
const highResBytes = await Promise.all(catalog.filter((model) => model.previewHighRes).map((model) => stat(resolve(appDir, "public", model.previewHighRes.replace(/^\/+/, ""))).then((item) => item.size))).then((sizes) => sizes.reduce((sum, size) => sum + size, 0));
process.stdout.write(`Catalogue cohérent : ${catalog.length} modèles (${catalog.filter((item) => item.gameType === "wheel").length} roues, ${catalog.filter((item) => item.gameType === "scratch").length} tickets), ${totalBytes} octets de miniatures, ${highResBytes} octets d’aperçus HD chargés à la demande.\n`);
