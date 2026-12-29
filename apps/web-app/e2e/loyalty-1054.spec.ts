import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const viewport of [{ width: 1280, height: 720 }, { width: 1280, height: 600 }, { width: 390, height: 844 }]) {
  test(`${viewport.width === 1280 ? "@visual-1280 " : ""}Fidélité : configuration et aperçu ${viewport.width}×${viewport.height}`, async ({ page, context, baseURL }, info) => {
    await page.setViewportSize(viewport);
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.route(/https:\/\//, route => route.abort());
    await page.route("**/api/**", route => route.fulfill({ json: { frequencies: [], enabled: false, days: 7, canEdit: true, updatedAt: null, counters: {}, items: [] } }));
    await page.goto("/dev/loyalty");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.getByRole("heading", { name: "Fidélité", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Enregistrer et activer" })).toHaveCSS("background-color", "rgb(97, 31, 105)");
    await expect(page.getByRole("button", { name: "Enregistrer et activer" })).toHaveCSS("border-radius", "4px");
    await expect(page.getByLabel("Récompense", { exact: true })).toHaveCSS("border-radius", "12px");
    await expect(page.getByLabel("Prévisualisation du programme")).toHaveCSS("border-radius", "16px");
    await expect(page.getByRole("heading", { name: "Fidélité", exact: true })).toHaveCSS("font-family", /Inter/i);
    await expect(page.getByRole("heading", { name: "Fidélité", exact: true }).locator("xpath=ancestor::header").locator(".okado-page-header__icon")).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    if (viewport.width === 1280) await captureVisualAt1280(page, info, "fidelite-initial", viewport.height);
    await expect(page.getByLabel("Nombre de tampons pour obtenir la récompense")).toHaveValue("10");
    await page.getByLabel("Nombre de tampons pour obtenir la récompense").fill("3");
    await page.getByLabel("Récompense", { exact: true }).fill("Un café offert");
    await page.getByLabel("Conditions de la récompense").fill("Sur place");
    await expect(page.getByLabel("Maison Douceur", { exact: true })).toBeChecked();
    await expect(page.getByLabel("Maison Douceur — Centre", { exact: true })).not.toBeChecked();
    await expect(page.getByLabel("Prévisualisation du programme")).toContainText("Un café offert");
    await assertNoPageOverflow(page);
    if (viewport.width === 1280) await captureVisualAt1280(page, info, "fidelite", viewport.height);
    else {
      await page.screenshot({ path: info.outputPath("fidelite-mobile.png"), fullPage: true });
      await page.getByLabel("Prévisualisation du programme").scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath("fidelite-apercu-mobile.png"), fullPage: false });
    }
    await page.getByRole("button", { name: "Enregistrer et activer" }).scrollIntoViewIfNeeded();
    if (viewport.width === 1280) await captureVisualAt1280(page, info, "creation-actions", viewport.height);
    else await page.screenshot({ path: info.outputPath("creation-actions-mobile.png"), fullPage: false });
    await page.route("**/api/loyalty/program", route => route.fulfill({ status: 500, json: { error: "erreur" } }));
    const request = page.waitForRequest(request => request.url().includes("/api/loyalty/program") && request.method() === "POST");
    await page.getByRole("button", { name: "Enregistrer sans activer" }).click();
    expect((await request).postDataJSON()).toMatchObject({ programId: null, threshold: 3, reward: "Un café offert", conditions: "Sur place", locationIds: ["site-a"], requestId: expect.any(String) });
    await expect(page.getByRole("alert").filter({ hasText: "L’enregistrement n’a pas été confirmé" })).toBeVisible();
    if (viewport.width === 1280) await captureVisualAt1280(page, info, "fidelite-erreur", viewport.height);
  });
}
