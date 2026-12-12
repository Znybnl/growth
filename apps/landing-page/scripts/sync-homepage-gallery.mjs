import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = resolve(appDir, "../..");
const productDir = resolve(repoDir, "apps/web-app/src");
const mockupGallery = resolve(repoDir, "docs/design/homepage-redesign/d-plus/mockup-complete/assets/gallery");
const renderDir = resolve(repoDir, "docs/design/homepage-redesign/da-08-09/galerie");
const publicGallery = resolve(appDir, "public/images/homepage/catalog");
const appCatalogFile = resolve(appDir, "src/lib/homepage-template-catalog.json");
const mockupCatalog = JSON.parse(await readFile(resolve(mockupGallery, "catalog.json"), "utf8"));
const renderManifest = JSON.parse(await readFile(resolve(renderDir, "catalog-renders-manifest.json"), "utf8"));
const productTypeSource = await readFile(resolve(productDir, "lib/types.ts"), "utf8");
const hiddenScratchSource = await readFile(resolve(productDir, "lib/beauty-scratch-templates.ts"), "utf8");
const wizardSource = await readFile(resolve(productDir, "components/merchant/campaign-wizard.tsx"), "utf8");

const typeBlock = productTypeSource.match(/export type GamePageTemplateId\s*=([\s\S]*?);/);
if (!typeBlock) throw new Error("Impossible de lire GamePageTemplateId dans le produit.");
const productIds = [...typeBlock[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
const hiddenBlock = hiddenScratchSource.match(/HIDDEN_SCRATCH_TEMPLATE_IDS\s*=\s*\[([\s\S]*?)\]/);
if (!hiddenBlock) throw new Error("Impossible de lire les modèles de tickets retirés des sélecteurs.");
const hiddenScratchIds = [...hiddenBlock[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
for (const id of ["cosmic-orbit", "sunburst-festival"]) {
  if (!wizardSource.includes(`template.id !== "${id}"`)) {
    throw new Error(`Le parcours guidé a changé la disponibilité de ${id}; réévaluer le manifeste avant synchronisation.`);
  }
}
const unavailableInGuidedCreation = [...hiddenScratchIds, "cosmic-orbit", "sunburst-festival"];
const expectedIds = productIds.filter((id) => !unavailableInGuidedCreation.includes(id)).sort();
const expectedRetiredIds = productIds.filter((id) => unavailableInGuidedCreation.includes(id)).sort();
const sourceTemplates = mockupCatalog.templates.filter((template) => !template.status || template.status !== "existing_campaign");
const sourceIds = sourceTemplates.map((template) => template.id).sort();
if (JSON.stringify(sourceIds) !== JSON.stringify(expectedIds)) {
  throw new Error(`Écart entre le sélecteur guidé et la galerie D+: attendus ${expectedIds.length} (${expectedIds.join(", ")}); présents ${sourceIds.length} (${sourceIds.join(", ")}).`);
}
if (mockupCatalog.availableCount !== expectedIds.length) {
  throw new Error(`Le manifeste D+ annonce ${mockupCatalog.availableCount} modèles, le sélecteur guidé en expose ${expectedIds.length}.`);
}
if (JSON.stringify([...mockupCatalog.retiredIds].sort()) !== JSON.stringify(expectedRetiredIds) || mockupCatalog.retiredCount !== expectedRetiredIds.length) {
  throw new Error(`Le manifeste D+ ne correspond plus aux ${expectedRetiredIds.length} modèles exclus des sélecteurs guidés.`);
}
const renderById = new Map(renderManifest.previews.map((preview) => [preview.id, preview]));
const featuredIds = ["beauty-pop", "travel-scratch-roadtrip", "restaurant-pop", "scratch-christmas-evergreen"];
const featuredTemplates = featuredIds.map((id) => sourceTemplates.find((template) => template.id === id));
if (featuredTemplates.some((template) => !template)) throw new Error("Un modèle phare est absent du catalogue.");
const seasonPattern = /christmas|halloween|no[eë]l/i;
const sectorOf = (template) => template.business === "travel" ? "travel" : template.business === "beauty" ? "beauty" : "general";
const isSeasonal = (template) => seasonPattern.test(`${template.id} ${template.name}`);
const remaining = sourceTemplates.filter((template) => !featuredIds.includes(template.id));
const variedOrder = (templates) => {
  const pending = [...templates];
  const ordered = [];
  while (pending.length) {
    const recent = ordered.slice(-3);
    const previous = ordered.at(-1);
    let bestIndex = 0;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (let index = 0; index < pending.length; index += 1) {
      const candidate = pending[index];
      const score =
        (candidate.gameType !== previous?.gameType ? 6 : -2) +
        (recent.some((item) => sectorOf(item) !== sectorOf(candidate)) ? 5 : -1) +
        (recent.slice(-2).some(isSeasonal) ? (isSeasonal(candidate) ? -7 : 3) : (isSeasonal(candidate) ? 2 : 0)) +
        (candidate.name !== previous?.name ? 1 : -2);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    }
    ordered.push(pending.splice(bestIndex, 1)[0]);
  }
  return ordered;
};
const travelTemplates = variedOrder(remaining.filter((template) => sectorOf(template) === "travel"));
const otherTemplates = variedOrder(remaining.filter((template) => sectorOf(template) !== "travel"));
const travelCount = travelTemplates.length;
const remainder = [];
for (let index = 0; index < remaining.length; index += 1) {
  const placeTravel =
    Math.round(((index + 1) * travelCount) / remaining.length) >
    Math.round((index * travelCount) / remaining.length);
  remainder.push(placeTravel && travelTemplates.length ? travelTemplates.shift() : otherTemplates.shift());
}
const orderedTemplates = [...featuredTemplates, ...remainder];
if (orderedTemplates.length !== expectedIds.length) throw new Error("La sélection initiale contient un modèle absent du catalogue.");

await mkdir(publicGallery, { recursive: true });
const output = [];
for (const template of orderedTemplates) {
  const rendered = renderById.get(template.id);
  if (!rendered) throw new Error(`Aucun aperçu produit authentique pour ${template.id}.`);
  const source = resolve(renderDir, rendered.file);
  const destination = resolve(publicGallery, `catalog-${template.id}.webp`);
  await copyFile(source, destination);
  output.push({
    id: template.id,
    name: template.name,
    gameType: template.gameType,
    business: template.business,
    sectors: [template.business],
    description: template.description,
    previewBackground: template.background,
    preview: `/images/homepage/catalog/catalog-${template.id}.webp`,
    width: rendered.width,
    height: rendered.height,
  });
}
await writeFile(appCatalogFile, `${JSON.stringify(output, null, 2)}\n`, "utf8");
process.stdout.write(`Galerie synchronisée : ${output.length} modèles, ${output.filter((item) => item.gameType === "wheel").length} roues, ${output.filter((item) => item.gameType === "scratch").length} tickets.\n`);
