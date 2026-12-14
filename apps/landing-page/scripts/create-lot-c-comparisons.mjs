import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const docsDirectory = resolve(repoDirectory, "docs/design/homepage-redesign");
const outputDirectory = resolve(docsDirectory, "creative-editorial/lot-c/captures/comparisons");
const approvedDirectory = resolve(docsDirectory, "owner-recipe-final/captures/sections");
const baselineDirectory = resolve(docsDirectory, "creative-editorial/lot-c/captures/baseline-897a041");
const candidateDirectory = resolve(docsDirectory, "creative-editorial/lot-c/captures/final-bf4c2a2");
const panelWidth = 420;
const gap = 24;
const margin = 32;
const headerHeight = 112;
const labels = ["Maquette D+ approuvée", "Landing avant le lot C · 897a041", "Landing après le lot C · bf4c2a2"];

await mkdir(outputDirectory, { recursive: true });

function labelSvg(title, imageHeight) {
  const width = panelWidth * 3 + gap * 2 + margin * 2;
  const height = headerHeight + imageHeight + margin;
  const text = labels.map((label, index) => {
    const x = margin + index * (panelWidth + gap) + panelWidth / 2;
    return `<text x="${x}" y="83" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-weight="700" fill="#211326">${label}</text>`;
  }).join("");
  return { width, height, svg: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#FAF7F2"/><text x="${margin}" y="38" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="#211326">${title}</text>${text}</svg>`) };
}

async function screenshotBuffer(path, crop) {
  const image = sharp(path);
  if (crop) image.extract(crop);
  return image.resize({ width: panelWidth }).png().toBuffer();
}

async function compose(name, title, paths, crops = [null, null, null]) {
  const images = await Promise.all(paths.map((path, index) => screenshotBuffer(path, crops[index])));
  const heights = await Promise.all(images.map(async (buffer) => (await sharp(buffer).metadata()).height));
  const imageHeight = Math.max(...heights);
  const layout = labelSvg(title, imageHeight);
  const overlays = images.map((input, index) => ({
    input,
    left: margin + index * (panelWidth + gap),
    top: headerHeight,
  }));
  await sharp(layout.svg).composite(overlays).png({ compressionLevel: 9 }).toFile(resolve(outputDirectory, name));
}

const approvedRewardsDesktop = resolve(approvedDirectory, "fonctionnalites-1440.png");
const approvedRewardsMobile = resolve(approvedDirectory, "fonctionnalites-390.png");
const approvedSectorsDesktop = resolve(approvedDirectory, "cas-usage-1440.png");
const approvedSectorsMobile = resolve(approvedDirectory, "cas-usage-390.png");
const previousRewardsDesktop = resolve(baselineDirectory, "1440x900-fonctionnalites.webp");
const previousRewardsMobile = resolve(baselineDirectory, "390x844-fonctionnalites.webp");
const previousSectorsDesktop = resolve(baselineDirectory, "1440x900-cas-usage.webp");
const previousSectorsMobile = resolve(baselineDirectory, "390x844-cas-usage.webp");
const nextRewardsDesktop = resolve(candidateDirectory, "1440x900-fonctionnalites.webp");
const nextRewardsMobile = resolve(candidateDirectory, "390x844-fonctionnalites.webp");
const nextSectorsDesktop = resolve(candidateDirectory, "1440x900-cas-usage.webp");
const nextSectorsMobile = resolve(candidateDirectory, "390x844-cas-usage.webp");
const previousVisibilityDesktop = resolve(baselineDirectory, "1440x900-local-visibility.webp");
const nextVisibilityDesktop = resolve(candidateDirectory, "1440x900-local-visibility.webp");
const previousVisibilityMobile = resolve(baselineDirectory, "390x844-local-visibility.webp");
const nextVisibilityMobile = resolve(candidateDirectory, "390x844-local-visibility.webp");

const desktopDplusCrop = { left: 0, top: 620, width: 1160, height: 245 };
const mobileDplusCrop = { left: 0, top: 795, width: 350, height: 365 };

await compose("rewards-desktop.png", "Récompenses et bibliothèque · desktop", [approvedRewardsDesktop, previousRewardsDesktop, nextRewardsDesktop]);
await compose("rewards-mobile.png", "Récompenses et bibliothèque · mobile", [approvedRewardsMobile, previousRewardsMobile, nextRewardsMobile]);
await compose("sectors-desktop.png", "Secteurs et visibilité locale · desktop", [approvedSectorsDesktop, previousSectorsDesktop, nextSectorsDesktop]);
await compose("sectors-mobile.png", "Secteurs et visibilité locale · mobile", [approvedSectorsMobile, previousSectorsMobile, nextSectorsMobile]);
await compose("visibility-desktop.png", "Visibilité locale · desktop", [approvedSectorsDesktop, previousVisibilityDesktop, nextVisibilityDesktop], [desktopDplusCrop, null, null]);
await compose("visibility-mobile.png", "Visibilité locale · mobile", [approvedSectorsMobile, previousVisibilityMobile, nextVisibilityMobile], [mobileDplusCrop, null, null]);

console.log(`Six comparatifs écrits dans ${outputDirectory}`);
