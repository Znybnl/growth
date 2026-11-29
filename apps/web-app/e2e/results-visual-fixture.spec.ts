import { expect, test } from "@playwright/test";

import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test.describe("Résultats — revue responsive sur fixtures locales", () => {
  test("compare l’ancienne hiérarchie et la page réorganisée sur les principaux formats", async ({ page, context }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL as string;
    await rejectAnalyticsForVisualTests(context, baseURL);
    const viewports = [
      { width: 320, height: 640 },
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 414, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 900 },
      { width: 1280, height: 600 },
      { width: 1280, height: 720 },
      { width: 1440, height: 900 },
    ];

    for (const layout of ["before", "after"] as const) {
      for (const { width, height } of viewports) {
        await page.setViewportSize({ width, height });
        await page.goto(`/dev/results-proof?scenario=activity&layout=${layout}`);
        await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
        await expect(page.locator("h1")).toHaveText(layout === "before" ? /Jeu de bienvenue/ : "Résultats");

        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }));
        expect(dimensions.content, `Pas de débordement horizontal à ${width}px (${layout})`).toBeLessThanOrEqual(dimensions.viewport + 1);

        if ((width === 390 && height === 844) || (width === 1280 && height === 720)) {
          const path = testInfo.outputPath(`resultats-${layout}-${width}x${height}.png`);
          await page.screenshot({ path, fullPage: false, animations: "disabled", caret: "initial" });
          await testInfo.attach(`Résultats ${layout === "before" ? "avant" : "après"} · ${width}×${height}`, {
            path,
            contentType: "image/png",
          });
        }
      }
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dev/results-proof?scenario=activity");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const mobileDetailsPath = testInfo.outputPath("resultats-apres-activite-complete-390.png");
    await page.screenshot({ path: mobileDetailsPath, fullPage: true, animations: "disabled", caret: "initial" });
    await testInfo.attach("Résultats après · activité et contacts · mobile", { path: mobileDetailsPath, contentType: "image/png" });

    await page.setViewportSize({ width: 1280, height: 720 });
    const desktopDetailsPath = testInfo.outputPath("resultats-apres-activite-complete-1280.png");
    await page.screenshot({ path: desktopDetailsPath, fullPage: true, animations: "disabled", caret: "initial" });
    await testInfo.attach("Résultats après · activité et contacts · ordinateur", { path: desktopDetailsPath, contentType: "image/png" });
  });

  test("explique les périodes vides et les historiques incomplets", async ({ page, context }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL as string;
    await rejectAnalyticsForVisualTests(context, baseURL);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dev/results-proof?scenario=no-activity");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.getByText("Aucune participation enregistrée sur cette période.")).toBeVisible();
    await expect(page.getByText("Aucun contact n’a été enregistré pour cette campagne.")).toBeVisible();
    const emptyPath = testInfo.outputPath("resultats-sans-activite-mobile.png");
    await page.screenshot({ path: emptyPath, fullPage: true, animations: "disabled", caret: "initial" });
    await testInfo.attach("Résultats sans activité · mobile", { path: emptyPath, contentType: "image/png" });

    await page.goto("/dev/results-proof?scenario=historical");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.getByText("Aucune participation enregistrée sur ces 7 jours.")).toBeVisible();
    await expect(page.getByText("112 participations figurent dans les résultats cumulés de la campagne.")).toBeVisible();
    await expect(page.getByText(/retrait\(s\) historique\(s\) sans date vérifiable/)).toBeVisible();
    await expect(page.getByText("Clics historiques non attribués")).toBeVisible();

    await page.goto("/dev/results-proof?scenario=historical&layout=before");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const historicalBeforeChart = page.locator('section[aria-label="Participations par jour"]');
    const historicalBeforePath = testInfo.outputPath("graphique-historique-avant-390.png");
    await historicalBeforeChart.screenshot({ path: historicalBeforePath, animations: "disabled", caret: "initial" });
    await page.goto("/dev/results-proof?scenario=historical");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const historicalAfterChart = page.locator('section[aria-label^="Participations par jour"]');
    const historicalAfterPath = testInfo.outputPath("graphique-historique-apres-390.png");
    await historicalAfterChart.screenshot({ path: historicalAfterPath, animations: "disabled", caret: "initial" });
    await testInfo.attach("Activité historique sans activité récente · avant", { path: historicalBeforePath, contentType: "image/png" });
    await testInfo.attach("Activité historique sans activité récente · après", { path: historicalAfterPath, contentType: "image/png" });
  });

  test("préserve la recherche, le filtre d’e-mails à traiter et le statut de campagne", async ({ page, context }) => {
    const baseURL = test.info().project.use.baseURL as string;
    await rejectAnalyticsForVisualTests(context, baseURL);

    await page.goto("/dev/results-proof?scenario=activity&q=camille%40example.test");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.getByLabel("Rechercher par e-mail ou code de retrait")).toHaveValue("camille@example.test");
    await expect(page.getByText("camille@example.test")).toBeVisible();
    await expect(page.getByText("alexandre@example.test")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Effacer" })).toBeVisible();

    await page.goto("/dev/results-proof?scenario=activity&q=absent%40example.test");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.getByText("Aucun contact ni gain ne correspond à cette recherche.")).toBeVisible();
    const noMatchPath = test.info().outputPath("recherche-sans-resultat-mobile.png");
    await page.screenshot({ path: noMatchPath, fullPage: false, animations: "disabled", caret: "initial" });

    await page.goto("/dev/results-proof?scenario=activity&emailStatus=attention");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.getByText(/Cette vue affiche les e-mails en échec/)).toBeVisible();
    await expect(page.getByText("alexandre@example.test")).toBeVisible();
    await expect(page.getByText("camille@example.test")).toHaveCount(0);
    const emailAttentionPath = test.info().outputPath("e-mails-a-traiter-mobile.png");
    await page.screenshot({ path: emailAttentionPath, fullPage: true, animations: "disabled", caret: "initial" });

    await page.goto("/dev/results-proof?scenario=activity&code=OK-4F7A2");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.getByLabel("Rechercher par e-mail ou code de retrait")).toHaveValue("OK-4F7A2");
    await expect(page.getByText("camille@example.test")).toBeVisible();

    await page.goto("/dev/results-proof?scenario=activity");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.getByRole("button", { name: /Jeu de bienvenue/ }).click();
    await expect(page.getByRole("option", { name: /Lancement des fêtes.*En pause/ })).toBeVisible();
  });
});
