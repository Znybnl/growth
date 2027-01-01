import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test.setTimeout(120_000);

for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  test(viewport.width === 1280 ? "@visual-1280 accueil R10, destinations et couverture" : "accueil R10 mobile", async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.setViewportSize(viewport);
    await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=all");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const kpis = page.getByTestId("dashboard-kpis");
    await expect(kpis.getByRole("link")).toHaveCount(8);
    await expect(kpis.getByRole("link", { name: /Cartes de fidélité actives/ })).toHaveAttribute("href", "/loyalty/statistics");
    await expect(kpis.getByRole("link", { name: /Participations/ })).toHaveAttribute("href", "/data");
    await expect(kpis.getByRole("link", { name: /Jeux actifs/ })).toHaveAttribute("href", "/campaigns");
    await expect(page.getByRole("link", { name: "Ouvrir la caisse Fidélité" })).toHaveAttribute("href", "/caisse/fidelite");
    if (viewport.width === 1280) {
      await captureVisualAt1280(page, info, "accueil-r10");
      await captureVisualAt1280(page, info, "accueil-r10-dense", 600);
    }
    await expect(page.getByRole("region", { name: "Alerte stock" })).toBeVisible();
    await page.setViewportSize({ width: viewport.width, height: viewport.width === 1280 ? 980 : 1220 });
    await page.screenshot({path:info.outputPath(viewport.width === 1280 ? "accueil-r10-ordinateur.png" : "accueil-r10-mobile.png"), animations:"disabled"});
    await page.setViewportSize(viewport);
    const old = await kpis.innerText();
    await page.getByLabel("Période d’analyse").selectOption("14");
    await expect(page.getByText("16–29 novembre 2026 · Données par jour")).toBeVisible();
    expect(await kpis.innerText()).toBe(old);
    await page.getByRole("button", { name: "Tampons", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Tampons attribués par jour" })).toBeVisible();
    await assertNoPageOverflow(page);
    await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=partial");
    await expect(kpis.getByRole("link", { name: /Données partielles/ })).toHaveAttribute("href", "/contacts");
    await page.getByRole("button", { name: "Contacts", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Nouveaux contacts par jour" })).toBeVisible();
    const breakdown = page.getByText("Consulter les valeurs par jour");
    await breakdown.click();
    await expect(page.locator("details[open]").filter({ has: breakdown })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Indisponible", exact: true }).first()).toBeVisible();
    await expect(page.getByRole("cell", { name: "0", exact: true }).first()).toBeVisible();
    await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=games");
    await expect(kpis.getByRole("link")).toHaveCount(4);
    await expect(page.getByRole("button", { name: "Contacts", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Tampons", exact: true })).toHaveCount(0);
    if (viewport.width === 1280) {
      await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts");
      await expect(kpis.getByRole("link", { name: /326 Contacts Actuellement/ })).toHaveAttribute("href", "/contacts");
      await expect(kpis.getByRole("link", { name: /Cartes de fidélité actives/ })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Ouvrir la caisse Fidélité" })).toHaveCount(0);

      await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=loyalty");
      await expect(kpis.getByRole("link", { name: /84 Cartes de fidélité actives/ })).toHaveAttribute("href", "/loyalty/statistics");
      await expect(kpis.getByRole("link", { name: /Contacts/ })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Contacts", exact: true })).toHaveCount(0);

      await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=no-program");
      await expect(kpis.getByRole("link", { name: "Créer un programme de fidélité" })).toBeVisible();
      await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=games-unavailable");
      await expect(kpis.getByRole("link", { name: /Jeux actifs Données indisponibles/ })).toBeVisible();
      await expect(kpis.getByRole("link", { name: /84 Cartes de fidélité actives/ })).toBeVisible();
      await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-unavailable");
      await expect(kpis.getByRole("link", { name: /Données indisponibles Contacts/ })).toHaveAttribute("href", "/contacts");
      await expect(kpis.getByRole("link", { name: /3 Jeux actifs/ })).toBeVisible();
      await expect(kpis.getByRole("link", { name: /84 Cartes de fidélité actives/ })).toBeVisible();
      const activity = page.getByRole("region", { name: "Activité récente" });
      await activity.getByRole("button", { name: "Contacts", exact: true }).click();
      await expect(activity.getByText("Données indisponibles pour cette période.")).toBeVisible();
      await expect(activity.getByText("Consulter les valeurs par jour")).toHaveCount(0);

      await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-stock-certified");
      await expect(kpis.getByRole("link", { name: /Données partielles Contacts/ })).toHaveAttribute("href", "/contacts");
      await expect(kpis.getByRole("link", { name: /326 Contacts/ })).toHaveCount(0);
      await activity.getByRole("button", { name: "Contacts", exact: true }).click();
      await expect(activity.getByText("Données indisponibles pour cette période.")).toBeVisible();
      await activity.getByText("Consulter les valeurs par jour").click();
      await expect(activity.getByRole("cell", { name: "Indisponible", exact: true })).toHaveCount(7);
      await page.getByLabel("Période d’analyse").selectOption("30");
      await expect(activity.getByRole("cell", { name: "Indisponible", exact: true })).toHaveCount(30);
      await expect(activity.getByRole("cell", { name: "0", exact: true })).toHaveCount(0);

      await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-empty");
      await expect(kpis.getByRole("link", { name: /0 Contacts Actuellement/ })).toHaveAttribute("href", "/contacts");
      await activity.getByRole("button", { name: "Contacts", exact: true }).click();
      await activity.getByText("Consulter les valeurs par jour").click();
      await expect(activity.getByRole("cell", { name: "0", exact: true })).toHaveCount(7);
      await expect(activity.getByRole("cell", { name: "Indisponible", exact: true })).toHaveCount(0);

      await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=read-only");
      await expect(page.locator("main header").first().getByRole("link", { name: "Créer un jeu", exact: true })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Ouvrir la caisse Fidélité" })).toHaveCount(0);
    }
  });
}
