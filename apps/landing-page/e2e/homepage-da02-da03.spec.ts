import { expect, test } from "@playwright/test";
import axe from "axe-core";
import {
  ANALYTICS_CONSENT_COOKIE,
  ANALYTICS_CONSENT_VERSION,
} from "../src/lib/analytics-consent";

const responsiveViewports = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1280, height: 600 },
  { width: 1152, height: 900 },
  { width: 1024, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 844 },
] as const;

test("DA-02/DA-03 : Header et hero restent utilisables aux largeurs cibles", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const viewport of responsiveViewports) {
    await page.setViewportSize(viewport);
    await page.goto("/", { waitUntil: "load" });
    const hero = page.locator("#hero");
    const heading = hero.getByRole("heading", { level: 1 });
    const scene = hero.locator("[class*=homeExperience]");
    await expect(heading).toContainText("Donnez-leur envie de revenir.");
    await expect(heading).toHaveCSS("font-family", /manrope/i);
    await expect(scene).toHaveCSS("background-image", /scene-cafe/);
    await expect(hero.getByRole("link", { name: /Créer mon premier jeu/ })).toHaveAttribute("href", /app\.okado\.app\/inscription/);
    await expect(hero.getByRole("link", { name: /Tester un jeu/ })).toHaveAttribute("href", "#demo");
    const headerElement = page.locator("[data-site-header]");
    await expect(headerElement).toHaveCSS("background-color", "rgb(250, 247, 242)");
    await expect(headerElement).toHaveCSS("backdrop-filter", "none");
    await expect(headerElement).toHaveCSS("border-bottom-width", "0px");
    if (viewport.width > 1120) {
      await expect(headerElement.getByRole("link", { name: "Connexion", exact: true })).toHaveCSS("color", "rgb(33, 19, 38)");
      await expect(headerElement.getByRole("navigation", { name: "Navigation principale" }).locator("a, summary").first()).toHaveCSS("color", "rgb(33, 19, 38)");
    }
    const header = await headerElement.boundingBox();
    const title = await heading.boundingBox();
    expect(header && title && title.y >= header.y + header.height - 1).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    if (viewport.width <= 1120) await expect(page.getByRole("button", { name: "Ouvrir le menu" })).toBeVisible();
    else await expect(page.getByRole("navigation", { name: "Navigation principale" })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`homepage-hero-${viewport.width}x${viewport.height}.png`), animations: "disabled" });
  }
  expect(errors).toEqual([]);
});

test("DA-02 : le menu mobile reste accessible et garde les destinations de compte", async ({ page, context, baseURL }, testInfo) => {
  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({
      version: ANALYTICS_CONSENT_VERSION,
      choice: "rejected",
      decidedAt: Date.now(),
    })),
    url: baseURL!,
  }]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "load" });

  const header = page.locator("[data-site-header]");
  const trigger = header.locator('button[aria-controls="mobile-navigation"]');
  const nav = page.getByRole("navigation", { name: "Navigation mobile" });

  await expect(header.getByRole("link", { name: "Essai gratuit", exact: true })).toHaveAttribute("href", "https://app.okado.app/inscription");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(nav).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("homepage-da02-da03-mobile-menu-open.png"), animations: "disabled" });
  await page.keyboard.press("Tab");
  await expect(nav.getByRole("link").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(nav.getByRole("link", { name: "Connexion", exact: true })).toHaveAttribute("href", "https://app.okado.app/connexion");
  await nav.getByRole("link", { name: "Roue de la fortune", exact: true }).click();
  await expect(page).toHaveURL(/\/roue-de-la-fortune$/);
});

test("DA-02/DA-03 : axe-core ne signale pas de violation dans le Header, le Hero et la réassurance", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "load" });
  await page.addScriptTag({ content: axe.source });

  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const violations = await page.evaluate(async () => {
      const { axe } = window as unknown as {
        axe: { run: (context: Element[]) => Promise<{ violations: Array<{ id: string; impact: string | null; help: string; nodes: Array<{ target: string[] }> }> }> };
      };
      const selectors = [
        document.querySelector("[data-site-header]"),
        document.querySelector("#hero"),
        document.querySelector('aside[aria-label="Repères Okado"]'),
      ];
      const roots = selectors.filter((root): root is Element => root !== null);
      const result = await axe.run(roots);
      return {
        rootCount: roots.length,
        violations: result.violations.map(({ id, impact, help, nodes }) => ({
          id,
          impact,
          help,
          targets: nodes.map(node => node.target),
        })),
      };
    });
    expect(violations.rootCount, `all DA-02/DA-03 regions must be audited at ${width}px`).toBe(3);
    expect(violations.violations, `axe-core violations at ${width}px: ${JSON.stringify(violations.violations)}`).toEqual([]);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.locator('[data-site-header] button[aria-controls="mobile-navigation"]');
  await menu.click();
  const openMenuViolations = await page.evaluate(async () => {
    const { axe } = window as unknown as {
      axe: { run: (context: Element[]) => Promise<{ violations: Array<{ id: string; impact: string | null; help: string; nodes: Array<{ target: string[] }> }> }> };
    };
    const roots = [
      document.querySelector("[data-site-header]")!,
      document.querySelector("#hero")!,
      document.querySelector('aside[aria-label="Repères Okado"]')!,
    ];
    const result = await axe.run(roots);
    return {
      rootCount: roots.length,
      violations: result.violations.map(({ id, impact, help, nodes }) => ({
        id,
        impact,
        help,
        targets: nodes.map(node => node.target),
      })),
    };
  });
  expect(openMenuViolations.rootCount, "all DA-02/DA-03 regions must be audited with the mobile menu open").toBe(3);
  expect(openMenuViolations.violations, `axe-core violations with mobile menu open: ${JSON.stringify(openMenuViolations.violations)}`).toEqual([]);
});
