import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const viewport of [{ width: 1280, height: 720 }, { width: 1280, height: 600 }, { width: 390, height: 844 }, { width: 320, height: 740 }, { width: 412, height: 844 }]) {
  test(`@visual-1280 Mon compte : navigation stable au défilement ${viewport.width}x${viewport.height}`, async ({ page, context, baseURL }, info) => {
    await page.setViewportSize(viewport);
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.route(/https:\/\//, route => route.abort());
    await page.route("**/api/**", route => route.fulfill({ json: { frequencies: [], enabled: false, days: 7, canEdit: true, updatedAt: null, counters: {}, items: [] } }));
    await page.goto("/dev/affiliate-accounts?mode=account&enabled=1");
    const main = page.getByRole("main");
    const tabs = page.getByRole("tablist", { name: "Sections du compte" });
    const toolbar = page.locator(".okado-account-toolbar");
    const save = toolbar.getByRole("button", { name: "Enregistrer", exact: true });
    await expect(tabs).toBeVisible();
    await expect(tabs.getByRole("tab", { selected: true })).toBeInViewport({ ratio: 1 });
    await expect(save).toBeInViewport();
    await page.screenshot({ path: info.outputPath(`account-initial-${viewport.width}x${viewport.height}.png`) });
    await page.evaluate(() => document.fonts.ready);
    for (const position of [500, 900, 100000]) {
      await main.evaluate((node, top) => { node.scrollTop = top; }, position);
      await expect.poll(async () => {
        const [nav, root] = await Promise.all([tabs.boundingBox(), main.boundingBox()]);
        return nav!.y - root!.y;
      }).toBeGreaterThanOrEqual(0);
      const [nav, root] = await Promise.all([tabs.boundingBox(), main.boundingBox()]);
      expect(nav!.y - root!.y).toBeLessThan(12);
      await expect(tabs.getByRole("tab", { name: "Utilisateur", exact: true })).toBeInViewport();
      await expect(save).toBeInViewport();
      const [button, navBounds] = await Promise.all([save.boundingBox(), tabs.boundingBox()]);
      expect(button!.x >= navBounds!.x + navBounds!.width || button!.y >= navBounds!.y + navBounds!.height).toBe(true);
    }
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath(`account-scrolled-${viewport.width}x${viewport.height}.png`) });
    await tabs.getByRole("tab", { name: "Utilisateur", exact: true }).click();
    await main.evaluate(node => { node.scrollTop = 0; });
    const firstNameLabel = page.getByText("Prénom (facultatif)", { exact: true });
    const lastNameLabel = page.getByText("Nom (facultatif)", { exact: true });
    await expect(firstNameLabel).toBeInViewport();
    await expect(lastNameLabel).toBeInViewport();
    if (viewport.width === 1280) {
      await captureVisualAt1280(page, info, "mon-compte-noms-facultatifs", viewport.height);
    }
    const notifications = page.locator("section").filter({ has: page.getByRole("heading", { name: "Notifications de gains" }) });
    await notifications.scrollIntoViewIfNeeded();
    const notificationHeading = notifications.getByRole("heading", { name: "Notifications de gains" });
    const sectionBox = await notifications.boundingBox();
    const tabsBox = await tabs.boundingBox();
    expect(sectionBox).not.toBeNull();
    expect(tabsBox).not.toBeNull();
    if (sectionBox!.y < tabsBox!.y + tabsBox!.height + 20) {
      await main.evaluate((node, offset) => { node.scrollTop -= offset; }, tabsBox!.y + tabsBox!.height + 20 - sectionBox!.y);
    }
    await expect(notificationHeading).toBeInViewport();
    const [visibleSection, visibleTabs] = await Promise.all([notifications.boundingBox(), tabs.boundingBox()]);
    expect(visibleSection!.y).toBeGreaterThanOrEqual(visibleTabs!.y + visibleTabs!.height + 12);
    await expect(notifications).toContainText("Ce réglage est personnel et s’applique à tous les établissements auxquels vous avez accès.");
    await expect(notifications).toContainText("Maison Douceur — deuxième site");
    if (viewport.width === 1280) {
      await captureVisualAt1280(page, info, "mon-compte-notifications-globales", viewport.height);
    }
    await page.getByLabel("Prénom").fill("Camille modifiée");
    await main.evaluate(node => { node.scrollTop = node.scrollHeight; });
    await tabs.getByRole("tab", { name: "Abonnement", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Changer de section ?", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    const request = page.waitForRequest(r => r.url().endsWith("/api/account") && r.method() === "POST");
    await save.click();
    expect((await request).postDataJSON().firstName).toBe("Camille modifiée");
    await expect(page.getByRole("heading", { name: "Modifications enregistrées", exact: true })).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Fermer", exact: true }).click();
    await tabs.getByRole("tab", { name: "Utilisateur", exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.getByRole("tab", { name: "Abonnement", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(tabs.getByRole("tab", { selected: true })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("tabpanel")).toBeInViewport();
    await assertNoPageOverflow(page);
  });
}
