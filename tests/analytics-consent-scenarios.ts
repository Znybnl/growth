import { expect, test } from "@playwright/test";

// Shared scenarios exercise the real banner and SDK in each independently built app.
export function analyticsConsentScenarios(entryPath: string, navigationPath: string) {
  // Exercise consenting human traffic: PostHog drops headless client hints.
  // This only affects the local test browser; production keeps its bot filtering.
  test.use({ viewport: { width: 1280, height: 720 }, userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36" });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      Object.defineProperty(navigator, "userAgentData", { get: () => undefined });
    });
    await page.route(/https:\/\/[^/]*posthog\.com\//, async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: '{"status":1}' });
    });
    await page.route("**/_vercel/insights/**", (route) => route.fulfill({ status: 200, body: "" }));
  });

  // These browser flows verify consent UI, storage, and navigation. The SDK's
  // capture behavior for each consent state is verified by the unit tests.
  test("sans accord puis refus : PostHog cookieless continue, navigation disponible et préférence durable", async ({ page, context }, testInfo) => {
    await page.goto(entryPath);
    const preferences = page.getByRole("region", { name: "Votre choix de mesure d’audience" });
    await expect(preferences).toBeVisible();
    const reject = preferences.getByRole("button", { name: "Continuer sans accepter", exact: true });
    const accept = preferences.getByRole("button", { name: "Accepter les cookies", exact: true });
    await expect(accept).toBeVisible();
    await expect(reject).toBeVisible();
    await expect(preferences.getByText("Détails sur la mesure et votre choix")).toBeVisible();
    await expect(preferences.getByRole("link", { name: "Confidentialité", exact: true })).toBeVisible();
    const actions = preferences.locator(".okado-cookie-actions");
    await expect(actions).toHaveCSS("flex-direction", "row");
    await expect(accept).toHaveCSS("background-color", "rgb(97, 31, 105)");
    await expect(accept).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(reject).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(reject).toHaveCSS("border-top-color", "rgb(97, 31, 105)");
    await expect(reject).toHaveCSS("border-top-width", "1px");
    await expect(accept).toHaveCSS("min-height", "48px");
    const acceptBox = (await accept.boundingBox())!;
    const rejectBox = (await reject.boundingBox())!;
    expect(Math.abs(acceptBox.width - rejectBox.width)).toBeLessThanOrEqual(1);
    await preferences.screenshot({ path: testInfo.outputPath("cookie-choices.png") });
    await page.screenshot({ path: testInfo.outputPath("analytics-choices-1280x720.png") });
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 720 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await expect(actions).toHaveCSS("flex-direction", "column");
      await expect(reject).toBeInViewport();
      await expect(accept).toBeInViewport();
      await preferences.screenshot({ path: testInfo.outputPath(`analytics-choices-${width}.png`) });
    }
    await page.setViewportSize({ width: 1280, height: 720 });
    expect((await context.cookies()).some((cookie) => cookie.name.startsWith("ph_"))).toBe(false);
    await reject.click();
    await expect(preferences).toBeHidden();
    const choice = (await context.cookies()).find((cookie) => cookie.name === "okado_analytics_consent")!;
    expect(JSON.parse(decodeURIComponent(choice.value)).choice).toBe("rejected");
    await page.goto(navigationPath);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(preferences).toBeHidden();
    const unchanged = (await context.cookies()).find((cookie) => cookie.name === choice.name)!;
    expect(unchanged.value).toBe(choice.value);
    await page.goto(entryPath);
    await page.getByRole("button", { name: "Gérer les cookies" }).click();
    await expect(preferences).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  });

  test("accord puis retrait : flux identifié stoppé, flux cookieless maintenu", async ({ page, context }) => {
    await page.goto(entryPath + "?email=private%40example.test&token=secret#private");
    const preferences = page.getByRole("region", { name: "Votre choix de mesure d’audience" });
    await preferences.getByRole("button", { name: "Accepter les cookies", exact: true }).click();
    await expect(preferences).toBeHidden();
    expect((await context.cookies()).some((cookie) => cookie.name.startsWith("ph_"))).toBe(true);
    await page.getByRole("button", { name: "Gérer les cookies" }).click();
    await preferences.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();
    await expect(preferences).toBeHidden();
    expect((await context.cookies()).some((cookie) => cookie.name.startsWith("ph_"))).toBe(false);
    await page.goto(navigationPath);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Gérer les cookies" })).toBeVisible();
    expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("ph_")))).toEqual([]);
  });

  test("ancien choix invalide : nouvelle demande, mesure cookieless et aucun cookie d’identification", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "okado_analytics_consent", value: encodeURIComponent(JSON.stringify({ version: "old", choice: "accepted", decidedAt: Date.now() })), url: baseURL! }]);
    await page.goto(entryPath);
    await expect(page.getByRole("region", { name: "Votre choix de mesure d’audience" })).toBeVisible();
    expect((await context.cookies()).some((cookie) => cookie.name.startsWith("ph_"))).toBe(false);
  });
}
