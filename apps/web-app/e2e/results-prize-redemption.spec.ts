import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const { width, height } of [{ width: 1280, height: 720 }, { width: 1280, height: 600 }, { width: 390, height: 844 }]) {
  test("@visual-1280 Résultats — confirmation d’achat et refus à " + width + "×" + height, async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.setViewportSize({ width, height });
    const commands: unknown[] = [];
    await page.route("**/api/merchant/leads/*/redeem", async (route) => {
      commands.push(route.request().postDataJSON());
      await route.fulfill(commands.length === 1
        ? { status: 400, json: { error: "Lot déjà retiré" } }
        : { json: { lead: { id: "results-lead-2", status: "redeemed" } } });
    });
    await page.goto("/dev/results-proof?scenario=activity&shell=1");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const button = page.locator("tr").filter({ hasText: "Alexandre" }).getByRole("button", { name: "Marquer récupéré" });
    await expect(page.locator(".okado-workspace-shell")).toBeVisible();
    if (width < 768) {
      const table = page.locator("#results-contacts .okado-responsive-table__desktop");
      await expect.poll(() => table.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    }
    await button.click();

    const dialog = page.getByRole("dialog", { name: "Confirmer l’achat" });
    await expect(dialog.getByRole("button", { name: "Annuler" })).toBeFocused();
    await expect(dialog.getByRole("button", { name: "Achat vérifié" })).toBeInViewport();

    async function capture(name: string) {
      if (width === 1280) {
        await captureVisualAt1280(page, info, name, height);
      } else {
        await assertNoPageOverflow(page);
        const path = info.outputPath(name + "-mobile.png");
        await page.screenshot({ path, animations: "disabled" });
        await info.attach(name, { path, contentType: "image/png" });
      }
    }

    await capture("retrait-confirmation-achat");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
    expect(commands).toHaveLength(0);

    await button.click();
    await dialog.getByRole("button", { name: "Achat vérifié" }).click();
    const alert = page.getByRole("alert").filter({ hasText: "Lot déjà retiré" });
    await expect(alert).toBeVisible();
    await alert.scrollIntoViewIfNeeded();
    await capture("retrait-refus");
    expect(commands).toEqual([{ purchaseConfirmed: true }]);

    await button.click();
    const success = page.waitForResponse((response) => response.url().endsWith("/results-lead-2/redeem") && response.ok());
    await dialog.getByRole("button", { name: "Achat vérifié" }).click();
    await success;
    await expect(dialog).toBeHidden();
    expect(commands).toEqual([{ purchaseConfirmed: true }, { purchaseConfirmed: true }]);
  });
}
