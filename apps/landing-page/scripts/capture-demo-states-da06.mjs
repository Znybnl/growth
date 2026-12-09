import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) args.set(process.argv[index], process.argv[index + 1]);
const url = args.get("--url") ?? "http://127.0.0.1:3200/";
const shareUrl = args.get("--share-url");
const width = Number(args.get("--width") ?? 390);
const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoDirectory = resolve(appDirectory, "../..");
const outputDirectory = resolve(repoDirectory, args.get("--out") ?? "docs/design/homepage-redesign/da-06-07/captures/states");
const origin = new URL(url).origin;
await mkdir(outputDirectory, { recursive: true });

const sectors = [
  { slug: "restaurant", label: "Restaurants & cafés", business: "Le bistro", reward: "1 dessert" },
  { slug: "beauty", label: "Beauté & bien-être", business: "L’atelier beauté", reward: "un soin découverte" },
  { slug: "retail", label: "Boutiques & commerces", business: "La petite boutique", reward: "un produit découverte" },
];
const mechanics = [
  { slug: "wheel", label: "Roue de la fortune" },
  { slug: "scratch", label: "Ticket à gratter" },
];
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 1 });
  await context.addCookies([{
    name: "okado_analytics_consent",
    value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })),
    url,
  }]);
  await context.route("**/*", route => {
    const requestUrl = new URL(route.request().url());
    return requestUrl.origin !== origin || /posthog/i.test(requestUrl.hostname) || requestUrl.pathname.startsWith("/_vercel/insights")
      ? route.abort()
      : route.continue();
  });
  const page = await context.newPage();
  const errors = [];
  const outgoing = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (request.method() !== "GET") outgoing.push(request.url()); });
  await page.emulateMedia({ reducedMotion: "reduce" });
  if (shareUrl) await page.goto(shareUrl, { waitUntil: "domcontentloaded" });
  await page.goto(url, { waitUntil: "load" });
  await page.addStyleTag({ content: "header.sticky, [data-site-header], .site-header { visibility: hidden !important; }" });
  await page.evaluate(() => {
    document.addEventListener("click", event => {
      const link = event.target instanceof Element ? event.target.closest("#demo a") : null;
      if (link && new URL(link.href).origin === "https://app.okado.app") event.preventDefault();
    }, true);
  });

  const demo = page.locator("#demo");
  const phone = demo.getByTestId("demo-phone");
  const sectorNav = page.getByRole("navigation", { name: "Activité de la démo" });
  const mechanicsGroup = demo.getByRole("group", { name: "Type de jeu" });
  for (const sector of sectors) {
    await sectorNav.getByRole("link", { name: sector.label, exact: true }).click();
    await expect(phone).toContainText(sector.business);
    for (const mechanic of mechanics) {
      await mechanicsGroup.getByRole("button", { name: mechanic.label, exact: true }).click();
      await demo.getByRole("button", { name: "Jouer", exact: true }).click();
      await expect(demo.getByText(/Publier un avis ou choisir une note reste facultatif et indépendant du jeu comme du gain\./)).toBeVisible();
      await demo.getByRole("button", { name: "Jouer maintenant", exact: true }).click();
      if (mechanic.slug === "scratch") await demo.getByRole("button", { name: "Révéler le ticket", exact: true }).click();
      await expect(demo.getByRole("heading", { name: new RegExp(`Félicitations.*${sector.reward}`) })).toBeVisible();
      await demo.screenshot({
        path: resolve(outputDirectory, `demo-${sector.slug}-${mechanic.slug}-confirmation.png`),
        animations: "disabled",
      });
      await demo.getByLabel("Prénom de démonstration").fill("Camille");
      await demo.getByLabel("E-mail de démonstration").fill("camille@example.test");
      await demo.getByRole("button", { name: "Recevoir mon gain", exact: true }).click();
      await demo.getByRole("button", { name: "Voir l’e-mail", exact: true }).click();
      await expect(phone).toContainText(sector.reward);
      await expect(phone).not.toContainText("camille@example.test");
      const signup = demo.getByRole("link", { name: /Créer un jeu comme celui-ci/ });
      await expect(signup).toHaveAttribute("href", "https://app.okado.app/inscription");
      await demo.screenshot({
        path: resolve(outputDirectory, `demo-${sector.slug}-${mechanic.slug}-email.png`),
        animations: "disabled",
      });
      await demo.getByRole("button", { name: "Redémarrer la démo" }).click();
      await expect(demo.getByRole("button", { name: "Jouer", exact: true })).toBeVisible();
    }
  }
  if (outgoing.length) throw new Error(`Unexpected non-GET request count: ${outgoing.length}`);
  if (errors.length) throw new Error(`Browser errors: ${errors.join("; ")}`);
  await context.close();
} finally {
  await browser.close();
}

console.log(`Captured six confirmation and email states at ${width}px to ${outputDirectory}`);
