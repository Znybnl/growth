import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

type PrizeStockPayload = {
  id: string;
  totalQuantity: number | null;
  remainingQuantity?: number | null;
  expectedRemainingQuantity?: number | null;
};

for (const [width, height] of [[1280, 720], [1280, 600], [390, 844]]) {
  test(`@visual-1280 éditeur classique : stock disponible et confirmation à ${width}×${height}`, async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.route(/https:\/\//, route => route.abort());
    await page.setViewportSize({ width, height });

    const writes: PrizeStockPayload[] = [];
    let conflict: number | undefined;
    await page.route("**/api/campaigns/setup", route => {
      const { prizes } = route.request().postDataJSON() as { prizes: PrizeStockPayload[] };
      writes.push(prizes[0]);
      if (conflict !== undefined) {
        return route.fulfill({ status: 409, json: { errorCode: "stock_conflict", prizeId: prizes[0].id, current: conflict } });
      }
      return route.fulfill({ status: 201, json: { campaign: { id: "template-proof-campaign" } } });
    });

    await page.goto("/dev/template-rendering-proof?mode=editor-prize-budget&template=classic");
    const initial = page.locator('input[placeholder="Illimité"][readonly]');
    const available = page.locator('input[placeholder="Illimité"]:not([readonly])');
    const save = page.getByRole("button", { name: "Enregistrer", exact: true });
    const saved = page.getByRole("dialog", { name: "Jeu enregistré" });
    const closeSaved = saved.getByRole("button", { name: "Continuer" });
    const refused = page.getByRole("dialog", { name: "Enregistrement impossible" });
    const closeRefused = refused.getByRole("button", { name: "Continuer" });
    await expect(initial).toHaveValue("");
    await expect(available).toHaveValue("");
    await available.scrollIntoViewIfNeeded();
    await expect(available).toBeInViewport();
    if (width === 1280) await captureVisualAt1280(page, info, "stock-disponible-classique", height);

    await save.click();
    await closeSaved.click();
    expect(writes[0]).toMatchObject({ totalQuantity: null });
    expect(writes[0]).not.toHaveProperty("remainingQuantity");
    expect(writes[0]).not.toHaveProperty("expectedRemainingQuantity");

    await available.fill("12");
    conflict = 7;
    await save.click();
    await expect(refused).toContainText("est maintenant de 7");
    await expect(refused).toContainText("confirmer votre saisie (12)");
    await expect(closeRefused).toBeInViewport();
    expect(writes[1]).toMatchObject({ totalQuantity: null, remainingQuantity: 12, expectedRemainingQuantity: null });
    if (width === 1280) await captureVisualAt1280(page, info, "conflit-stock-classique", height);
    else {
      await assertNoPageOverflow(page);
      await page.screenshot({ path: info.outputPath("conflit-stock-classique-mobile.png") });
    }
    await closeRefused.click();
    await expect(available).toHaveValue("12");

    conflict = undefined;
    await save.click();
    await closeSaved.click();
    expect(writes[2]).toMatchObject({ totalQuantity: null, remainingQuantity: 12, expectedRemainingQuantity: 7 });

    await available.fill("0");
    await save.click();
    await closeSaved.click();
    expect(writes[3]).toMatchObject({ totalQuantity: null, remainingQuantity: 0, expectedRemainingQuantity: 12 });

    await available.fill("");
    await save.click();
    await closeSaved.click();
    expect(writes[4]).toMatchObject({ totalQuantity: null, remainingQuantity: null, expectedRemainingQuantity: 0 });
  });
}
