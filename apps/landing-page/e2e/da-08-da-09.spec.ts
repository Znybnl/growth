import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

test("DA-08 et DA-09 gardent leur composition, leurs données et leurs parcours aux quatre largeurs", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })),
    url: baseURL!,
  }]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[] = [];
  const unexpectedRequests: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.method() !== "GET" || /posthog\.com/.test(request.url())) unexpectedRequests.push(request.url());
  });
  await page.route(/https:\/\/[^/]*posthog\.com\//, route => route.abort());
  await page.goto("/");

  await expect(page.locator("#hero img").first()).toHaveAttribute("fetchpriority", "high");
  await expect(page.locator("#hero img").nth(1)).not.toHaveAttribute("fetchpriority", "high");

  const merchant = page.locator("#suivi");
  const gifts = page.locator("#fonctionnalites");
  await expect(merchant.getByRole("heading", { level: 2 })).toHaveText("Toute votre opération, sous contrôle.");
  await expect(merchant.getByText("INDICATEURS ILLUSTRATIFS", { exact: true })).toBeVisible();
  await expect(merchant.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /playfairDisplay/i);
  await expect(merchant.locator("article h3")).toHaveText([
    "Vos jeux en un regard",
    "Choisissez votre univers",
    "Vos lots, vos règles",
    "Affichez votre jeu",
    "Suivez les retraits",
    "Retrouvez les contacts de vos jeux",
  ]);
  await expect(merchant.getByTestId("merchant-prize-values").locator("dt")).toHaveText(["Probabilité", "Stock", "Coût estimé"]);
  await expect(merchant.getByTestId("merchant-prize-values").locator("dd")).toHaveText(["10 %", "20", "4,00 €"]);
  const gainLabel = merchant.getByTestId("merchant-gain-label");
  await expect(gainLabel).toHaveText("Massage éclat visage — 30 minutes");
  await expect(merchant).not.toContainText(/Adresse de démon|nextjs-portal|Exemple fictif|données de démonstration/i);
  await expect(merchant.getByRole("link", { name: "Découvrir le suivi des gains" })).toHaveAttribute("href", "/comment-ca-marche");
  await expect(merchant).toContainText("Le consentement à recevoir des offres reste facultatif et indépendant du jeu et des gains.");
  await expect(merchant).toContainText("Accord enregistré");
  await expect(merchant).toContainText("Sans accord");

  await expect(gifts.getByRole("heading", { level: 2 })).toHaveText("Votre budget, vos règles.");
  await expect(gifts.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /playfairDisplay/i);
  await expect(gifts.getByRole("region", { name: "Exemples de cadeaux selon votre activité" }).locator("article")).toHaveCount(3);
  await expect(gifts.locator("article h3")).toHaveText(["Dessert offert", "Un produit de soin offert", "Un produit découverte"]);
  await expect(gifts.getByRole("heading", { name: "Des réglages adaptés à votre activité." })).toBeVisible();
  await expect(gifts).toContainText("Coût estimé");
  await expect(gifts).toContainText("Probabilité");
  await expect(gifts).toContainText("Stock");
  await expect(gifts).toContainText("Conditions");

  for (const [label, reward, hash] of [
    ["Beauté", "French offerte", "beauty"],
    ["Restaurant", "Dessert offert", "restaurant"],
    ["Commerce", "Produit découverte", "retail"],
  ]) {
    await gifts.getByRole("group", { name: "Activité des exemples de lots" }).getByRole("button", { name: label, exact: true }).click();
    await expect(gifts).toContainText(reward);
    await expect(gifts.getByRole("link", { name: "Essayer cet univers" })).toHaveAttribute("href", `#demo-${hash}`);
    if (hash !== "beauty") await expect(gifts).not.toContainText("15 %");
  }

  await page.addScriptTag({ content: axe.source });
  const accessibility = await page.evaluate(async () => {
    const roots = [document.querySelector("#suivi"), document.querySelector("#fonctionnalites")].filter((root): root is Element => root !== null);
    const result = await (window as unknown as { axe: { run: (context: Element[]) => Promise<{ violations: Array<{ id: string; impact: string | null; nodes: Array<{ target: string[] }> }> }> } }).axe.run(roots);
    return result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) }));
  });
  expect(accessibility, JSON.stringify(accessibility)).toEqual([]);

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 960 });
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `débordement global à ${width}px`).toBeLessThanOrEqual(width);
    for (const section of [merchant, gifts]) {
      expect(await section.evaluate(element => element.scrollWidth), `débordement de ${await section.getAttribute("id")} à ${width}px`).toBeLessThanOrEqual(await section.evaluate(element => element.clientWidth) + 1);
    }
    expect(await gainLabel.evaluate(element => element.scrollWidth), `libellé de lot tronqué à ${width}px`).toBeLessThanOrEqual(await gainLabel.evaluate(element => element.clientWidth));
    const images = await page.locator("#suivi img, #fonctionnalites img").evaluateAll((nodes) => nodes.map((node) => {
      const image = node as HTMLImageElement;
      return { complete: image.complete, width: image.naturalWidth, src: image.currentSrc };
    }));
    expect(images.every(image => image.complete && image.width > 0), `image indisponible à ${width}px`).toBe(true);
    if (width <= 600) {
      expect(images.some(image => image.src.includes("-mobile")), "sources adaptées au mobile").toBe(true);
      expect(await page.locator("#benefices picture source").getAttribute("srcset")).toContain("vis-11-mobile-optimized");
      await expect(gifts.getByRole("region", { name: "Exemples de cadeaux selon votre activité" })).toHaveCSS("overflow-x", "visible");
    }
    await merchant.screenshot({ path: info.outputPath(`da-08-merchant-${width}.png`), animations: "disabled", style: "header.sticky { visibility: hidden !important; }" });
    await gifts.screenshot({ path: info.outputPath(`da-09-rewards-${width}.png`), animations: "disabled", style: "header.sticky { visibility: hidden !important; }" });
  }

  expect(unexpectedRequests).toEqual([]);
  expect(errors).toEqual([]);
});
