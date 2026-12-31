import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`contacts synthétiques : recherche, filtres et pagination ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/dev/contacts-proof");
    await expect(page.getByRole("heading", { name: "Contacts", exact: true })).toBeVisible();
    await expect(page.getByText("34 contacts")).toBeVisible();
    const results = viewport.width < 640 ? page.getByRole("list") : page.getByRole("table");
    await page.getByRole("link", { name: "Suivant" }).click();
    await expect(results.getByRole("link", { name: "client26@exemple.test", exact: true })).toBeVisible();
    await page.getByLabel("Recherche").fill("client3@");
    await page.getByRole("button", { name: "Filtrer" }).click();
    await expect(results.getByRole("link", { name: "client3@exemple.test", exact: true })).toBeVisible();
    await page.getByLabel("Recherche").fill("");
    await page.getByLabel("Source").selectOption("manual");
    await page.getByRole("button", { name: "Filtrer" }).click();
    await expect(page.getByText("17 contacts")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
