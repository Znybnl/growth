import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(scriptDir, "captures/glossy-palette-v2");
const publicDir = resolve(scriptDir, "../../../../../apps/landing-page/public/images/homepage/hero");
const previewUrl = process.argv[2] ?? "http://localhost:3308/dev/template-rendering-proof";
const palette = {
  brand: "Maison Sépia",
  business: "retail",
  background: "#fffcf9",
  ink: "#24142a",
  wheelPrimary: "#5d2a6e",
  wheelSecondary: "#e9d8f9",
  button: "#5d2a6e",
  buttonText: "#ffffff",
  font: "playfair",
  headline: "Une surprise à découvrir",
};

async function captureGame(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  const page = await context.newPage();
  const url = new URL(previewUrl);
  url.search = new URLSearchParams({ mode: "catalog-mobile", template: "signature-glossy", ...palette }).toString();
  const response = await page.goto(url.toString(), { waitUntil: "domcontentloaded", timeout: 60000 });
  if (!response?.ok()) throw new Error(`Le rendu Glossy est indisponible (${response?.status() ?? "sans réponse"}).`);
  await page.getByText(palette.brand, { exact: true }).waitFor({ state: "visible", timeout: 30000 });
  await page.getByTestId("game-wheel-frame").waitFor({ state: "visible", timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((portal) => portal.remove()));
  const metrics = await page.evaluate(() => ({
    viewport: { width: innerWidth, height: innerHeight },
    documentWidth: document.documentElement.scrollWidth,
    fonts: document.fonts.status,
    brokenImages: [...document.images].filter((image) => !image.complete || image.naturalWidth === 0).length,
  }));
  if (metrics.viewport.width !== 390 || metrics.viewport.height !== 844 || metrics.documentWidth !== 390 ||
      metrics.fonts !== "loaded" || metrics.brokenImages !== 0) {
    throw new Error(`Le rendu Glossy est incomplet (${JSON.stringify(metrics)}).`);
  }
  const png = await page.locator("main").screenshot({ type: "png", animations: "disabled", timeout: 30000 });
  await context.close();
  return png;
}

async function capturePoster(browser) {
  const context = await browser.newContext({
    viewport: { width: 1500, height: 1100 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  const page = await context.newPage();
  const url = new URL(previewUrl);
  url.search = new URLSearchParams({ mode: "poster-defaults", business: "retail", brand: palette.brand }).toString();
  const response = await page.goto(url.toString(), { waitUntil: "domcontentloaded", timeout: 60000 });
  if (!response?.ok()) throw new Error(`L’éditeur d’affiche est indisponible (${response?.status() ?? "sans réponse"}).`);
  await page.getByRole("heading", { name: "Affiche A4 / A5", exact: true }).waitFor({ state: "visible", timeout: 30000 });

  const elegance = page.getByRole("button", { name: /^Élégance/ });
  const poster = page.getByAltText("Prévisualisation affiche");
  const initialPreviewSrc = await poster.getAttribute("src");
  await elegance.click();
  await page.waitForFunction(() => [...document.querySelectorAll("button[aria-pressed]")].some((button) =>
    button.textContent?.includes("Élégance") && button.getAttribute("aria-pressed") === "true"));
  const textareas = page.locator("textarea");
  await textareas.nth(0).fill(palette.headline);
  await textareas.nth(1).fill("Scannez et jouez pour tenter de gagner −10 % à votre prochaine visite.");
  await page.locator("fieldset input[type='checkbox']").check();
  await page.waitForFunction(() => ![...document.querySelectorAll('[role="status"]')].some((message) =>
    message.textContent?.includes("Mise à jour de l’aperçu")));
  await page.waitForFunction((previous) => {
    const image = document.querySelector('img[alt="Prévisualisation affiche"]');
    return Boolean(image?.getAttribute("src") && image.getAttribute("src") !== previous);
  }, initialPreviewSrc);
  await page.evaluate(() => document.fonts.ready);
  await poster.evaluate((image) => image.decode());

  const dataUrl = await poster.evaluate(async (image) => {
    const blob = await fetch(image.currentSrc).then((result) => result.blob());
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("La prévisualisation de l’affiche ne peut pas être lue."));
      reader.readAsDataURL(blob);
    });
  });
  const base64 = String(dataUrl).split(",")[1];
  if (!base64) throw new Error("Le rendu réel de l’affiche ne contient pas d’image exportable.");
  const png = Buffer.from(base64, "base64");
  const metadata = await sharp(png).metadata();
  if (metadata.width !== 794 || metadata.height !== 1123 || metadata.format !== "png") {
    throw new Error(`L’affiche générée a des dimensions inattendues (${JSON.stringify(metadata)}).`);
  }
  await context.close();
  return png;
}

function deviceSvg(screenshot, width, height) {
  const inset = 12;
  const screenWidth = width - inset * 2;
  const screenHeight = Math.round(screenWidth * 844 / 390);
  const deviceHeight = screenHeight + 28;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${deviceHeight}" viewBox="0 0 ${width} ${deviceHeight}">
    <defs><clipPath id="screen"><rect x="${inset}" y="14" width="${screenWidth}" height="${screenHeight}" rx="28"/></clipPath><filter id="shadow" x="-30%" y="-15%" width="160%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="17" flood-color="#2b2630" flood-opacity=".2"/></filter></defs>
    <rect x="1" y="1" width="${width - 2}" height="${deviceHeight - 2}" rx="42" fill="#211e23" filter="url(#shadow)"/>
    <image x="${inset}" y="14" width="${screenWidth}" height="${screenHeight}" preserveAspectRatio="none" href="data:image/png;base64,${screenshot.toString("base64")}" clip-path="url(#screen)"/>
    <rect x="${Math.round(width / 2 - 30)}" y="7" width="60" height="5" rx="3" fill="#151318"/>
  </svg>`;
}

function boardSvg(gamePng, posterPng) {
  const phone = Buffer.from(deviceSvg(gamePng, 366, 800)).toString("base64");
  const paletteItems = [
    ["Violet signature", "#6C00F6"],
    ["Prune Glossy", "#5D2A6E"],
    ["Lilas porcelaine", "#E9D8F9"],
    ["Ivoire doux", "#FFFCF9"],
    ["Champagne", "#D8B875"],
  ];
  const swatches = paletteItems.map(([label, color], index) => {
    const y = 674 + index * 52;
    return `<rect x="1090" y="${y}" width="34" height="34" rx="10" fill="${color}" ${index === 2 ? 'stroke="#d8cfc6"' : ""}/><text x="1146" y="${y + 23}" fill="#51434e" font-family="Arial,sans-serif" font-size="20">${label} · ${color}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1220" viewBox="0 0 1600 1220">
    <defs><filter id="shadow" x="-25%" y="-20%" width="150%" height="150%"><feDropShadow dx="0" dy="15" stdDeviation="18" flood-color="#392a3d" flood-opacity=".14"/></filter></defs>
    <rect width="1600" height="1220" fill="#fffcf9"/><circle cx="1220" cy="520" r="410" fill="#e9d8f9" opacity=".58"/><circle cx="520" cy="110" r="300" fill="#fff8e9" opacity=".86"/>
    <text x="94" y="86" fill="#6c00f6" font-family="Arial,sans-serif" font-size="18" font-weight="700" letter-spacing="3">OKADO · HERO GLOSSY</text>
    <text x="94" y="165" fill="#302039" font-family="Georgia,serif" font-size="58">Maison Sépia</text>
    <text x="98" y="211" fill="#625368" font-family="Arial,sans-serif" font-size="22">Une surprise à découvrir · −10 % à la prochaine visite</text>
    <rect x="70" y="260" width="402" height="862" rx="34" fill="#ffffff" filter="url(#shadow)"/><image x="88" y="278" width="366" height="800" preserveAspectRatio="xMidYMid meet" href="data:image/svg+xml;base64,${phone}"/>
    <text x="271" y="1160" text-anchor="middle" fill="#625368" font-family="Arial,sans-serif" font-size="17" font-weight="700">JEU SIGNATURE GLOSSY</text>
    <rect x="562" y="290" width="374" height="529" rx="18" fill="#ffffff" filter="url(#shadow)"/><image x="574" y="302" width="350" height="505" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${posterPng.toString("base64")}"/>
    <text x="749" y="853" text-anchor="middle" fill="#625368" font-family="Arial,sans-serif" font-size="17" font-weight="700">AFFICHE A4 · ÉLÉGANCE</text>
    <rect x="1004" y="290" width="510" height="270" rx="24" fill="#fffdf9" filter="url(#shadow)"/>
    <text x="1044" y="348" fill="#6c00f6" font-family="Arial,sans-serif" font-size="16" font-weight="700" letter-spacing="2">PALETTE ACCORDÉE</text>
    <text x="1044" y="398" fill="#302039" font-family="Georgia,serif" font-size="29">Violet, lilas et ivoire</text>
    <text x="1044" y="440" fill="#625368" font-family="Arial,sans-serif" font-size="18">Le violet Okado signe les actions ; la roue</text>
    <text x="1044" y="470" fill="#625368" font-family="Arial,sans-serif" font-size="18">Glossy associe prune et lilas. L’affiche</text>
    <text x="1044" y="500" fill="#625368" font-family="Arial,sans-serif" font-size="18">Élégance apporte l’ivoire et le champagne.</text>
    <rect x="1004" y="590" width="510" height="385" rx="24" fill="#ffffff" filter="url(#shadow)"/>
    <text x="1044" y="650" fill="#6c00f6" font-family="Arial,sans-serif" font-size="16" font-weight="700" letter-spacing="2">COULEURS</text>${swatches}
    <text x="94" y="1190" fill="#625368" font-family="Arial,sans-serif" font-size="13">Rendu du vrai éditeur et de la prévisualisation Okado · le QR de la fixture pointe vers localhost et n’est pas opérationnel en production.</text>
  </svg>`;
}

await Promise.all([
  mkdir(outputDir, { recursive: true }),
  mkdir(publicDir, { recursive: true }),
]);
const browser = await chromium.launch({ headless: true });
try {
  const gamePng = await captureGame(browser);
  const posterPng = await capturePoster(browser);
  const boardPng = await sharp(Buffer.from(boardSvg(gamePng, posterPng))).png().toBuffer();
  await Promise.all([
    writeFile(resolve(outputDir, "game-signature-glossy-palette-v2.png"), gamePng),
    writeFile(resolve(outputDir, "poster-maison-sepia-elegance.png"), posterPng),
    writeFile(resolve(outputDir, "hero-glossy-palette-v2.png"), boardPng),
    sharp(gamePng).webp({ quality: 90, effort: 6 }).toFile(resolve(publicDir, "maison-sepia-signature-glossy.webp")),
    sharp(posterPng).webp({ quality: 92, effort: 6 }).toFile(resolve(publicDir, "maison-sepia-poster-elegance.webp")),
    writeFile(resolve(outputDir, "manifest.json"), `${JSON.stringify({
      capturedAt: new Date().toISOString(),
      source: "CampaignLivePreview et PosterEditor réels dans le web-app local, route de fixture sans session ni appel métier",
      campaign: { brand: palette.brand, title: palette.headline, reward: "−10 % à la prochaine visite", poster: "Élégance A4", qr: "http://localhost:3308/campaign/template-proof-campaign (fixture locale, non opérationnelle en production)" },
      palette: { brandViolet: "#6c00f6", glossyPlum: palette.wheelPrimary, wheelCenter: palette.button, porcelainLilac: palette.wheelSecondary, softIvory: palette.background, champagne: "#d8b875", ink: palette.ink },
      files: ["game-signature-glossy-palette-v2.png", "poster-maison-sepia-elegance.png", "hero-glossy-palette-v2.png"],
      landingCaptures: [1440, 768, 390, 320].map((width) => ({
        width,
        hero: `landing-hero-${width}.webp`,
        fullPage: width <= 390 ? `landing-full-${width}.png` : `landing-full-${width}.webp`,
      })),
      webAssets: ["apps/landing-page/public/images/homepage/hero/maison-sepia-signature-glossy.webp", "apps/landing-page/public/images/homepage/hero/maison-sepia-poster-elegance.webp"],
    }, null, 2)}\n`, "utf8"),
  ]);
  process.stdout.write(`${JSON.stringify({ outputDir, publicDir, palette }, null, 2)}\n`);
} finally {
  await browser.close();
}
