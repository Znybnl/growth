import { expect, test } from "@playwright/test";

import { assertNoPageOverflow } from "./helpers/visual-1280";

const screens = [
  {
    name: "Accueil",
    url: "/dev/dashboard-activation-proof?slow=1",
    heading: "Pilotez votre activité",
    loading: "Chargement des données de l’accueil…",
    loaded: "Contacts récents",
  },
  {
    name: "Mes jeux",
    url: "/dev/campaign-list-proof?slow=1",
    heading: "Vos jeux",
    mobileHeading: "Mes jeux",
    loading: "Chargement des jeux…",
    loaded: "Roue de bienvenue",
  },
  {
    name: "Résultats",
    url: "/dev/results-proof?slow=1",
    heading: "Résultats",
    loading: "Chargement des indicateurs de résultats…",
    loaded: "Contacts et gains",
  },
];

for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
  for (const screen of screens) {
    test(`${screen.name} : du squelette aux données à ${viewport.width} px`, async ({ page }, info) => {
      const pageErrors: string[] = [];
      page.on("pageerror", error => pageErrors.push(error.message));
      await page.setViewportSize(viewport);
      await page.route("**/api/merchant/email-alerts", route => route.fulfill({ json: {} }));
      await page.goto(screen.url, { waitUntil: "commit" });

      const loading = page.getByRole("status").filter({ hasText: screen.loading });
      await expect(loading).toBeVisible();
      await expect(page.getByRole("heading", { name: viewport.width < 768 && "mobileHeading" in screen ? screen.mobileHeading : screen.heading, exact: true })).toBeVisible();
      await expect(page.getByText(screen.loaded, { exact: true })).toHaveCount(0);
      await assertNoPageOverflow(page);
      await page.screenshot({ path: info.outputPath("chargement.png"), animations: "disabled" });

      await expect(page.getByText(screen.loaded, { exact: true }).filter({ visible: true }).first()).toBeVisible();
      await expect(loading).toHaveCount(0);
      await assertNoPageOverflow(page);
      expect(pageErrors).toEqual([]);
    });
  }
}

test("Mes jeux : le résultat vide apparaît après le chargement", async ({ page }) => {
  await page.goto("/dev/campaign-list-proof?slow=1&empty=1", { waitUntil: "commit" });
  const loading = page.getByRole("status").filter({ hasText: "Chargement des jeux…" });
  const empty = page.getByText("Aucun jeu créé", { exact: true });
  await expect(loading).toBeVisible();
  await expect(empty).toHaveCount(0);
  await expect(loading).toHaveCount(0);
  await expect(empty).toBeVisible();
});

test("Résultats : le sélecteur reste visible pendant le chargement des détails", async ({ page }) => {
  await page.goto("/dev/results-proof?slow=details", { waitUntil: "commit" });
  const loading = page.getByRole("status").filter({ hasText: "Chargement des contacts et des résultats…" });
  await expect(loading).toBeVisible();
  await expect(page.getByRole("heading", { name: "Résultats", exact: true })).toBeVisible();
  await expect(page.getByTestId("results-kpis")).toBeVisible();
  await expect(page.getByRole("link", { name: "Voir les contacts et gains" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Contacts et gains" })).toBeVisible();
  await expect(loading).toHaveCount(0);
});
