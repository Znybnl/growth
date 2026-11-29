import { expect, test } from "@playwright/test";

import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 issue-882 : liste, titres longs, filtres et état sans résultat", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());

  await page.setViewportSize({ width: 1280, height: 720 });
  const response = await page.goto("/dev/campaign-list-proof");
  expect(response?.ok()).toBeTruthy();
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });

  const table = page.getByRole("table", { name: "Campagnes et indicateurs" });
  const rows = table.getByRole("row").filter({ has: page.getByRole("rowheader") });
  await expect(rows).toHaveCount(10);
  await expect(table.getByRole("columnheader", { name: "Jeu" })).toHaveCount(0);
  for (const label of ["Participations", "Gagnants", "Lots utilisés", "Taux de consommation"]) {
    await expect(table.getByRole("columnheader", { name: new RegExp(label) })).toBeVisible();
  }
  await expect(rows.nth(2).getByRole("rowheader")).toContainText("Ticket à gratter");
  await expect(rows.nth(2).getByRole("rowheader").locator("p").nth(1))
    .toHaveText("Participez à notre animation estivale pour découvrir des surprises préparées par l’équipe de l’Atelier Camélia à Saint‑Émilion");
  const longCampaignTitle = rows.nth(2).getByRole("rowheader").locator("p").first();
  await expect(longCampaignTitle).toHaveText("Cadeaux exceptionnels pour les clients de l'Atelier Camélia — été 2026");
  const longTitleLayout = await longCampaignTitle.evaluate(element => ({
    width: element.clientWidth,
    scrollWidth: element.scrollWidth,
    height: element.clientHeight,
    scrollHeight: element.scrollHeight,
  }));
  expect(longTitleLayout.scrollWidth).toBeLessThanOrEqual(longTitleLayout.width + 1);
  expect(longTitleLayout.scrollHeight).toBeLessThanOrEqual(longTitleLayout.height + 1);
  expect(longTitleLayout.height).toBeGreaterThan(21);
  const longWordTitle = rows.nth(3).getByRole("rowheader").locator("p").first();
  await expect(longWordTitle).toHaveText("IntergénérationnellesRecommandationsExceptionnelles");
  const longWordLayout = await longWordTitle.evaluate(element => ({
    width: element.clientWidth,
    scrollWidth: element.scrollWidth,
    height: element.clientHeight,
    scrollHeight: element.scrollHeight,
  }));
  expect(longWordLayout.scrollWidth).toBeLessThanOrEqual(longWordLayout.width + 1);
  expect(longWordLayout.scrollHeight).toBeLessThanOrEqual(longWordLayout.height + 1);
  const htmlBytes = (await response!.body()).byteLength;
  const desktopMetrics = await table.evaluate(element => Array.from(element.querySelectorAll<HTMLElement>("[role=row]"))
    .filter(row => row.querySelector("[role=rowheader]"))
    .slice(0, 5)
    .map(row => {
      const identity = row.querySelector<HTMLElement>("[role=rowheader]");
      const title = identity?.querySelector<HTMLElement>("p");
      return {
        title: title?.textContent?.trim(),
        identityWidth: Math.round(identity?.getBoundingClientRect().width ?? 0),
        rowHeight: Math.round(row.getBoundingClientRect().height),
        titleClientWidth: Math.round(title?.clientWidth ?? 0),
        titleScrollWidth: Math.round(title?.scrollWidth ?? 0),
        titleClientHeight: Math.round(title?.clientHeight ?? 0),
        titleScrollHeight: Math.round(title?.scrollHeight ?? 0),
      };
    }));
  console.log(`[issue-882] desktop ${JSON.stringify({ htmlBytes, rows: desktopMetrics })}`);
  await captureVisualAt1280(page, info, "issue-882-campaigns-desktop", 720);

  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  const mobileMetrics = await rows.evaluateAll(elements => elements.slice(0, 3).map(row => ({
    title: row.querySelector<HTMLElement>("[role=rowheader] p")?.textContent?.trim(),
    rowHeight: Math.round(row.getBoundingClientRect().height),
  })));
  console.log(`[issue-882] mobile ${JSON.stringify(mobileMetrics)}`);
  expect(mobileMetrics[0].rowHeight).toBeLessThan(200);
  expect(mobileMetrics[1].rowHeight).toBeLessThan(218);
  await expect(rows.first().getByRole("rowheader")).toContainText("Roue de la fortune");
  const mobilePath = info.outputPath("issue-882-campaigns-mobile-390x844.png");
  await page.screenshot({ path: mobilePath, animations: "disabled" });
  await info.attach("Liste Campagnes mobile — 390×844", { path: mobilePath, contentType: "image/png" });

  for (const [width, height] of [
    [320, 640], [360, 800], [390, 844], [414, 844], [768, 900],
    [1024, 900], [1100, 900], [1200, 900], [1280, 600], [1280, 720], [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await assertNoPageOverflow(page);
    await expect(rows).toHaveCount(10);
  }

  const titleQuery = new URLSearchParams({ q: "atelier", status: "active" }).toString();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/dev/campaign-list-proof?${titleQuery}`);
  const filteredRows = page.getByRole("table", { name: "Campagnes et indicateurs" }).getByRole("row")
    .filter({ has: page.getByRole("rowheader") });
  await expect(filteredRows).toHaveCount(1);
  await expect(filteredRows.first().getByRole("rowheader")).toContainText("Atelier Camélia");
  await captureVisualAt1280(page, info, "issue-882-campaigns-title-filter", 720);

  const subtitleQuery = new URLSearchParams({ q: "surprises préparées", status: "active" }).toString();
  await page.goto(`/dev/campaign-list-proof?${subtitleQuery}`);
  await expect(page.getByRole("table", { name: "Campagnes et indicateurs" }).getByRole("row")
    .filter({ has: page.getByRole("rowheader") })).toHaveCount(1);

  await page.goto(`/dev/campaign-list-proof?${new URLSearchParams({ q: "aucun-resultat-okado" })}`);
  await expect(page.getByText("Aucune campagne trouvée")).toBeVisible();
  await captureVisualAt1280(page, info, "issue-882-campaigns-no-results", 720);

  await page.goto("/dev/campaign-list-proof?empty=1");
  await expect(page.getByText("Aucune campagne trouvée")).toBeVisible();
  await captureVisualAt1280(page, info, "issue-882-campaigns-empty", 720);
});
