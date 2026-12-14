import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) {
  args.set(process.argv[index], process.argv[index + 1]);
}

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const sourceUrl = args.get("--url") ?? "http://localhost:3300/dev/results-proof?scenario=activity&layout=after";
const url = new URL(sourceUrl);
if (args.has("--query")) url.searchParams.set("q", args.get("--query"));
const source = url.toString();
const outputDirectory = resolve(repoDirectory, args.get("--out") ?? "docs/design/homepage-redesign/creative-editorial/2026-12-12/lot-b/source-captures/contacts");
const origin = url.origin;
const captures = [];
const errors = [];
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  for (const [width, height] of [[1440, 1000], [390, 844]]) {
    const name = `${width}x${height}`;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.on("pageerror", (error) => errors.push(`${name}: ${error.message}`));
    await page.route("**/*", (route) => {
      const requestUrl = new URL(route.request().url());
      const analytics = /posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights");
      return requestUrl.origin !== origin || analytics ? route.abort() : route.continue();
    });
    await page.goto(source, { waitUntil: "load" });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const contacts = page.locator("#results-contacts");
    await contacts.waitFor({ state: "visible" });
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#results-contacts").scrollIntoViewIfNeeded();
    const proof = await contacts.evaluate((element) => {
      const text = element.innerText;
      const emails = text.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g) ?? [];
      const rows = element.querySelectorAll("tbody tr").length;
      const headings = [...element.querySelectorAll("th")].map((heading) => heading.textContent?.trim() ?? "");
      return { rows, headings, emails };
    });
    const expectedRows = args.has("--query") ? 1 : 4;
    if (!proof.headings.includes("Consentement") || proof.rows < expectedRows) {
      throw new Error(`${name}: interface des contacts incomplète (${proof.rows} lignes).`);
    }
    if (proof.emails.some((email) => !email.endsWith("@example.test"))) {
      throw new Error(`${name}: le jeu d’essai contient une adresse hors du domaine synthétique.`);
    }
    const imagePath = resolve(outputDirectory, `contacts-${name}.webp`);
    const screenshotTarget = width <= 600 ? contacts.locator("tbody") : contacts;
    const screenshot = await screenshotTarget.screenshot({ animations: "disabled", caret: "hide" });
    await sharp(screenshot).webp({ quality: 88, effort: 6 }).toFile(imagePath);
    captures.push({ viewport: name, file: imagePath, rowCount: proof.rows, consentColumn: true, emailDomain: "example.test" });
    await page.close();
  }
} finally {
  await browser.close();
}

if (errors.length) throw new Error(`Erreurs navigateur :\n${errors.join("\n")}`);
await writeFile(resolve(outputDirectory, "manifest.json"), `${JSON.stringify({ url: source, capturedAt: new Date().toISOString(), dataSource: "route de recette development-only avec contacts synthétiques", captures }, null, 2)}\n`);
console.log(`Captures authentiques de la liste de contacts générées (${captures.length} formats).`);
