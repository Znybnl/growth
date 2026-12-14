import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(scriptDir, "captures");
const previewUrl = process.argv[2] ?? "http://127.0.0.1:3308/dev/template-rendering-proof";
const options = [
  {
    id: "signature",
    title: "Signature",
    template: "restaurant-pop",
    colors: {
      brand: "Maison Sépia",
      business: "retail",
      background: "#f6f1e8",
      ink: "#36283e",
      wheelPrimary: "#573566",
      wheelSecondary: "#d7b87a",
      button: "#573566",
      buttonText: "#fffaf2",
      font: "playfair",
      headline: "Une surprise à découvrir",
    },
  },
  {
    id: "signature-glossy",
    title: "Signature Glossy",
    template: "signature-glossy",
    colors: {
      brand: "Maison Sépia",
      business: "retail",
      background: "#f3ede4",
      ink: "#2c1935",
      wheelPrimary: "#3e214b",
      wheelSecondary: "#dfbf7d",
      button: "#3e214b",
      buttonText: "#fffaf2",
      font: "playfair",
      headline: "Une surprise à découvrir",
    },
  },
];

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  })[character]);
}

async function captureGame(browser, option) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  const page = await context.newPage();
  const url = new URL(previewUrl);
  url.search = new URLSearchParams({ mode: "catalog-mobile", template: option.template, ...option.colors }).toString();
  const response = await page.goto(url.toString(), { waitUntil: "domcontentloaded", timeout: 60000 });
  if (!response?.ok()) throw new Error(`${option.id}: rendu de jeu indisponible (${response?.status() ?? "sans réponse"}).`);
  await page.getByText(option.colors.brand, { exact: true }).waitFor({ state: "visible", timeout: 30000 });
  await page.getByTestId("game-wheel-frame").waitFor({ state: "visible", timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((portal) => portal.remove()));
  const measurements = await page.evaluate(() => ({
    viewport: { width: innerWidth, height: innerHeight },
    document: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
    main: document.querySelector("main")?.getBoundingClientRect().toJSON(),
    fonts: document.fonts.status,
    brokenImages: [...document.images].filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.currentSrc),
  }));
  if (measurements.viewport.width !== 390 || measurements.viewport.height !== 844 || measurements.document.width !== 390 ||
      Math.round(measurements.main?.width ?? 0) !== 390 || Math.round(measurements.main?.height ?? 0) !== 844 ||
      measurements.fonts !== "loaded" || measurements.brokenImages.length) {
    throw new Error(`${option.id}: l’aperçu ne respecte pas le viewport ou ses ressources sont incomplètes (${JSON.stringify(measurements)}).`);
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
  url.search = new URLSearchParams({ mode: "poster-defaults", business: "retail", brand: "Maison Sépia" }).toString();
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
  await textareas.nth(0).fill("Une surprise à découvrir");
  await textareas.nth(1).fill("Scannez et jouez pour tenter de gagner −10 % à votre prochaine visite.");
  await page.locator("fieldset input[type='checkbox']").check();
  await page.waitForFunction(() => {
    const messages = [...document.querySelectorAll('[role="status"]')];
    return !messages.some((message) => message.textContent?.includes("Mise à jour de l’aperçu"));
  });
  await page.waitForFunction((previous) => {
    const image = document.querySelector('img[alt="Prévisualisation affiche"]');
    return Boolean(image?.getAttribute("src") && image.getAttribute("src") !== previous);
  }, initialPreviewSrc);
  await page.evaluate(() => document.fonts.ready);
  const download = page.getByRole("button", { name: "Télécharger le PNG", exact: true });
  await download.waitFor({ state: "visible" });
  await download.waitFor({ state: "attached" });
  await page.waitForFunction(() => {
    const button = [...document.querySelectorAll("button")].find((item) => item.textContent?.includes("Télécharger le PNG"));
    return button instanceof HTMLButtonElement && !button.disabled;
  }, undefined, { timeout: 60000 });
  await poster.evaluate((image) => image.decode());
  const frame = page.getByTestId("poster-preview-frame");
  const metadata = await frame.evaluate((element) => ({
    width: element.getBoundingClientRect().width,
    height: element.getBoundingClientRect().height,
    loaded: document.fonts.status,
    alt: element.querySelector("img")?.getAttribute("alt"),
  }));
  if (metadata.width < 280 || metadata.height < 390 || metadata.loaded !== "loaded" || metadata.alt !== "Prévisualisation affiche") {
    throw new Error(`L’affiche générée est incomplète (${JSON.stringify(metadata)}).`);
  }
  const png = await frame.screenshot({ type: "png", animations: "disabled", timeout: 60000 });
  await context.close();
  return png;
}

function deviceSvg(screenshot, x, y, width, height) {
  const inset = 12;
  const screenWidth = width - inset * 2;
  const screenHeight = Math.round(screenWidth * 844 / 390);
  const deviceHeight = screenHeight + 28;
  const base64 = screenshot.toString("base64");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${deviceHeight}" viewBox="0 0 ${width} ${deviceHeight}">
    <defs><clipPath id="screen"><rect x="${inset}" y="14" width="${screenWidth}" height="${screenHeight}" rx="28"/></clipPath><filter id="shadow" x="-30%" y="-15%" width="160%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="17" flood-color="#24142a" flood-opacity=".2"/></filter></defs>
    <rect x="1" y="1" width="${width - 2}" height="${deviceHeight - 2}" rx="42" fill="#211e23" filter="url(#shadow)"/>
    <image x="${inset}" y="14" width="${screenWidth}" height="${screenHeight}" preserveAspectRatio="none" href="data:image/png;base64,${base64}" clip-path="url(#screen)"/>
    <rect x="${Math.round(width / 2 - 30)}" y="7" width="60" height="5" rx="3" fill="#151318"/>
  </svg>`;
}

function proposalSvg(option, phoneMarkup, posterBase64, number) {
  const title = escapeXml(option.title);
  const label = option.id === "signature"
    ? "Finition mate · ivoire, prune et champagne"
    : "Finition brillante · prune profond et champagne";
  const colors = escapeXml(label);
  const palette = option.id === "signature" ? "#573566 · #d7b87a · #f6f1e8" : "#3e214b · #dfbf7d · #f3ede4";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1120" viewBox="0 0 1400 1120">
    <defs><linearGradient id="paper" x2="1" y2="1"><stop stop-color="#fffdf8"/><stop offset="1" stop-color="#f3eee6"/></linearGradient><filter id="shadow" x="-25%" y="-20%" width="150%" height="150%"><feDropShadow dx="0" dy="15" stdDeviation="16" flood-color="#30223b" flood-opacity=".12"/></filter></defs>
    <rect width="1400" height="1120" fill="url(#paper)"/><circle cx="1110" cy="520" r="420" fill="#d7b87a" opacity=".1"/><circle cx="1030" cy="260" r="250" fill="#9a74ad" opacity=".08"/>
    <text x="92" y="78" fill="#735d7c" font-family="Arial,sans-serif" font-size="18" font-weight="700" letter-spacing="3">OKADO · PROPOSITION HERO ${number}</text>
    <text x="92" y="170" fill="#2a1934" font-family="Georgia,serif" font-size="61">${title}</text>
    <text x="96" y="220" fill="#654f70" font-family="Arial,sans-serif" font-size="24">${colors}</text>
    <text x="96" y="280" fill="#35273e" font-family="Arial,sans-serif" font-size="20">Maison Sépia · Une surprise à découvrir</text>
    <text x="96" y="315" fill="#6b5b6d" font-family="Arial,sans-serif" font-size="17">Jeu et affiche pour une même campagne locale</text>
    <rect x="82" y="365" width="378" height="640" rx="24" fill="#ffffff" filter="url(#shadow)"/>
    <image x="100" y="382" width="342" height="604" preserveAspectRatio="xMidYMid meet" href="data:image/svg+xml;base64,${Buffer.from(phoneMarkup).toString("base64")}"/>
    <text x="270" y="1040" text-anchor="middle" fill="#56465f" font-family="Arial,sans-serif" font-size="18" font-weight="700">APERÇU DE LA PAGE DE JEU</text>
    <rect x="620" y="386" width="312" height="440" rx="14" fill="#fff" filter="url(#shadow)"/>
    <image x="632" y="398" width="288" height="416" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${posterBase64}"/>
    <text x="776" y="862" text-anchor="middle" fill="#56465f" font-family="Arial,sans-serif" font-size="18" font-weight="700">AFFICHE A4 · ÉLÉGANCE</text>
    <rect x="1002" y="386" width="290" height="158" rx="18" fill="#ffffff" opacity=".9"/>
    <text x="1030" y="432" fill="#735d7c" font-family="Arial,sans-serif" font-size="15" font-weight="700" letter-spacing="1.5">CAMPAGNE COMMUNE</text>
    <text x="1030" y="472" fill="#2a1934" font-family="Georgia,serif" font-size="27">Maison Sépia</text>
    <text x="1030" y="510" fill="#604e68" font-family="Arial,sans-serif" font-size="18">−10 % à la prochaine visite</text>
    <rect x="1002" y="572" width="290" height="192" rx="18" fill="#ffffff" opacity=".9"/>
    <text x="1030" y="618" fill="#735d7c" font-family="Arial,sans-serif" font-size="15" font-weight="700" letter-spacing="1.5">PALETTE</text>
    <text x="1030" y="662" fill="#2a1934" font-family="Arial,sans-serif" font-size="18">${escapeXml(palette)}</text>
    <circle cx="1045" cy="716" r="15" fill="${option.colors.wheelPrimary}"/><circle cx="1092" cy="716" r="15" fill="${option.colors.wheelSecondary}"/><circle cx="1139" cy="716" r="15" fill="${option.colors.background}" stroke="#c9bdcf"/>
    <text x="1002" y="918" fill="#644f6b" font-family="Arial,sans-serif" font-size="16">Signature garde un jeu épuré.</text>
    <text x="1002" y="946" fill="#644f6b" font-family="Arial,sans-serif" font-size="16">Glossy renforce la profondeur et l’éclat.</text>
    <text x="92" y="1080" fill="#85778a" font-family="Arial,sans-serif" font-size="13">Proposition de travail · aperçu généré avec les composants Okado · aucun QR de campagne actif</text>
  </svg>`;
}

await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const games = [];
  for (const option of options) {
    games.push(await captureGame(browser, option));
  }
  const poster = await capturePoster(browser);
  await writeFile(resolve(outputDir, "game-signature.png"), games[0]);
  await writeFile(resolve(outputDir, "game-signature-glossy.png"), games[1]);
  await writeFile(resolve(outputDir, "poster-elegance.png"), poster);
  const proposalSvgs = options.map((option, index) => Buffer.from(proposalSvg(
    option,
    deviceSvg(games[index], 0, 0, 366, 800),
    poster.toString("base64"),
    index + 1,
  )));
  await Promise.all(proposalSvgs.map((svg, index) => sharp(svg).png().toFile(resolve(outputDir, `proposition-${index + 1}-${options[index].id}.png`))));
  const comparison = `<svg xmlns="http://www.w3.org/2000/svg" width="2920" height="1160" viewBox="0 0 2920 1160"><rect width="2920" height="1160" fill="#f2eee7"/><image x="30" y="20" width="1400" height="1120" href="data:image/png;base64,${(await sharp(proposalSvgs[0]).png().toBuffer()).toString("base64")}"/><image x="1490" y="20" width="1400" height="1120" href="data:image/png;base64,${(await sharp(proposalSvgs[1]).png().toBuffer()).toString("base64")}"/></svg>`;
  await sharp(Buffer.from(comparison)).png().toFile(resolve(outputDir, "comparatif-hero.png"));
  await writeFile(resolve(outputDir, "manifest.json"), `${JSON.stringify({
    capturedAt: new Date().toISOString(),
    source: "CampaignLivePreview et PosterEditor réels dans le web-app local, route de fixture sans session ni appel métier",
    campaign: { brand: "Maison Sépia", headline: "Une surprise à découvrir", prize: "−10 % à votre prochaine visite", poster: "Élégance A4 avec QR de démonstration non opérationnel" },
    options: options.map(({ id, title, template, colors }) => ({ id, title, template, colors })),
    files: ["game-signature.png", "game-signature-glossy.png", "poster-elegance.png", "proposition-1-signature.png", "proposition-2-signature-glossy.png", "comparatif-hero.png"],
    integration: "Aucune proposition n’est intégrée au Hero de production avant arbitrage propriétaire.",
  }, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify({ outputDir, files: 6, options: options.map((option) => option.title) }, null, 2)}\n`);
} finally {
  await browser.close();
}
