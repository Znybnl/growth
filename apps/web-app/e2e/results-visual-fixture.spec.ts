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

        if (layout === "after" && ((width === 390 && height === 844) || (width === 1280 && height === 720))) {
          const heights = await page.getByTestId("results-kpis").locator(".okado-metric-card").evaluateAll((cards) =>
            cards.map((card) => Math.round(card.getBoundingClientRect().height)),
          );
          console.info(`Hauteurs KPI finales à ${width}px : ${heights.join(", ")} px`);
          expect(heights).toHaveLength(6);
          expect(Math.max(...heights)).toBeLessThan(132);
        }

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

  test("les KPI de Résultats restent alignés dans la largeur disponible avec la navigation latérale", async ({ page, context }) => {
    const baseURL = test.info().project.use.baseURL as string;
    await rejectAnalyticsForVisualTests(context, baseURL);

    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/dev/results-proof?scenario=activity", { waitUntil: "domcontentloaded" });
      // The fixture omits MerchantShell. At desktop widths, this capture-only rule
      // reserves its 248px sidebar and 48px main padding without changing the DOM.
      const shellWidthStyles = width >= 1024
        ? "@media (min-width: 1024px) { main > .mx-auto.max-w-7xl.space-y-6 > .space-y-6 { width: calc(100vw - 296px) !important; margin-left: calc(272px - max(32px, calc((100vw - 1280px) / 2))) !important; margin-right: 0 !important; max-width: none !important; } }"
        : "";
      await page.addStyleTag({
        content: "nextjs-portal { display: none !important; } " + shellWidthStyles,
      });

      const section = page.getByTestId("results-kpis");
      await expect(section.locator(".okado-metric-card")).toHaveCount(6);
      const layout = await section.evaluate((root) => {
        const cards = [...root.querySelectorAll<HTMLElement>(".okado-metric-card")];
        const rows = new Map<number, number[]>();
        const cardHeights: number[] = [];
        const valueFontSizes: string[] = [];
        const iconOffsets: number[] = [];
        const labels: Array<{ text: string; transform: string; spacing: number }> = [];
        const values: string[] = [];

        for (const card of cards) {
          const cardRect = card.getBoundingClientRect();
          const value = card.querySelector<HTMLElement>(".okado-metric-card__value");
          const label = card.querySelector<HTMLElement>(".okado-label");
          if (!value || !label) throw new Error("Libellé ou valeur KPI manquant.");
          const row = Math.round(cardRect.top);
          const rowValues = rows.get(row) ?? [];
          rowValues.push(value.getBoundingClientRect().top);
          rows.set(row, rowValues);
          cardHeights.push(cardRect.height);

          const labelText = [...label.childNodes]
            .filter((node) => node.nodeType === Node.TEXT_NODE)
            .map((node) => node.textContent ?? "")
            .join("")
            .trim();
          const labelStyle = getComputedStyle(label);
          labels.push({
            text: labelText,
            transform: labelStyle.textTransform,
            spacing: Number.parseFloat(labelStyle.letterSpacing) || 0,
          });
          values.push(value.textContent?.trim() ?? "");
          valueFontSizes.push(getComputedStyle(value).fontSize);

          const help = card.querySelector<HTMLElement>(".okado-label > span > details > summary");
          if (help) iconOffsets.push(help.getBoundingClientRect().top - cardRect.top);
        }

        return {
          contentWidth: root.getBoundingClientRect().width,
          rows: [...rows.values()],
          cardHeights,
          valueFontSizes,
          iconOffsets,
          labels,
          values,
        };
      });

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(dimensions.content, "Pas de débordement horizontal à " + width + "px").toBeLessThanOrEqual(dimensions.viewport + 1);
      expect(layout.labels.map((label) => label.text)).toEqual([
        "Scans",
        "Participations",
        "Taux de conversion",
        "Consentements marketing",
        "Lots retirés",
        "Coût estimé / participation",
      ]);
      expect(layout.values).toEqual(["384", "112", "29%", "61", "18", "6,43\u00a0€"]);
      expect(layout.valueFontSizes).toEqual(Array(6).fill("32px"));
      expect(Math.min(...layout.cardHeights)).toBeGreaterThanOrEqual(88);
      expect(Math.max(...layout.cardHeights)).toBeLessThanOrEqual(100);
      expect(layout.labels.every((label) => label.transform === "none")).toBe(true);
      expect(layout.labels.every((label) => label.spacing <= 0.05)).toBe(true);
      for (const row of layout.rows) {
        expect(Math.max(...row) - Math.min(...row), "Valeurs alignées sur chaque rangée à " + width + "px").toBeLessThanOrEqual(1);
      }
      expect(layout.iconOffsets).toHaveLength(3);
      expect(Math.max(...layout.iconOffsets) - Math.min(...layout.iconOffsets)).toBeLessThanOrEqual(1);
      console.info(
        "KPI " + width + "px (contenu " + Math.round(layout.contentWidth) + "px) : hauteurs " +
        layout.cardHeights.map((height) => Math.round(height)).join(", ") + "px",
      );
    }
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

  test("les graphiques restent visibles pendant le chargement de 50 contacts et la pagination conserve le contexte", async ({ page, context }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL as string;
    await rejectAnalyticsForVisualTests(context, baseURL);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dev/results-proof?scenario=many-contacts&q=contact", { waitUntil: "commit" });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });

    await expect(page.getByRole("heading", { name: "Résultats", exact: true })).toBeVisible();
    await expect(page.getByTestId("results-kpis")).toBeVisible();
    const participationChart = page.locator('section[aria-label^="Participations par jour"]');
    await expect(participationChart).toBeVisible();
    await expect(page.getByText("Chargement des contacts et des e-mails…", { exact: true })).toBeVisible();
    expect(await participationChart.evaluate((chart) => {
      const contacts = document.getElementById("results-contacts");
      return Boolean(contacts && chart.compareDocumentPosition(contacts) & Node.DOCUMENT_POSITION_FOLLOWING);
    })).toBe(true);

    const kpiHeightsBeforeContacts = await page.getByTestId("results-kpis").locator(".okado-metric-card").evaluateAll((cards) =>
      cards.map((card) => Math.round(card.getBoundingClientRect().height)),
    );
    console.info(`Hauteurs KPI au chargement à 390px : ${kpiHeightsBeforeContacts.join(", ")} px`);
    expect(kpiHeightsBeforeContacts).toHaveLength(6);
    expect(Math.max(...kpiHeightsBeforeContacts)).toBeLessThan(132);

    const jumpLink = page.getByRole("link", { name: "Voir les contacts et gains" });
    await jumpLink.click();
    await expect(page).toHaveURL(/#results-contacts$/);
    await expect(page.getByLabel("Rechercher par e-mail ou code de retrait")).toBeInViewport();
    await expect(page.locator("#results-contacts tbody tr")).toHaveCount(50);
    await expect(page.getByText("Page 1 / 2")).toBeVisible();

    const nextHref = await page.getByRole("link", { name: "Suivant" }).getAttribute("href");
    const nextUrl = new URL(nextHref!, baseURL);
    expect(nextUrl.pathname).toBe("/data");
    expect(nextUrl.searchParams.get("campaign")).toBe("results-proof-campaign");
    expect(nextUrl.searchParams.get("page")).toBe("2");
    expect(nextUrl.searchParams.get("q")).toBe("contact");

    const mobilePath = testInfo.outputPath("resultats-final-mobile-390x844.png");
    await page.goto("/dev/results-proof?scenario=many-contacts&q=contact", { waitUntil: "domcontentloaded" });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(page.locator("#results-contacts tbody tr")).toHaveCount(50);
    await page.screenshot({ path: mobilePath, fullPage: false, animations: "disabled", caret: "initial" });
    await testInfo.attach("Résultats finaux · 390×844", { path: mobilePath, contentType: "image/png" });
    const mobileFullPath = testInfo.outputPath("resultats-50-contacts-mobile-complet.png");
    await page.screenshot({ path: mobileFullPath, fullPage: true, animations: "disabled", caret: "initial" });
    await testInfo.attach("Résultats · 50 contacts · mobile complet", { path: mobileFullPath, contentType: "image/png" });

    await page.setViewportSize({ width: 1280, height: 720 });
    const desktopPath = testInfo.outputPath("resultats-final-desktop-1280x720.png");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.screenshot({ path: desktopPath, fullPage: false, animations: "disabled", caret: "initial" });
    await testInfo.attach("Résultats finaux · 1280×720", { path: desktopPath, contentType: "image/png" });

    await page.route(/\/data\?/, async (route) => {
      const requested = new URL(route.request().url());
      const fixtureUrl = new URL("/dev/results-proof?scenario=many-contacts", baseURL);
      for (const key of ["page", "q", "emailStatus"] as const) {
        const value = requested.searchParams.get(key);
        if (value) fixtureUrl.searchParams.set(key, value);
      }
      await route.fulfill({
        status: 302,
        headers: { location: `${fixtureUrl.pathname}${fixtureUrl.search}` },
      });
    });
    await page.getByRole("link", { name: "Suivant" }).click();
    await expect(page).toHaveURL(/scenario=many-contacts.*page=2/);
    await expect(page.getByText("Page 2 / 2")).toBeVisible();
    await expect(page.locator("#results-contacts tbody tr")).toHaveCount(1);
    await expect(page.getByText("contact-051@example.test")).toBeVisible();
  });

  test("les explications des KPI restent accessibles au clavier et sur écran tactile", async ({ page, context, browser }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL as string;
    await rejectAnalyticsForVisualTests(context, baseURL);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dev/results-proof?scenario=activity", { waitUntil: "domcontentloaded" });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });

    const conversionHelp = page.getByLabel("À propos du taux de conversion");
    await conversionHelp.focus();
    await conversionHelp.press("Enter");
    await expect(page.locator("#results-conversion-help")).toBeVisible();
    await expect(page.locator("#results-conversion-help")).toContainText("participations ÷ scans × 100");
    const tooltipBounds = await page.locator("#results-conversion-help").evaluate((tooltip) => {
      const bounds = tooltip.getBoundingClientRect();
      return { left: bounds.left, right: bounds.right, width: document.documentElement.clientWidth };
    });
    expect(tooltipBounds.left).toBeGreaterThanOrEqual(0);
    expect(tooltipBounds.right).toBeLessThanOrEqual(tooltipBounds.width);

    const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    try {
      await rejectAnalyticsForVisualTests(touchContext, baseURL);
      const touchPage = await touchContext.newPage();
      await touchPage.goto("/dev/results-proof?scenario=activity", { waitUntil: "domcontentloaded" });
      const participationHelp = touchPage.getByLabel("À propos des participations");
      await participationHelp.click();
      await expect(touchPage.locator("#results-participations-help")).toBeVisible();
      await expect(touchPage.locator("#results-participations-help")).toContainText("joueurs anonymes");
      const costHelp = touchPage.getByLabel("À propos du coût estimé par participation");
      await costHelp.click();
      await expect(touchPage.locator("#results-cost-help")).toContainText("coût estimé des lots ÷ participations");
      await expect(touchPage.getByTestId("results-kpis").locator(".okado-metric-card")).toHaveCount(6);
    } finally {
      await touchContext.close();
    }
  });

  test("les états sans activité et d’échec de chargement restent isolés des KPI et graphiques", async ({ page, context }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL as string;
    await rejectAnalyticsForVisualTests(context, baseURL);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dev/results-proof?scenario=no-activity", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Aucune participation enregistrée sur cette période.")).toBeVisible();
    await expect(page.getByText("Aucun contact n’a été enregistré pour cette campagne.")).toBeVisible();

    await page.goto("/dev/results-proof?scenario=contacts-error", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("results-kpis")).toBeVisible();
    await expect(page.locator('section[aria-label^="Participations par jour"]')).toBeVisible();
    await expect(page.getByText("Impossible de charger les contacts et les e-mails. Rechargez la page pour réessayer.")).toBeVisible();
    const errorPath = testInfo.outputPath("resultats-erreur-contacts-mobile.png");
    await page.screenshot({ path: errorPath, fullPage: true, animations: "disabled", caret: "initial" });
    await testInfo.attach("Résultats · erreur contacts · mobile", { path: errorPath, contentType: "image/png" });
  });
});
