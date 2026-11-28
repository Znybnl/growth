import { expect, test } from "@playwright/test";

test.describe("Parcours publics sûrs", () => {
  test("l’optimiseur d’images refuse les destinations non autorisées", async ({ request }) => {
    for (const destination of ["https://example.invalid/image.jpg", "http://127.0.0.1/image.jpg", "file:///image.jpg"]) {
      const response = await request.get(`/_next/image?url=${encodeURIComponent(destination)}&w=640&q=75`);
      expect(response.status(), destination).toBe(400);
    }
  });
  test("un QR code de prévisualisation invalide affiche une explication", async ({ page }) => {
    await page.goto("/campaign/e2e-preview-invalide?preview=1&previewToken=invalide");

    await expect(page.getByText("Prévisualisation indisponible")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ce QR code n'est plus valide" })).toBeVisible();
    await expect(page.getByText("Générez un nouveau QR code depuis votre espace marchand")).toBeVisible();
  });

  test("un code de retrait introuvable ne révèle aucune donnée", async ({ page, request }) => {
    const response = await page.goto("/redeem/E2E-CODE-INEXISTANT");

    expect(response?.headers()["referrer-policy"]).toBe("no-referrer");
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByRole("heading", { name: "QR code introuvable" })).toBeVisible();
    await expect(page.getByText("Ce code ne correspond à aucun gain disponible.")).toBeVisible();

    const apiResponse = await request.get("/api/public/redeem/E2E-CODE-INEXISTANT");
    expect(apiResponse.status()).toBe(404);
    expect(apiResponse.headers()["cache-control"]).toContain("no-store");
    expect(apiResponse.headers()["referrer-policy"]).toBe("no-referrer");
    expect(await apiResponse.json()).toEqual({ error: "Ce code de retrait est introuvable." });
  });

  test("un gain connu est rendu avec projection sûre sans GET initial du navigateur", async ({ page }) => {
    let lookupRequests = 0;
    await page.route("**/api/public/redeem/OK-5099", async (route) => {
      if (route.request().method() === "GET") lookupRequests += 1;
      await route.continue();
    });

    const response = await page.goto("/redeem/OK-5099");
    await expect(page.getByRole("heading", { name: "Bon retour 10%" })).toBeVisible();
    await expect(page.getByText("Lot expiré", { exact: true })).toBeVisible();
    await page.waitForLoadState("networkidle");

    expect(lookupRequests).toBe(0);
    const html = await response?.text();
    expect(html).not.toContain("ines@example.com");
    expect(html).not.toContain("lead-003");
    expect(html).not.toContain("Inès");
  });

  test("le retrait exceptionnel présente ses conditions et demande une confirmation distincte", async ({ page }) => {
    const publicContext = {
      status: "expired",
      campaignTitle: "Jeu Démonstration",
      prizeLabel: "Soin visage offert",
      prizeUsageConditions: "Sur rendez-vous. Offre non cumulable.",
      rewardAvailableAt: "2026-10-01T09:00:00.000Z",
      rewardExpiresAt: "2026-11-01T18:00:00.000Z",
      purchaseRequired: true,
      redeemedAt: undefined,
      merchantName: "Institut Exemple",
      merchantCity: "Lyon",
      isPreview: false,
    };
    let redemptionBody: Record<string, unknown> | undefined;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/api/public/redeem/*", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ context: publicContext }) });
        return;
      }
      const body = route.request().postDataJSON() as Record<string, unknown>;
      if (body.mode === "redeem") redemptionBody = body;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ context: { ...publicContext, status: body.mode === "redeem" ? "redeemed" : "expired", redeemedAt: "2026-11-28T10:00:00.000Z" } }),
      });
    });

    await page.goto("/redeem/SORA-E2E-EXCEPTION");
    await expect(page.getByRole("heading", { name: "Soin visage offert" })).toBeVisible();
    await expect(page.getByText("Sur rendez-vous. Offre non cumulable.")).toBeVisible();
    await expect(page.getByText(/Valable jusqu’au 1 nov\. 2026/)).toBeVisible();
    await expect(page.getByText("Retrait impossible : période terminée")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await page.getByRole("button", { name: "Valider en tant que commerçant" }).click();
    await page.getByLabel("PIN commerçant").fill("1234");
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page.getByText("Retrait exceptionnel", { exact: true })).toBeVisible();
    await page.screenshot({ path: "../../docs/releases/issue-860-screenshots/redemption-exception-simulated-390.png", fullPage: true });
    await expect(page.getByLabel("Motif du retrait exceptionnel")).toBeVisible();
    await page.getByRole("checkbox", { name: /Achat vérifié/ }).check();
    await page.getByLabel("Motif du retrait exceptionnel").fill("Accord responsable");
    await page.getByRole("button", { name: "CONFIRMER LE RETRAIT EXCEPTIONNEL" }).click();
    await expect(page.getByRole("heading", { name: "Retrait enregistré" })).toBeVisible();
    expect(redemptionBody).toMatchObject({ mode: "redeem", pin: "1234", forceRedemption: true, purchaseConfirmed: true, forceReason: "Accord responsable" });
  });

  test("le QR de retrait est généré sans exposer le gain", async ({ request }) => {
    const response = await request.get("/api/public/redeem/E2E-CODE-TEST/qr");

    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("image/svg+xml");
    expect(response.headers()["referrer-policy"]).toBe("no-referrer");
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["content-disposition"]).toBe('inline; filename="qr-retrait.svg"');
    await expect(response.text()).resolves.toContain("<svg");
  });
});
