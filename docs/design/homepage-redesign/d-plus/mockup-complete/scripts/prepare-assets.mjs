import sharp from "sharp";
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const mockup = resolve(scriptDir, "..");
const dplus = resolve(mockup, "..");
const repository = resolve(mockup, "../../../../..");
const resources = resolve(dplus, "resources");
const merchant = resolve(resources, "merchant");
const demos = resolve(resources, "demos");
const photoSource = resolve(resources, "photos/source");
const optimized = resolve(resources, "photos/optimized");
const publicImages = resolve(repository, "apps/landing-page/public/images");
const assets = resolve(mockup, "assets");

await mkdir(assets, { recursive: true });
await mkdir(resolve(assets, "fonts"), { recursive: true });
await mkdir(resolve(assets, "motifs"), { recursive: true });

const outputs = [];
async function save(name, pipeline) {
  const destination = resolve(assets, name);
  await mkdir(dirname(destination), { recursive: true });
  await pipeline.toFile(destination);
  const metadata = await sharp(destination).metadata();
  outputs.push({ file: name.replaceAll("\\", "/"), width: metadata.width, height: metadata.height, format: metadata.format, bytes: (await stat(destination)).size });
}
async function webp(name, input, quality = 92) {
  await save(name, sharp(input).webp({ quality, effort: 6, smartSubsample: true }));
}
async function cropWebp(name, input, crop, quality = 93) {
  await save(name, sharp(input).extract(crop).webp({ quality, effort: 6, smartSubsample: true }));
}

// Recompose VIS-11 on the original generated photograph. The app screenshot
// is embedded unchanged as pixels, with an affine perspective fit and a mask
// kept inside the physical display. The white-on-white lower edge was the
// source of the earlier mobile overhang.
const phoneBase = resolve(photoSource, "vis-11-boutique-smartphone.png");
const screen = resolve(demos, "boutique-wheel-screen-source-for-vis11.png");
const phoneMeta = await sharp(phoneBase).metadata();
const warpedScreen = await sharp(screen)
  .resize({ width: 179, height: 375, fit: "fill" })
  .affine([1, -0.05, 0.045, 1], { background: { r: 0, g: 0, b: 0, alpha: 0 }, interpolator: sharp.interpolators.nohalo })
  .png()
  .toBuffer({ resolveWithObject: true });
const screenLayer = await sharp({ create: { width: phoneMeta.width, height: phoneMeta.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: warpedScreen.data, left: 798, top: 231 }])
  .png()
  .toBuffer();
const screenMask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${phoneMeta.width}" height="${phoneMeta.height}" viewBox="0 0 ${phoneMeta.width} ${phoneMeta.height}"><path fill="#fff" d="M840 230 Q819 230 817 251 L799 582 Q797 604 819 606 L953 614 Q975 615 977 593 L991 267 Q993 244 971 243 Z"/></svg>`);
const clippedLayer = await sharp(screenLayer)
  .composite([{ input: screenMask, blend: "dest-in" }])
  .png()
  .toBuffer();
await sharp(phoneBase).composite([{ input: clippedLayer }]).png().toFile(resolve(photoSource, "vis-11-boutique-smartphone-composite.png"));

// Re-render corrected photo variants using the approved original crops.
const corrected = resolve(photoSource, "vis-11-boutique-smartphone-composite.png");
await save("photos/vis-11-desktop.webp", sharp(corrected).resize(1440, 960, { fit: "cover", position: "attention" }).webp({ quality: 82, effort: 6 }));
await save("photos/vis-11-mobile.webp", sharp(corrected).extract({ left: 358, top: 0, width: 820, height: 1024 }).resize(960, 1200, { fit: "fill" }).webp({ quality: 84, effort: 6 }));

for (const [id, base] of [
  ["vis-10", "vis-10-cafe-dessert-handoff"],
  ["vis-30", "vis-30-cafe-reward"],
  ["vis-31", "vis-31-beauty-reward-handoff"],
  ["vis-32", "vis-32-boutique-gift-handoff"],
  ["vis-33", "vis-33-cafe-interior"],
  ["vis-34", "vis-34-beauty-interior"],
  ["vis-35", "vis-35-boutique-interior"],
]) {
  const desktopSource = resolve(optimized, "desktop", `${base}.webp`);
  const mobileSource = resolve(optimized, "mobile", `${base}.webp`);
  await webp(`photos/${id}-desktop.webp`, desktopSource, 88);
  await webp(`photos/${id}-mobile.webp`, mobileSource, 88);
}

for (const [name, sourceName] of [
  ["model-nude-elegance.webp", "game-nude-elegance.webp"],
  ["model-classique.webp", "game-restaurant.webp"],
  ["model-beauty-pop.webp", "game-beauty-pop.webp"],
  ["model-confetti.webp", "game-commerce.webp"],
  ["model-botanique-premium.webp", "game-botanique.webp"],
  ["model-halloween.webp", "game-halloween.webp"],
  ["model-lilas-soin-doux.webp", "game-lilas.webp"],
  ["model-noel-traditionnel.webp", "game-christmas.webp"],
  ["model-noir-or-signature.webp", "game-noir-or-ticket.webp"],
  ["model-noir-or-wheel.webp", "game-noir-or-wheel.webp"],
  ["model-nude-or-wheel.webp", "game-nude-wheel.webp"],
]) await webp(`gallery/${name}`, resolve(publicImages, sourceName), 93);

await webp("demo/wheel-restaurant.webp", resolve(demos, "restaurant-wheel-before.png"), 94);
await webp("demo/wheel-retail.webp", resolve(demos, "boutique-wheel-before.png"), 94);
await webp("demo/scratch-retail.webp", resolve(demos, "boutique-scratch-before.png"), 94);
await cropWebp("demo/gain-confirmation.webp", resolve(demos, "gain-confirmation-phone.png"), { left: 25, top: 137, width: 262, height: 502 }, 96);
await webp("demo/gain-email.webp", resolve(demos, "simulated-gain-email-screen.png"), 96);

// Meaningful, readable crops from the authentic merchant interface captures.
await cropWebp("merchant/dashboard.webp", resolve(merchant, "vis-24-dashboard-desktop.png"), { left: 260, top: 74, width: 1320, height: 650 }, 96);
await cropWebp("merchant/dashboard-overview.webp", resolve(merchant, "vis-24-dashboard-desktop.png"), { left: 323, top: 238, width: 1200, height: 470 }, 96);
await cropWebp("merchant/dashboard-mobile.webp", resolve(merchant, "vis-24-dashboard-mobile.png"), { left: 0, top: 64, width: 390, height: 780 }, 97);
await cropWebp("merchant/editor-appearance.webp", resolve(merchant, "vis-25-appearance-step-desktop.png"), { left: 260, top: 170, width: 1330, height: 800 }, 96);
await cropWebp("merchant/editor-appearance-mobile.webp", resolve(merchant, "vis-25-appearance-step-mobile.png"), { left: 0, top: 180, width: 390, height: 650 }, 96);
await cropWebp("merchant/rewards-config.webp", resolve(merchant, "vis-26-rewards-config-complete-desktop.png"), { left: 285, top: 335, width: 1020, height: 1035 }, 96);
await cropWebp("merchant/rewards-config-mobile.webp", resolve(merchant, "vis-26-rewards-config-list-mobile.png"), { left: 15, top: 440, width: 360, height: 400 }, 97);
await cropWebp("merchant/rewards-validity-mobile.webp", resolve(merchant, "vis-26-rewards-config-validity-mobile.png"), { left: 15, top: 280, width: 360, height: 540 }, 97);
await cropWebp("merchant/poster-builder.webp", resolve(merchant, "vis-27-poster-generator-desktop.png"), { left: 265, top: 240, width: 1320, height: 780 }, 96);
await cropWebp("merchant/poster-builder-mobile.webp", resolve(merchant, "vis-27-poster-generator-mobile.png"), { left: 10, top: 250, width: 370, height: 570 }, 97);
await webp("merchant/gains.webp", resolve(merchant, "vis-28-gains-results.png"), 96);
await cropWebp("merchant/gains-status-redeem.webp", resolve(merchant, "vis-28-gains-results.png"), { left: 180, top: 0, width: 900, height: 564 }, 96);
await webp("merchant/gains-mobile-redeemed.webp", resolve(merchant, "vis-28-gains-results-mobile-redeemed.png"), 97);
await webp("merchant/gains-mobile-pending.webp", resolve(merchant, "vis-28-gains-results-mobile-pending.png"), 97);
await cropWebp("merchant/consent-row-opted-in.webp", resolve(merchant, "vis-29-contacts-mobile.png"), { left: 0, top: 545, width: 324, height: 55 }, 97);
await cropWebp("merchant/consent-row-no.webp", resolve(merchant, "vis-29-contacts-mobile.png"), { left: 0, top: 1750, width: 324, height: 55 }, 97);

// Real A4/A5 production exports, scaled for preview only; QR destinations are .test.
await save("merchant/poster-a4-preview.webp", sharp(resolve(merchant, "vis-27-poster-export-a4.png")).resize({ width: 620 }).webp({ quality: 94, effort: 6 }));
await save("merchant/poster-a5-preview.webp", sharp(resolve(merchant, "vis-27-poster-export-a5.png")).resize({ width: 620 }).webp({ quality: 94, effort: 6 }));

for (const font of ["inter-latin.woff2", "playfair-display-regular.ttf", "OFL-Playfair-Display.txt"]) {
  await copyFile(resolve(dplus, "fonts", font), resolve(assets, "fonts", font));
}
for (const motif of ["orbite-clair.svg", "orbite-mini.svg", "orbite-prune.svg"]) {
  await copyFile(resolve(dplus, "motifs", motif), resolve(assets, "motifs", motif));
}

const manifest = { generatedAt: new Date().toISOString(), note: "Crops optimized specifically for the isolated D+ static mockup. Merchant screens are authentic local captures with synthetic data; all photography is illustrative.", assets: outputs };
await writeFile(resolve(mockup, "assets-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
process.stdout.write(`${JSON.stringify({ count: outputs.length, totalBytes: outputs.reduce((sum, item) => sum + item.bytes, 0), outputs }, null, 2)}\n`);
