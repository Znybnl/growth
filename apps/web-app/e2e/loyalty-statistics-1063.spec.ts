import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
const blank = { stamps: 0, activeClients: 0, newClients: 0, completedCycles: 0, ongoingCycles: 0, awardedRewards: 0, stampsPerActiveClient: null, multipleActionClients: 0, restartedCycleClients: 0, recurrentClientShare: null, usedRewards: 0, availableRewards: 0, rewardUsageRate: null };
const active = { stamps: 18, activeClients: 7, newClients: 3, completedCycles: 2, ongoingCycles: 4, awardedRewards: 2, stampsPerActiveClient: 2.57, multipleActionClients: 4, restartedCycleClients: 1, recurrentClientShare: 4 / 7, usedRewards: 2, availableRewards: 3, rewardUsageRate: 0.4 };
for (const viewport of [{ width: 1280, height: 720 }, { width: 1280, height: 600 }, { width: 768, height: 900 }, { width: 390, height: 844 }]) {
 test(`${viewport.width === 1280 ? "@visual-1280 " : ""}statistiques fidélité ${viewport.width}×${viewport.height}`, async ({ page, context, baseURL }, info) => {
  await page.setViewportSize(viewport); await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  let scenario = "active";
  await page.route("**/api/**", async route => {
   const url = new URL(route.request().url());
   if (url.pathname !== "/api/loyalty/statistics") return route.fulfill({ json: { frequencies: [], enabled: false, days: 7, canEdit: true, counters: {}, items: [] } });
   if (scenario === "error") return route.fulfill({ status: 500, json: { error: "indisponible" } });
   const site = url.searchParams.get("site");
   const totals = scenario === "empty" ? blank : { ...active, ...(site ? { stamps: 10, activeClients: 5, newClients: 2, stampsPerActiveClient: 2, multipleActionClients: 3, recurrentClientShare: 0.6, completedCycles: null, ongoingCycles: null, awardedRewards: null, restartedCycleClients: null, usedRewards: 1, availableRewards: null, rewardUsageRate: null } : {}) };
   return route.fulfill({ json: { totals, timeZone: "Europe/Paris", from: url.searchParams.get("from") ?? "2026-01-01", until: url.searchParams.get("until") ?? "2026-01-30", bucketDays: 1,
    series: Array.from({ length: 10 }, (_, i) => ({ date: `2026-01-${String(i + 1).padStart(2,"0")}`, stamps: scenario === "empty" ? 0 : (site ? [1,1,2,0,1,1,2,1,0,1] : [1,2,3,1,2,1,3,2,1,2])[i], clients: scenario === "empty" ? 0 : [1,1,2,0,1,1,1,1,0,1][i], rewards: site ? null : scenario === "empty" ? 0 : (i === 3 || i === 7 ? 1 : 0), usedRewards: scenario === "empty" ? 0 : (i === 4 || (!site && i === 8) ? 1 : 0) })),
    programs: [
      { id: "00000000-0000-0000-0000-000000000001", active: true, reward: "Un café offert" },
      { id: "00000000-0000-0000-0000-000000000002", active: false, reward: "Un thé offert" },
    ],
    locations: [{ id: "site-a", name: "Maison Douceur" }, { id: "site-b", name: "Maison Douceur Centre" }],
    sites: [{ id: "site-a", name: "Maison Douceur", stamps: 10, clients: 5, usedRewards: 1 }, { id: "site-b", name: "Maison Douceur Centre", stamps: 8, clients: 3, usedRewards: 1 }] } });
  });
  await page.goto("/dev/loyalty-statistics"); await expect(page.getByText("Clients actifs", { exact: true }).first()).toBeVisible(); await expect(page.getByText("18", { exact: true }).first()).toBeVisible();
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const series = page.locator(".recharts-wrapper path.recharts-line-curve[d^='M']");
  await expect(series).toHaveCount(4, { timeout: 15_000 });
  await expect(series.first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Statistiques de fidélité", exact: true }).locator("xpath=ancestor::header").locator(".okado-page-header__icon")).toHaveCount(0);
  const program = page.getByRole("combobox", { name: "Programme" });
  await expect(program.locator("option")).toHaveText(["Tous les programmes", "Un café offert", "Un thé offert (inactif)"]);
  if (viewport.width === 1280 && viewport.height === 720) {
    await page.setViewportSize({ width: 1680, height: 900 });
    const dashboard = page.locator("main > .okado-loyalty-page");
    await expect(dashboard).toHaveCSS("max-width", "1200px");
    await expect(dashboard).toHaveCSS("margin-left", "0px");
    await page.setViewportSize(viewport);
  }
  await assertNoPageOverflow(page);
  if (viewport.width === 1280) await captureVisualAt1280(page, info, "activite", viewport.height); else await page.screenshot({path:info.outputPath(`activite-${viewport.width}.png`),fullPage:true});
  await page.getByRole("heading", { name: "Évolution de l’activité" }).evaluate(node => node.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: info.outputPath(`graphique-${viewport.width}-${viewport.height}.png`), animations: "disabled" });
  await page.getByRole("heading", { name: "Récompenses", exact: true }).evaluate(node => node.scrollIntoView({ block: "start" }));
  await expect(page.getByText("Obtenues et non utilisées à ce jour")).toBeVisible();
  await page.screenshot({ path: info.outputPath(`recompenses-${viewport.width}-${viewport.height}.png`), animations: "disabled" });
  await page.getByRole("combobox", { name: "Établissement" }).selectOption("site-a"); await page.getByRole("button", { name: "Appliquer" }).click();
  await expect(page.getByText("Non disponible pour cet établissement.").first()).toBeVisible();
  await expect(page.getByText("Non disponible pour cet établissement.")).toHaveCount(4);
  await expect(series).toHaveCount(3);
  if (viewport.width === 1280) await captureVisualAt1280(page, info, "etablissement", viewport.height);
  if (viewport.width === 1280 && viewport.height === 720) {
   await page.getByRole("combobox", { name: "Période" }).selectOption("custom");
   await page.getByLabel("Du", { exact: true }).fill("2026-01-03");
   await page.getByLabel("Au", { exact: true }).fill("2026-01-08");
   await page.getByRole("combobox", { name: "Programme" }).selectOption("00000000-0000-0000-0000-000000000001");
   const request = page.waitForRequest(request => request.url().includes("/api/loyalty/statistics?") && request.url().includes("period=custom"));
   await page.getByRole("button", { name: "Appliquer" }).click();
   const query = new URL((await request).url()).searchParams;
   expect(query.get("from")).toBe("2026-01-03"); expect(query.get("until")).toBe("2026-01-08");
   expect(query.get("program")).toBe("00000000-0000-0000-0000-000000000001"); expect(query.get("site")).toBe("site-a");
   await expect(page.getByText("Non disponible pour cet établissement.").first()).toBeVisible();
   await captureVisualAt1280(page, info, "personnalise", viewport.height);
   await page.getByRole("combobox", { name: "Période" }).selectOption("30d");
  }
  scenario = "empty"; await page.getByRole("combobox", { name: "Établissement" }).selectOption(""); await page.getByRole("button", { name: "Appliquer" }).click();
  await expect(page.getByText("Aucun tampon attribué pour cette période et ces filtres.")).toBeVisible();
  if (viewport.width === 1280) await captureVisualAt1280(page, info, "vide", viewport.height);
  scenario = "error"; await page.getByRole("button", { name: "Appliquer" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "indisponibles" })).toBeVisible();
  if (viewport.width === 1280) await captureVisualAt1280(page, info, "erreur", viewport.height);
  await assertNoPageOverflow(page);
 });
}

test("@visual-1280 statistiques sans programme : une invitation sans lecture du tableau", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.setViewportSize({ width: 1280, height: 720 });
  let requests = 0;
  await page.route("**/api/**", route => {
    if (new URL(route.request().url()).pathname === "/api/loyalty/statistics") requests++;
    return route.fulfill({ json: {} });
  });
  await page.goto("/dev/loyalty-statistics?empty=1");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await expect(page.getByRole("heading", { name: "Créez votre programme de fidélité" })).toBeVisible();
  const create = page.getByRole("link", { name: "Créer mon programme" });
  await expect(create).toHaveAttribute("href", "/loyalty?new=1");
  await expect(create).toHaveAttribute("data-variant", "primary");
  await expect(create).toHaveCSS("background-color", "rgb(97, 31, 105)");
  await page.setViewportSize({ width: 1680, height: 900 });
  const content = page.locator("main > .okado-loyalty-page");
  await expect(content).toHaveCSS("max-width", "1200px");
  await expect(content).toHaveCSS("margin-left", "0px");
  await expect(page.getByRole("heading", { name: "Évolution de l’activité" })).toHaveCount(0);
  await captureVisualAt1280(page, info, "statistiques-sans-programme");
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("statistiques-sans-programme-mobile.png") });
  expect(requests).toBe(0);
});
