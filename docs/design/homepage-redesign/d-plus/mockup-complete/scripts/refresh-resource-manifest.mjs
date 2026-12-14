import { createHash } from "node:crypto";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const resources = resolve(scriptDir, "../../resources");
const manifestPath = resolve(resources, "asset-manifest.json");
const previous = JSON.parse(await readFile(manifestPath, "utf8"));
const origins = new Map(previous.assets.map((asset) => [asset.path, asset.origin]));
const captured = [
  ["merchant/vis-25-appearance-settings-desktop.png", "authentic local Okado capture; settings UI; synthetic account data only"],
  ["merchant/vis-25-appearance-settings-mobile.png", "authentic local Okado mobile capture; settings UI; synthetic account data only"],
  ["merchant/vis-25-appearance-step-desktop.png", "authentic local Okado capture; Appearance step and selected game preview; synthetic account data only"],
  ["merchant/vis-25-appearance-step-mobile.png", "authentic local Okado mobile capture; Appearance step and selected game preview; synthetic account data only"],
  ["merchant/vis-25-appearance-step.png", "authentic local Okado capture; intermediate source for the Appearance step; synthetic account data only"],
  ["merchant/vis-26-rewards-config-complete-desktop.png", "authentic local Okado capture; complete fictitious five-prize configuration with probabilities, stock, costs and conditions"],
  ["merchant/vis-26-rewards-config-complete-mobile.png", "authentic local Okado mobile capture; complete fictitious five-prize configuration with probabilities, stock, costs and conditions"],
  ["merchant/vis-26-rewards-config-list-mobile.png", "authentic local Okado mobile capture; prize list with synthetic configuration values"],
  ["merchant/vis-26-rewards-config-validity-mobile.png", "authentic local Okado mobile capture; prize validity settings with synthetic configuration values"],
  ["merchant/vis-28-gains-results-mobile-pending.png", "authentic local Okado mobile capture; pending prize and consent fixture; reserved .test email only"],
  ["merchant/vis-28-gains-results-mobile-redeemed.png", "authentic local Okado mobile capture; redeemed prize and consent fixture; reserved .test email only"],
  ["merchant/vis-28-gains-results-mobile.png", "authentic local Okado mobile capture; synthetic results fixture; reserved .test email only"],
].forEach(([path, origin]) => origins.set(path, origin));

async function imageFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await imageFiles(path));
    else if (/\.(avif|jpe?g|png|svg|webp)$/i.test(entry.name)) files.push(path);
  }
  return files;
}

const assets = [];
for (const filename of await imageFiles(resources)) {
  const path = relative(resources, filename).replaceAll("\\", "/");
  const origin = origins.get(path);
  if (!origin) throw new Error(`Missing provenance note for ${path}`);
  const [metadata, bytes, file] = await Promise.all([
    sharp(filename).metadata(),
    stat(filename),
    readFile(filename),
  ]);
  assets.push({
    path,
    format: metadata.format ?? extname(filename).slice(1),
    width: metadata.width,
    height: metadata.height,
    bytes: bytes.size,
    sha256: createHash("sha256").update(file).digest("hex"),
    origin,
  });
}
assets.sort((a, b) => a.path.localeCompare(b.path));
await writeFile(manifestPath, `${JSON.stringify({ generated_at: "2026-12-03", assets }, null, 2)}\n`, "utf8");
process.stdout.write(`Updated ${assets.length} resource image records with dimensions, bytes, SHA-256 and provenance.\n`);
