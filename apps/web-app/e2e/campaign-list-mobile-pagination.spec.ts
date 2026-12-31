import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
});

test("mobile : accès Actives, métriques compactes et pagination préservant les filtres", async ({ page }) => {
  for (const [width, height] of [[320, 568], [390, 740], [412, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/dev/campaign-list-proof");
    const table = page.getByRole("table", { name: "Jeux et indicateurs" });
    const statusLinks = page.getByRole("navigation", { name: "Filtre rapide par statut" });
    await expect(statusLinks.getByRole("link", { name: /^Actifs \(\d+\)$/ })).toBeVisible();
    const selectedStatusLink = statusLinks.locator('a[aria-current="page"]');
    await expect(selectedStatusLink).toHaveAccessibleName("Tous (40)");
    await expect.poll(() => selectedStatusLink.evaluate((element) => getComputedStyle(element).color)).toBe("rgb(97, 31, 105)");
    await expect.poll(() => selectedStatusLink.evaluate((element) => getComputedStyle(element).borderBottomColor)).toBe("rgb(97, 31, 105)");
    await expect(table.getByRole("rowheader")).toHaveCount(10);
    await expect(table.getByRole("row").nth(1).getByText("Lots retirés", { exact: true })).toBeVisible();
    await expect(table.getByRole("row").nth(1).getByText("Participations")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Pagination des jeux" })).toContainText("1–10 sur 40");

    await statusLinks.getByRole("link", { name: /^Actifs \(\d+\)$/ }).click();
    await expect(page).toHaveURL(/status=active/);
    await expect.poll(() => statusLinks.locator('a[aria-current="page"]').evaluate((element) => getComputedStyle(element).color)).toBe("rgb(97, 31, 105)");
    await expect(table.getByRole("rowheader")).toHaveCount(10);
    await expect(table.getByText("En pause", { exact: true })).toHaveCount(0);

    await page.getByRole("link", { name: "Voir les 10 suivants" }).click();
    await expect(page).toHaveURL(/status=active&page=2|page=2&status=active/);
    await expect(page.getByRole("navigation", { name: "Pagination des jeux" })).toContainText("page 2 sur");

    await page.getByRole("searchbox").fill("samedi");
    await page.getByRole("searchbox").press("Enter");
    await expect(page).toHaveURL(/q=samedi&status=active/);
    await expect(page.getByText("Aucun jeu ne correspond à vos filtres", { exact: true })).toBeVisible();
    await statusLinks.getByRole("link", { name: /^En pause \(\d+\)$/ }).click();
    await expect(page).toHaveURL(/q=samedi&status=paused/);
    await expect.poll(() => statusLinks.locator('a[aria-current="page"]').evaluate((element) => getComputedStyle(element).color)).toBe("rgb(97, 31, 105)");
    await expect(table.getByRole("rowheader")).toHaveCount(1);
    await expect(table.getByText("Ticket du samedi au nom volontairement très long", { exact: true })).toBeVisible();
    await assertNoPageOverflow(page);
  }
});

test("@visual-1280 bureau : pagination et tableau restent visibles dans le shell", async ({ page }, info) => {
  for (const height of [600, 720]) {
    await page.setViewportSize({ width: 1280, height });
    await page.goto("/dev/campaign-list-proof");
    const statusLinks = page.getByRole("navigation", { name: "Filtre rapide par statut" });
    await expect(statusLinks.getByRole("link", { name: /Tous les jeux \(40\)/ })).toHaveAttribute("aria-current", "page");
    await expect(statusLinks.getByRole("link", { name: /^Actifs \(\d+\)$/ })).toBeInViewport();
    await expect(page.getByRole("main").getByRole("link", { name: "Créer un jeu" })).toBeInViewport();
    await expect(page.getByRole("table", { name: "Jeux et indicateurs" }).getByRole("columnheader", { name: "Taux de consommation" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Pagination des jeux" })).toContainText("1–10 sur 40");
    await assertNoPageOverflow(page);
    await captureVisualAt1280(page, info, `campaigns-list-${height}`, height);
  }
  await page.getByRole("navigation", { name: "Filtre rapide par statut" }).getByRole("link", { name: /^En pause \(\d+\)$/ }).click();
  await expect(page).toHaveURL(/status=paused/);
  await page.getByRole("searchbox").fill("samedi");
  await page.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL(/q=samedi&status=paused/);
  await expect(page.getByRole("rowheader")).toHaveCount(1);

  const type = page.getByRole("button", { name: "Filtrer par type de jeu" });
  await type.click();
  await page.getByRole("menuitem", { name: "Roue de la fortune" }).click();
  await expect(page).toHaveURL(/q=samedi&status=paused&type=wheel/);
  await expect(page.getByText("Aucun jeu ne correspond à vos filtres", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Roue de la fortune", exact: true }).click();
  await page.getByRole("menuitem", { name: "Ticket à gratter" }).click();
  await expect(page).toHaveURL(/q=samedi&status=paused&type=scratch/);
  await expect(page.getByRole("rowheader")).toHaveCount(1);
  await expect(page.getByRole("navigation", { name: "Filtre rapide par statut" })
    .getByRole("link", { name: "En pause (1)" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Effacer", exact: true }).click();
  await expect(type).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveValue("");

  await type.click();
  await page.getByRole("menuitem", { name: "Ticket à gratter" }).click();
  await page.getByRole("link", { name: "Voir les 10 suivants" }).click();
  await expect(page).toHaveURL(/type=scratch&page=2/);
  await page.getByRole("navigation", { name: "Filtre rapide par statut" })
    .getByRole("link", { name: /^Actifs \(\d+\)$/ }).click();
  await expect(page).toHaveURL(/status=active&type=scratch$/);
});
