import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";

const args = new Map();
for (let index = 2; index < process.argv.length; index += 2) args.set(process.argv[index], process.argv[index + 1]);
const url = args.get("--url") ?? "http://127.0.0.1:3200/";
const outputDirectory = resolve(args.get("--out") ?? "apps/landing-page/public/images/homepage/da-04-05");
await mkdir(outputDirectory, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await context.addCookies([{
    name: "okado_analytics_consent",
    value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })),
    url,
  }]);
  await context.route(/https?:\/\/(?!127\.0\.0\.1|localhost)/, route => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`${url.replace(/\/$/, "")}/#demo-retail`, { waitUntil: "load" });
  await page.addStyleTag({ content: "[data-site-header], .skip-link { display: none !important; }" });
  await page.evaluate(() => document.fonts.ready);

  const demo = page.locator("#demo");
  const phone = demo.getByTestId("demo-phone");
  const mechanic = demo.getByRole("group", { name: "Type de jeu" });
  await mechanic.getByRole("button", { name: "Ticket à gratter", exact: true }).click();
  await expect(phone).toContainText("La petite boutique");
  await expect(mechanic.getByRole("button", { name: "Ticket à gratter", exact: true })).toHaveAttribute("aria-pressed", "true");
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await demo.getByRole("button", { name: "Jouer maintenant" }).click();
  await expect(demo.getByRole("button", { name: "Révéler le ticket" })).toBeVisible();
  await phone.screenshot({ path: resolve(outputDirectory, "retail-scratch-play.png"), animations: "disabled" });

  await page.keyboard.press("Enter");
  await expect(phone.getByRole("heading", { name: /Félicitations.*un produit découverte/ })).toBeVisible();
  await phone.screenshot({ path: resolve(outputDirectory, "retail-gain-confirmation.png"), animations: "disabled" });

  await demo.getByLabel("E-mail de démonstration").fill("camille@example.test");
  await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
  await demo.getByRole("button", { name: "Voir l’e-mail" }).click();
  await expect(phone).toContainText("un produit découverte");
  await expect(phone).toContainText("camille@exemple.test");
  await phone.screenshot({ path: resolve(outputDirectory, "retail-gain-email.png"), animations: "disabled" });
  expect(errors).toEqual([]);
  await context.close();
} finally {
  await browser.close();
}

console.log(`Captured the local retail scratch demo to ${outputDirectory}`);
