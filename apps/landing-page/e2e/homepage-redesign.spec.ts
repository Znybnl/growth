import { expect, test } from "@playwright/test";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

test("la page guide du bénéfice au démarrage et garde ses menus accessibles", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const sectionOrder = await page
    .locator("main > section[id]")
    .evaluateAll((sections) => sections.map((section) => section.id));
  const orderedSections = [
    "demo",
    "benefices",
    "fonctionnement",
    "modeles",
    "suivi",
    "fonctionnalites",
    "cas-usage",
    "tarifs",
    "faq",
  ];
  const positions = orderedSections.map((id) => sectionOrder.indexOf(id));
  expect(positions.every((position) => position >= 0)).toBe(true);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));

  const desktopNav = page.getByRole("navigation", {
    name: "Navigation principale",
  });
  const featuresSummary = desktopNav
    .locator("summary")
    .filter({ hasText: "Fonctionnalités" });
  await featuresSummary.click();
  await expect(
    desktopNav.getByRole("link", { name: "Roue de la fortune" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    desktopNav.getByRole("link", { name: "Roue de la fortune" }),
  ).not.toBeVisible();
  await expect(featuresSummary).toBeFocused();

  const sectorSummary = desktopNav
    .locator("summary")
    .filter({ hasText: "Votre métier" });
  await sectorSummary.click();
  await expect(
    desktopNav.getByRole("link", { name: "Restaurants et cafés" }),
  ).toBeVisible();
  await page.locator("#benefices h2").click();
  await expect(
    desktopNav.getByRole("link", { name: "Restaurants et cafés" }),
  ).not.toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menuButton = page.getByRole("button", { name: "Ouvrir le menu" });
  await menuButton.click();
  const mobileNav = page.getByRole("navigation", { name: "Navigation mobile" });
  await expect(mobileNav.getByRole("link", { name: "Modèles", exact: true })).toHaveAttribute(
    "href",
    "/#modeles",
  );
  await expect(
    mobileNav.getByRole("link", { name: "Boutiques et commerces" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menuButton).toBeFocused();
  await expect(mobileNav).toBeHidden();

  await menuButton.click();
  await mobileNav.getByRole("link", { name: "Comment ça marche" }).click();
  await expect(page).toHaveURL(/#fonctionnement$/);
});
