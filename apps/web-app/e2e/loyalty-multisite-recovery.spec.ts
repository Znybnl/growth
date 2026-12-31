import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

type Creation = { requestId: string; locationIds: string[]; reward: string };
const siteA = "Maison Douceur";
const siteB = "Maison Douceur — Centre";

for (const [width, height] of [[1280, 720], [1280, 600], [390, 844]]) {
  test(`@visual-1280 Fidélité : reprendre une création après changement de site à ${width}×${height}`, async ({ page, context, baseURL }, info) => {
    await page.setViewportSize({ width, height });
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.route(/https:\/\//, route => route.abort());
    await page.route("**/api/**", route => route.fulfill({ json: {} }));
    let activeSite = "site-a";
    await page.route("**/api/merchant/location", route => {
      activeSite = route.request().postDataJSON().locationId;
      return route.fulfill({
        headers: { "set-cookie": `okado-loyalty-test-site=${activeSite}; Path=/dev/loyalty; SameSite=Lax` },
        json: { locationId: activeSite },
      });
    });

    const attempts: Creation[] = [];
    const committed = new Map<string, { locationId: string; id: string; input: Creation }>();
    await page.route("**/api/loyalty/program", route => {
      const input = route.request().postDataJSON() as Creation;
      attempts.push(input);
      const existing = committed.get(input.requestId);
      if (existing) {
        expect(activeSite).toBe(existing.locationId);
        expect(input).toEqual(existing.input);
        return route.fulfill({ json: { id: existing.id } });
      }

      const id = `00000000-0000-4000-8000-00000000000${committed.size + 1}`;
      committed.set(input.requestId, { locationId: activeSite, id, input });
      return route.abort("connectionreset");
    });

    await page.goto("/dev/loyalty?multisite=1");
    const reward = page.getByLabel("Récompense", { exact: true });
    const save = page.getByRole("button", { name: "Enregistrer sans activer" });
    const failure = page.getByRole("alert").filter({ hasText: "L’enregistrement n’a pas été confirmé" });
    const location = page.getByRole("button", { name: /^Site actif/ });

    await reward.fill("Un café offert");
    await page.getByLabel(siteB, { exact: true }).check();
    await save.click();
    await expect(failure).toBeVisible();
    expect(attempts[0]).toMatchObject({ locationIds: ["site-a", "site-b"] });

    await location.click();
    await page.getByRole("menuitemradio", { name: siteB, exact: true }).click();
    await expect(location).toContainText(siteB);
    await expect(reward).toHaveValue("");
    await expect(page.getByLabel(siteA, { exact: true })).not.toBeChecked();
    await expect(page.getByLabel(siteB, { exact: true })).toBeChecked();
    await reward.fill("Un thé offert");
    await save.click();
    await expect(failure).toBeVisible();
    expect(attempts[1]).toMatchObject({ locationIds: ["site-b"], reward: "Un thé offert" });
    expect(attempts[1].requestId).not.toBe(attempts[0].requestId);

    await location.click();
    await page.getByRole("menuitemradio", { name: siteA, exact: true }).click();
    await expect(location).not.toContainText(siteB);
    await expect(reward).toHaveValue("Un café offert");
    await expect(page.getByLabel(siteA, { exact: true })).toBeChecked();
    await expect(page.getByLabel(siteB, { exact: true })).toBeChecked();
    await expect(page.getByRole("status").filter({ hasText: "Une création attend sa confirmation" })).toBeVisible();
    await save.scrollIntoViewIfNeeded();
    await expect(save).toBeInViewport();
    if (width === 1280) await captureVisualAt1280(page, info, "loyalty-reprise-multisite", height);
    else {
      await assertNoPageOverflow(page);
      await page.screenshot({ path: info.outputPath("loyalty-reprise-multisite-mobile.png") });
    }

    const response = page.waitForResponse(item => item.url().endsWith("/api/loyalty/program") && item.ok());
    await save.click();
    expect(await (await response).json()).toEqual({ id: committed.get(attempts[0].requestId)?.id });
    await page.waitForURL(/\/(?:loyalty\?program=|connexion(?:\?|$))/);
    expect(attempts[2]).toEqual(attempts[0]);
    expect(committed.size).toBe(2);
  });
}
