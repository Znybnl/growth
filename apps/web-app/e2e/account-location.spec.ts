import { expect, test } from "@playwright/test";
import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

import { signIn as cachedSignIn } from "./auth-session";

test.describe("Gestion des établissements", () => {
  test("autorise la création sans ville", async ({ page }) => {
    const email = process.env.OKADO_E2E_EMAIL;
    const password = process.env.OKADO_E2E_PASSWORD;
    if (!email || !password) {
      test.skip(true, "Définissez OKADO_E2E_EMAIL et OKADO_E2E_PASSWORD pour exécuter ce parcours avec le compte de test dédié.");
      return;
    }

    await cachedSignIn(page);
    await page.goto("/account#account-establishment");
    await page.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Ajouter un établissement", exact: true })).toBeVisible();

    await page.route("**/api/merchant/locations", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ merchant: { id: "merchant-test-location" } }),
      });
    });

    await page.getByPlaceholder("Maison Sora République").fill("Établissement sans ville");
    const requestPromise = page.waitForRequest("**/api/merchant/locations");
    await page.getByRole("button", { name: "Créer l’établissement", exact: true }).click();
    const request = await requestPromise;

    expect(JSON.parse(request.postData() ?? "{}")).toMatchObject({
      companyName: "Établissement sans ville",
      city: "",
    });
  });
});

test("le sélecteur conserve le site actif si le changement échoue", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/merchant/location", async (route) => {
    expect(route.request().method()).toBe("POST");
    expect(route.request().postDataJSON()).toEqual({ locationId: "dashboard-fixture-other-location" });
    await route.fulfill({ status: 500, json: { error: "Échec de test" } });
  });

  await page.goto("/dev/dashboard-activation-proof?scenario=workspace");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const selector = page.getByRole("button", { name: /Site actif Maison Botanique/ });
  await selector.click();
  const response = page.waitForResponse((response) => response.url().endsWith("/api/merchant/location"), { timeout: 10_000 });
  await page.getByRole("menuitemradio", { name: "Atelier Botanique" }).press("Enter");
  expect((await response).status()).toBe(500);
  await expect(selector).toBeEnabled();
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
});
