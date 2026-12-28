import { expect, test } from "@playwright/test";

test("les prix publics suivent le pays choisi sur Tarifs", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/tarifs?country=CH");
  const country = page.getByLabel("Pays de facturation");
  await expect(country).toHaveValue("CH");
  await expect(page.getByText("20 CHF", { exact: true })).toBeVisible();
  await expect(page.getByText(/Prix affiché pour la Suisse/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("tarifs-chf-1280x720.png"), fullPage: false });

  await page.setViewportSize({ width: 390, height: 844 });
  await country.selectOption("CA");
  await expect(page).toHaveURL(/country=CA/);
  await expect(page.getByText("29 $", { exact: true })).toBeVisible();
  await expect(page.getByText(/Prix affiché pour le Canada/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("tarifs-cad-mobile.png"), fullPage: false });

  await country.selectOption("FR");
  await expect(page).toHaveURL(/country=FR/);
  await expect(page.getByText("20 €", { exact: true })).toBeVisible();
});
