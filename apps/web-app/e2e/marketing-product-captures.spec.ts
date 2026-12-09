import { expect, test } from "@playwright/test";
import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("marketing : capture du vrai tableau marchand sur données fictives", async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await context.route(/https:\/\//, route => route.abort());
  await context.route("**/api/**", route => route.fulfill({ json: { items: [], emailCount: 0 } }));
  try {
    const page = await context.newPage();
    await page.goto("/dev/template-rendering-proof?mode=dashboard-responsive-marketing&business=restaurant");
    await expect(page.getByRole("heading", { name: "Pilotez vos jeux" })).toBeVisible();
    await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(16);
    await expect(page.getByTestId("activity-plot")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: ".okado-workspace-shell{height:auto!important;min-height:100vh;overflow:visible!important}.okado-workspace-shell>div.flex.h-full{height:auto!important;min-height:100vh}.okado-workspace-shell main{flex:none!important;height:auto!important;max-height:none!important;overflow:visible!important}[data-testid='recent-campaigns-scroll']{max-height:none!important;overflow:visible!important}header.sticky{visibility:hidden!important}nextjs-portal{display:none!important}" });
    for (const [label, width, height] of [["desktop-1280", 1280, 720], ["tablet-768", 768, 900], ["mobile-390", 390, 844]] as const) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `aucun débordement à ${width}px`).toBeLessThanOrEqual(width);
      await expect(page.getByRole("heading", { name: "Pilotez vos jeux" })).toBeVisible();
      await expect(page.getByRole("table").locator("tbody tr")).toHaveCount(16);
      if (width === 390) await page.addStyleTag({ content: "main > div{height:810px!important;overflow:hidden!important}" });
      await page.locator("main > div").screenshot({ path: info.outputPath(`merchant-dashboard-${label}.png`), animations: "disabled" });
    }
  } finally { await context.close(); }
});
