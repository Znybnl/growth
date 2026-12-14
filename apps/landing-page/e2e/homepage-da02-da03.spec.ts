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

test("DA-02/DA-03 : Header, Hero et cadrage restent cohérents sur les largeurs cibles", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(90_000);
  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({
      version: ANALYTICS_CONSENT_VERSION,
      choice: "rejected",
      decidedAt: Date.now(),
    })),
    url: baseURL!,
  }]);

  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);

  const hero = page.getByRole("region", { name: /Faites jouer vos clients/ });
  const heading = hero.getByRole("heading", { level: 1 });
  const heroImage = hero.getByRole("img", { name: /Commerçante souriante, en tablier prune/ });
  const brandName = page.locator('[data-site-header] a[aria-label="Retour à l\'accueil Okado"]').getByText("Okado", { exact: true });
  const mobileHeroSources = hero.locator('picture source[media="(max-width: 767px)"]');
  await expect(mobileHeroSources).toHaveCount(2);
  await expect(mobileHeroSources.nth(0)).toHaveAttribute("type", "image/avif");
  await expect(mobileHeroSources.nth(0)).toHaveAttribute("srcset", /hero-creative-editorial-mobile-480\.avif 480w/);
  await expect(mobileHeroSources.nth(0)).toHaveAttribute("srcset", /hero-creative-editorial-mobile-768\.avif 768w/);
  await expect(mobileHeroSources.nth(1)).toHaveAttribute("type", "image/webp");
  await expect(mobileHeroSources.nth(1)).toHaveAttribute("srcset", /hero-creative-editorial-mobile-480.*480w/);
  await expect(mobileHeroSources.nth(1)).toHaveAttribute("srcset", /hero-creative-editorial-mobile-768.*768w/);
  const trial = page.locator("[data-site-header]").getByRole("link", { name: "Essai gratuit", exact: true });

  await expect(heading).toBeVisible();
  await expect(heading).toContainText("Donnez-leur envie de revenir.");
  await expect(heading).toHaveCSS("font-family", /manrope/i);
  await expect(heading).toHaveCSS("-webkit-text-stroke-width", "0.35px");
  await expect(brandName).toHaveCSS("font-size", "20px");
  await expect(page.locator("[data-site-header]")).not.toContainText(/jeux? par qr code/i);
  await expect(hero.getByRole("list", { name: "Conditions de l’essai Okado" }).locator("li")).toHaveText([
    "30 jours gratuits",
    "Sans carte bancaire",
    "Sans engagement",
  ]);
  await expect(page.locator("[data-homepage-trial-strip]")).toBeHidden();
  await expect(trial).toHaveAttribute("href", "https://app.okado.app/inscription");
  await expect(heroImage).toBeVisible();

  for (const viewport of responsiveViewports) {
    const { width, height } = viewport;
    await page.setViewportSize(viewport);
    await page.goto("/", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await heroImage.evaluate(image => (image as HTMLImageElement).decode());

    expect(await page.evaluate(() => window.scrollY), `page starts at the top at ${width}px`).toBe(0);
    const headerBounds = await page.locator("[data-site-header]").boundingBox();
    const eyebrow = hero.locator("p").first();
    const eyebrowBounds = await eyebrow.boundingBox();
    expect(headerBounds).not.toBeNull();
    expect(eyebrowBounds).not.toBeNull();
    await expect(eyebrow).toBeVisible();
    expect(eyebrowBounds!.y).toBeGreaterThanOrEqual(headerBounds!.y + headerBounds!.height - 1);
    expect(eyebrowBounds!.y + eyebrowBounds!.height).toBeLessThanOrEqual(height);

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.locator("[data-site-header-inner]").evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThan(0);

    const mobileMenu = page.getByRole("button", { name: "Ouvrir le menu" });
    if (width <= 360) {
      const trialLayout = await trial.evaluate(element => ({
        whiteSpace: getComputedStyle(element).whiteSpace,
        arrowDisplay: getComputedStyle(element.querySelector("svg")!).display,
      }));
      expect(trialLayout).toEqual({ whiteSpace: "nowrap", arrowDisplay: "none" });
    }
    if (width < 1024) await expect(mobileMenu).toBeVisible();
    else await expect(page.getByRole("navigation", { name: "Navigation principale" })).toBeVisible();

    const heroPhoto = await heroImage.evaluate(image => {
      const element = image as HTMLImageElement;
      return {
        naturalWidth: element.naturalWidth,
        naturalHeight: element.naturalHeight,
        objectFit: getComputedStyle(element).objectFit,
      };
    });
    expect(heroPhoto.naturalWidth).toBeGreaterThan(0);
    expect(heroPhoto.naturalHeight).toBeGreaterThan(0);
    expect(heroPhoto.objectFit).toBe("cover");

    const composition = await page.evaluate(() => {
      const section = document.querySelector("#hero")!;
      const visual = section.querySelector("figure")!;
      const picture = visual.querySelector("picture")!;
      const halo = visual.querySelector('svg[class*="heroPhotoHaloDplus"]')!;
      const scribble = visual.querySelector('svg[class*="heroScribbleDplus"]')!;
      const waves = section.querySelector('svg[class*="heroWaveDplus"]')!;
      const visualBounds = visual.getBoundingClientRect();
      const haloBounds = halo.getBoundingClientRect();
      const scribbleBounds = scribble.getBoundingClientRect();
      const sectionBounds = section.getBoundingClientRect();
      const pictureStyle = getComputedStyle(picture);
      const pictureBounds = picture.getBoundingClientRect();
      const clipPath = document.querySelector("#okado-hero-photo-clip");
      const clipPathData = clipPath?.querySelector("path")?.getAttribute("d") ?? "";
      return {
        borderRadii: [
          pictureStyle.borderTopLeftRadius,
          pictureStyle.borderTopRightRadius,
          pictureStyle.borderBottomRightRadius,
          pictureStyle.borderBottomLeftRadius,
        ].map(value => Number.parseFloat(value)),
        clipPath: pictureStyle.clipPath,
        clipPathData,
        pictureRight: pictureBounds.right,
        pictureZIndex: pictureStyle.zIndex,
        haloZIndex: getComputedStyle(halo).zIndex,
        clipPathUnits: clipPath?.getAttribute("clipPathUnits"),
        clipPathIsClosed: clipPath?.querySelector("path")?.getAttribute("d")?.trim().endsWith("Z"),
        heroExclamationPresent: section.querySelector('svg[class*="heroExclamationDplus"]') !== null,
        haloIsEllipse: halo.querySelector("ellipse") !== null,
        visualOverflow: getComputedStyle(visual).overflow,
        haloStraddlesTop: haloBounds.top < visualBounds.top && haloBounds.bottom > visualBounds.top,
        scribbleExtendsPastImage: scribbleBounds.bottom > visualBounds.bottom,
        scribbleStaysInsideHero: scribbleBounds.bottom <= sectionBounds.bottom,
        waveHeight: waves.getBoundingClientRect().height,
      };
    });
    expect(composition.borderRadii.every(radius => radius === 0), `the rectangular photo container should not add corner radii at ${width}px`).toBe(true);
    expect(composition.clipPath, `the photo should use the organic SVG clip at ${width}px`).toContain("okado-hero-photo-clip");
    expect(composition.clipPathUnits, `the SVG clip should scale with the photo container at ${width}px`).toBe("objectBoundingBox");
    expect(composition.clipPathIsClosed, `the photo clip should have a closed organic edge at ${width}px`).toBe(true);
    expect(composition.clipPathData, `the lower photo contour should rise smoothly at the right edge at ${width}px`).toContain("C.62 1 .82 .96 1 .93 L1 0 Z");
    expect(composition.heroExclamationPresent, `the Hero exclamation decoration should remain hidden at ${width}px`).toBe(false);
    expect(composition.haloIsEllipse, `the independent lilac halo should use a fully rounded shape at ${width}px`).toBe(true);
    expect(Math.abs(composition.pictureRight - width), `the image's straight edge should reach the viewport edge at ${width}px`).toBeLessThan(1);
    expect(Number(composition.haloZIndex), `the lilac halo should sit behind the photo at ${width}px`).toBeLessThan(Number(composition.pictureZIndex));
    expect(composition.visualOverflow, `the image should not clip the decorative scribble at ${width}px`).toBe("visible");
    if (width >= 768) {
      expect(composition.haloStraddlesTop, `the lilac halo should sit behind the image's upper edge at ${width}px`).toBe(true);
    }
    expect(composition.scribbleExtendsPastImage, `the scribble should clear the image block at ${width}px`).toBe(true);
    expect(composition.scribbleStaysInsideHero, `the full scribble should remain inside the Hero at ${width}px`).toBe(true);
    expect(composition.waveHeight, `the Hero waves should retain their increased height at ${width}px`).toBeGreaterThanOrEqual(width >= 1152 ? 136 : 88);

    if (width === 320) {
      const overlap = await page.evaluate(() => {
        const copy = document.querySelector("#hero h1")!.getBoundingClientRect();
        const photo = document.querySelector("#hero figure")!.getBoundingClientRect();
        return !(copy.right <= photo.left || copy.left >= photo.right || copy.bottom <= photo.top || copy.top >= photo.bottom);
      });
      expect(overlap, "the editorial image must not cover the Hero heading at 320px").toBe(false);
    }

    await page.screenshot({ path: testInfo.outputPath(`homepage-hero-mask-${width}x${height}.png`), fullPage: false, animations: "disabled" });
    await hero.screenshot({ path: testInfo.outputPath(`homepage-hero-mask-section-${width}x${height}.png`), animations: "disabled" });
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
