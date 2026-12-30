import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const [width, height] of [[1280, 720], [1280, 600], [768, 900], [390, 844]]) {
  test(`@visual-1280 Fidélité : sélecteur et aide à ${width} × ${height}`, async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.route("**/api/**", route => route.fulfill({ json: {} }));
    await page.setViewportSize({ width, height });
    await page.goto("/dev/loyalty-activation?active=1&multiple=1");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const link = page.getByLabel("Lien d’inscription");
    await expect(link).toBeVisible();
    await expect(link).not.toBeEditable();
    await assertNoPageOverflow(page);
    if (width === 1280 && height === 720) await captureVisualAt1280(page, info, "fidelite");
    else await page.screenshot({ path: info.outputPath(`fidelite-${width}x${height}.png`), animations: "disabled" });

    const selector = page.getByRole("combobox", { name: "Programme de fidélité" });
    await selector.click();
    await expect(page.getByRole("option", { name: "Un café offert Actif" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("option", { name: "Un thé offert Inactif" })).toBeVisible();
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath(`programmes-${width}x${height}.png`), animations: "disabled" });
    await page.keyboard.press("Escape");
    await expect(selector).toBeFocused();

    await page.goto("/dev/loyalty-activation");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(link).toHaveCount(0);
    const sites = page.getByRole("group", { name: "Établissements participants" });
    const help = sites.locator("summary");
    const checkbox = sites.getByRole("checkbox");
    const checked = await checkbox.isChecked();
    await help.press("Enter");
    await expect(sites.getByText("Cocher un établissement ne l’active pas.", { exact: false })).toBeVisible();
    expect(await checkbox.isChecked()).toBe(checked);
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath(`aide-etablissements-${width}x${height}.png`), animations: "disabled" });
    await help.press("Enter");
    await expect(sites.getByText("Cocher un établissement ne l’active pas.", { exact: false })).toBeHidden();
  });
}

test("Fidélité : contenu aligné à gauche sur grand écran", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.setViewportSize({ width: 1680, height: 900 });
  await page.goto("/dev/loyalty-activation?active=1");
  const content = page.locator("main > .okado-loyalty-program");
  await expect(content).toHaveCSS("margin-left", "0px");
  await expect(content).toHaveCSS("max-width", "1200px");
  await assertNoPageOverflow(page);
});

for (const [route, name] of [
  ["/dev/dashboard-activation-proof", "accueil"],
  ["/dev/results-proof", "resultats"],
  ["/dev/loyalty-statistics", "statistiques-fidelite"],
]) {
  test(`En-tête partagé : ${name}`, async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.route("**/api/**", route => route.fulfill({ status: 503, json: {} }));
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(route);
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const description = page.locator(".okado-page-header h1 + p").first();
    await expect(description).toBeVisible();
    await expect(description).toHaveCSS("margin-top", "8px");
    await captureVisualAt1280(page, info, `entete-${name}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(".okado-page-header h1").first()).toBeVisible();
    await expect(description).toBeHidden();
    await assertNoPageOverflow(page);
  });
}
