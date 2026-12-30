import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 sans programme : invitation sans requête de statistiques", async ({ page, context, baseURL }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 }); await rejectAnalyticsForVisualTests(context, baseURL!);
  let requests = 0;
  await page.route("**/api/**", route => { if (route.request().url().includes("/api/loyalty/statistics")) requests++; return route.fulfill({ json: { frequencies: [], enabled: false, items: [] } }); });
  await page.goto("/dev/loyalty-statistics?empty=1");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await expect(page.getByRole("heading", { name: "Créez votre programme de fidélité" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Créer mon programme" })).toBeVisible();
  await page.waitForTimeout(300); expect(requests).toBe(0);
  await assertNoPageOverflow(page); await captureVisualAt1280(page, info, "statistiques-sans-programme");
});

test("@visual-1280 navigation fidélité : retour immédiat pendant une réponse lente", async ({ page, context, baseURL }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.request().url().includes("/api/loyalty/statistics") ? route.fulfill({ status: 503, json: {} }) : route.fulfill({ json: { frequencies: [], enabled: false, items: [] } }));
  await page.goto("/dev/loyalty-statistics");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await expect(page.getByRole("alert").filter({ hasText: "statistiques sont momentanément indisponibles" })).toBeVisible();
  await page.route(url => url.pathname === "/loyalty", async route => { await new Promise(resolve => setTimeout(resolve, 2000)); await route.abort(); });
  await page.getByRole("link", { name: "Fidélité", exact: true }).click({ noWaitAfter: true });
  await expect(page.getByRole("status", { name: "Chargement de la fidélité" })).toBeVisible({ timeout: 500 });
  await expect(page.getByRole("heading", { name: "Fidélité", exact: true })).toBeVisible();
  await assertNoPageOverflow(page);
  await captureVisualAt1280(page, info, "navigation-fidelite");
});

test("@visual-1280 navigation vers les statistiques : titre et squelette visibles", async ({ page, context, baseURL }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 }); await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.fulfill({ json: { frequencies: [], enabled: false, items: [] } }));
  await page.goto("/dev/loyalty");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.getByLabel("Récompense", { exact: true }).fill("Test");
  await page.route(url => url.pathname === "/loyalty/statistics", async route => { await new Promise(resolve => setTimeout(resolve, 2000)); await route.abort(); });
  await page.getByRole("link", { name: "Statistiques fidélité", exact: true }).click({ noWaitAfter: true });
  await expect(page.getByRole("status", { name: "Chargement des statistiques de fidélité" })).toBeVisible({ timeout: 500 });
  await expect(page.getByRole("heading", { name: "Statistiques de fidélité", exact: true })).toBeVisible();
  await assertNoPageOverflow(page); await captureVisualAt1280(page, info, "navigation-statistiques");
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 768, height: 900 }, { width: 390, height: 844 }]) {
  test(`${viewport.width === 1280 ? "@visual-1280 " : ""}squelette de la carte cliente ${viewport.width}`, async ({ page, context, baseURL }, info) => {
    await page.setViewportSize(viewport); await rejectAnalyticsForVisualTests(context, baseURL!);
    let attempts = 0;
    await page.route("**/api/loyalty/identity**", route => route.fulfill({ json: { authenticated: true } }));
    await page.route("**/api/loyalty/card**", async route => { attempts++; if (attempts === 1) { await new Promise(resolve => setTimeout(resolve, 1200)); return route.fulfill({ status: 503, json: {} }); } return route.fulfill({ json: { reconnect: false, commerce: "Maison Douceur", programs: [] } }); });
    await page.goto("/dev/loyalty-d2-card");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.getByRole("status", { name: "Chargement de votre carte" })).toBeVisible();
    await assertNoPageOverflow(page);
    if (viewport.width === 1280) await captureVisualAt1280(page, info, "carte-chargement");
    else await page.screenshot({ path: info.outputPath(`carte-chargement-${viewport.width}.png`) });
    await expect(page.getByRole("button", { name: "Réessayer" })).toBeVisible();
    if (viewport.width === 1280) { await page.getByRole("button", { name: "Réessayer" }).click(); await expect(page.getByText("Maison Douceur", { exact: true })).toBeVisible(); expect(attempts).toBe(2); }
  });
}
