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
    test.setTimeout(90_000);
    await page.goto(entryPath);
    const preferences = page.getByRole("region", { name: "Des cookies pour améliorer Okado" });
    const reject = preferences.getByRole("button", { name: "Continuer sans accepter", exact: true });
    const accept = preferences.getByRole("button", { name: "Accepter les cookies", exact: true });
    await expect(preferences).toBeVisible();
    await expect(accept).toBeVisible();
    await expect(reject).toBeVisible();
    await expect(preferences.getByRole("link", { name: "Politique de confidentialité" })).toHaveAttribute("href", "https://www.okado.app/confidentialite");
    await expect(preferences.getByText("Comment fonctionne la mesure", { exact: true })).toBeVisible();
    await preferences.screenshot({ path: testInfo.outputPath("cookie-choices.png") });

    const viewports = [
      { width: 320, height: 640 },
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 414, height: 844 },
      { width: 768, height: 900 },
      { width: 1280, height: 600 },
      { width: 1280, height: 720 },
      { width: 1440, height: 900 },
    ];
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await page.mouse.move(0, 0);
      const rejectBox = (await reject.boundingBox())!;
      const acceptBox = (await accept.boundingBox())!;
      expect(rejectBox.height).toBe(44);
      expect(acceptBox.height).toBe(44);
      expect(Math.abs(rejectBox.width - acceptBox.width)).toBeLessThan(1);
      expect(Math.abs(rejectBox.y - acceptBox.y) < 1).toBe(viewport.width >= 414);
      if (viewport.width < 414) expect(rejectBox.y).toBeLessThan(acceptBox.y);
      for (const button of [reject, accept]) {
        await expect(button).toHaveCSS("font-size", "14px");
        await expect(button).toHaveCSS("font-weight", "600");
        await expect(button).toHaveCSS("border-radius", "4px");
        await expect(button).toHaveCSS("border-top-width", "1px");
      }
      await expect(reject).toHaveCSS("color", "rgb(97, 31, 105)");
      await expect(reject).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await expect(reject).toHaveCSS("border-top-color", "rgb(97, 31, 105)");
      await expect(accept).toHaveCSS("color", "rgb(255, 255, 255)");
      await expect(accept).toHaveCSS("background-color", "rgb(97, 31, 105)");
      await expect(accept).toHaveCSS("border-top-color", "rgb(97, 31, 105)");
      const bounds = (await preferences.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.y).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
      if (viewport.width === 390 && viewport.height === 844) expect(bounds.height).toBeLessThanOrEqual(340);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      await preferences.screenshot({ path: testInfo.outputPath(`cookie-choices-${viewport.width}x${viewport.height}.png`) });
      if (viewport.width === 1280 && viewport.height === 720) {
        await page.screenshot({ path: testInfo.outputPath("analytics-choices-1280x720.png"), fullPage: false });
      }
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const details = preferences.locator("details");
    await details.locator("summary").click();
    await expect(details).toContainText("e-mail de connexion");
    await expect(details).toContainText("n’a pas été vérifiée");
    await preferences.screenshot({ path: testInfo.outputPath("cookie-details-390x844.png") });
    await details.locator("p").last().scrollIntoViewIfNeeded();
    await expect(details.getByText(/L’activation de cette mesure.*n’a pas été vérifiée/)).toBeVisible();
    await expect(details.getByRole("link")).toHaveCount(0);
    await preferences.screenshot({ path: testInfo.outputPath("cookie-details-bottom-390x844.png") });
    await preferences.evaluate((element: HTMLElement) => { element.scrollTop = 0; });
    await details.locator("summary").click();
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

  test("fermer sans choisir n’enregistre aucune préférence", async ({ page, context }) => {
    await page.goto(entryPath);
    const preferences = page.getByRole("region", { name: "Des cookies pour améliorer Okado" });
    await preferences.getByRole("button", { name: "Fermer sans enregistrer mon choix", exact: true }).click();
    await expect(preferences).toBeHidden();
    expect((await context.cookies()).some((cookie) => cookie.name === "okado_analytics_consent")).toBe(false);
    await page.reload();
    await expect(preferences).toBeVisible();
  });

  test("les deux choix restent utilisables au clavier en une interaction", async ({ page, context }) => {
    await page.goto(entryPath);
    const preferences = page.getByRole("region", { name: "Des cookies pour améliorer Okado" });
    const link = preferences.getByRole("link", { name: "Politique de confidentialité" });
    const details = preferences.getByText("Comment fonctionne la mesure", { exact: true });
    const reject = preferences.getByRole("button", { name: "Continuer sans accepter", exact: true });
    const accept = preferences.getByRole("button", { name: "Accepter les cookies", exact: true });

    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(details).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(reject).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(accept).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(preferences).toBeHidden();
    const choice = (await context.cookies()).find(cookie => cookie.name === "okado_analytics_consent")!;
    expect(JSON.parse(decodeURIComponent(choice.value)).choice).toBe("accepted");
  });

  test("accord puis retrait : flux identifié stoppé, flux cookieless maintenu", async ({ page, context }) => {
    await page.goto(entryPath + "?email=private%40example.test&token=secret#private");
    const preferences = page.getByRole("region", { name: "Des cookies pour améliorer Okado" });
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
    await expect(page.getByRole("region", { name: "Des cookies pour améliorer Okado" })).toBeVisible();

    expect((await context.cookies()).some((cookie) => cookie.name.startsWith("ph_"))).toBe(false);
  });
}
