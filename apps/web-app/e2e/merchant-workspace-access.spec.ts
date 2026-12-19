import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const width of [1280, 390]) test(`${width === 1280 ? "@visual-1280 " : ""}sélection d’un établissement autorisé entre deux comptes`, async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.setViewportSize({ width, height: width === 1280 ? 720 : 844 });
  await page.route("**/api/merchant/location", route => route.fulfill({ json: { locationId: "second-workspace" } }));
  await page.goto("/dev/page-performance?seed=ready&workspaces=2");
  const switcher = page.getByRole("button", { name: /site actif/i });
  await switcher.click();
  const target = page.getByRole("menuitemradio", { name: "Second commerce" });
  await expect(target).toBeVisible();
  await assertNoPageOverflow(page);
  if (width === 1280) await captureVisualAt1280(page, info, "workspaces-menu");
  else await page.screenshot({ path: info.outputPath("workspaces-mobile.png") });
  const request = page.waitForRequest(r => r.url().endsWith("/api/merchant/location") && r.method() === "POST");
  await target.click();
  expect((await request).postDataJSON()).toEqual({ locationId: "second-workspace" });
});

for (const reason of ["access-unavailable", "access-assistance"]) test(`@visual-1280 message d’accès ${reason}`, async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/connexion?reason=${reason}`);
  await expect(page.getByText(reason === "access-unavailable" ? "Accès temporairement indisponible. Réessayez plus tard." : "Votre accès nécessite une vérification. Contactez l’assistance.")).toBeVisible();
  await captureVisualAt1280(page, info, reason);
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath(`${reason}-mobile.png`) });
});
