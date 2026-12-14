import { expect, test } from "@playwright/test";
import axe from "axe-core";
import {
  ANALYTICS_CONSENT_COOKIE,
  ANALYTICS_CONSENT_VERSION,
} from "../src/lib/analytics-consent";

const viewports = [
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

test("Creative Editorial lot A : ordre, démonstration et responsive sans régression @visual-1280", async ({ page, context, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "La matrice complète est exécutée une seule fois.");
  test.setTimeout(150_000);

  const errors: string[] = [];
  const analytics: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route(/https:\/\/[^/]*(posthog\.com|vercel-insights\.com)\//, route => {
    analytics.push(route.request().url());
    return route.abort();
  });
  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })),
    url: baseURL!,
  }]);

  for (const { width, height } of viewports) {
    await page.setViewportSize({ width, height });
    await page.goto("/", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const assets = await page.evaluate(async () => {
      const localImages = [...document.images].filter(image => {
        const source = image.currentSrc || image.src;
        return source && new URL(source, document.baseURI).origin === location.origin;
      });
      localImages.forEach(image => { image.loading = "eager"; });
      await Promise.all(localImages.map(image => image.decode().catch(() => undefined)));
      return {
        brokenImages: localImages.filter(image => !image.complete || image.naturalWidth === 0).map(image => image.currentSrc),
        failedFonts: [...document.fonts]
          .filter(font => font.status === "error" && !/\s+fallback$/i.test(font.family))
          .map(font => font.family),
        loadedFonts: [...document.fonts]
          .filter(font => font.status === "loaded" && !/\s+fallback$/i.test(font.family))
          .map(font => font.family),
      };
    });
    expect(assets.brokenImages, `images chargées à ${width}px`).toEqual([]);
    expect(assets.failedFonts, `polices chargées à ${width}px`).toEqual([]);
    expect(assets.loadedFonts, `polices principales chargées à ${width}px`).toEqual(expect.arrayContaining(["Inter", "manrope"]));

    const order = await page.evaluate(() => {
      const ids = ["hero", "demo", "benefices", "fonctionnement"];
      return ids.map(id => {
        const element = document.getElementById(id);
        return { id, parent: element?.parentElement?.id ?? "", next: element?.nextElementSibling?.id ?? "" };
      });
    });
    expect(order.map(item => item.id)).toEqual(["hero", "demo", "benefices", "fonctionnement"]);
    expect(order.map(item => item.parent)).toEqual(["contenu", "contenu", "contenu", "contenu"]);
    expect(order.map(item => item.next)).toEqual(["demo", "benefices", "fonctionnement", "modeles"]);
    await expect(page.locator("#demo")).toContainText("À vous de jouer !");
    await expect(page.locator("#demo").getByRole("navigation", { name: "Activité de la démo" }).getByRole("link")).toHaveCount(3);
    await expect(page.locator("#demo").getByRole("group", { name: "Type de jeu" }).getByRole("button")).toHaveCount(2);
    await expect(page.locator("#benefices")).toContainText("Fidélisez vos clients");
    await expect(page.locator("#benefices")).toContainText("Animez votre commerce");
    await expect(page.locator("#benefices")).toContainText("Développez votre relation client");
    await expect(page.locator("#fonctionnement li")).toHaveCount(4);

    const dimensions = await page.evaluate(() => {
      const hero = document.querySelector("#hero")!.getBoundingClientRect();
      const demo = document.querySelector("#demo")!.getBoundingClientRect();
      const phone = document.querySelector("#demo [data-testid='demo-phone']")!.getBoundingClientRect();
      const controls = document.querySelector("#demo [aria-label='Type de jeu']")!.getBoundingClientRect();
      const story = document.querySelector("#demo [data-testid='demo-context-card']")!.getBoundingClientRect();
      return {
        documentWidth: document.documentElement.scrollWidth,
        heroBottom: hero.bottom,
        demoTop: demo.top,
        phoneRatio: phone.width / phone.height,
        controlsTop: controls.top,
        phoneTop: phone.top,
        storyTop: story.top,
        backgroundImage: getComputedStyle(document.querySelector("#demo")!).backgroundImage,
        backgroundColor: getComputedStyle(document.querySelector("#demo")!).backgroundColor,
      };
    });
    const sectorFontSize = await page.locator("#demo").getByRole("navigation", { name: "Activité de la démo" }).getByRole("link").first().evaluate(element => Number.parseFloat(getComputedStyle(element).fontSize));
    const progressFontSize = await page.locator("#demo ol[aria-label='Étapes de la démonstration'] li").first().evaluate(element => Number.parseFloat(getComputedStyle(element).fontSize));
    const disclaimerFontSize = await page.getByTestId("demo-disclaimer").evaluate(element => Number.parseFloat(getComputedStyle(element).fontSize));
    const progressBadgeContrasts = await page.locator("#demo ol[aria-label='Étapes de la démonstration'] li > span").evaluateAll(elements => {
      const luminance = (color: string) => {
        const channels = color.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? [];
        if (channels.length !== 3) return 0;
        const linear = channels.map(value => {
          const channel = value / 255;
          return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
        });
        return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
      };
      return elements.map(element => {
        const style = getComputedStyle(element);
        const foreground = luminance(style.color);
        const background = luminance(style.backgroundColor);
        return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
      });
    });
    await page.locator("#fonctionnement").scrollIntoViewIfNeeded();
    const howFigureCaptions = await page.locator("#fonctionnement figure").evaluateAll(figures => figures.map(figure => {
      const imageFrame = figure.querySelector("[data-how-it-works-visual]")?.getBoundingClientRect();
      const caption = figure.querySelector("figcaption")?.getBoundingClientRect();
      const figureBounds = figure.getBoundingClientRect();
      return Boolean(imageFrame && caption && caption.top >= imageFrame.bottom - 1 && caption.bottom <= figureBounds.bottom + 1);
    }));
    expect(dimensions.documentWidth, `pas de débordement à ${width}px`).toBeLessThanOrEqual(width);
    expect(Math.abs(dimensions.heroBottom - dimensions.demoTop), `transition sans espace à ${width}px`).toBeLessThanOrEqual(1);
    expect(dimensions.phoneRatio, `proportions smartphone à ${width}px`).toBeGreaterThanOrEqual(.43);
    expect(dimensions.phoneRatio, `proportions smartphone à ${width}px`).toBeLessThanOrEqual(.5);
    expect(sectorFontSize, `libellés de secteur lisibles à ${width}px`).toBeGreaterThanOrEqual(12);
    expect(progressFontSize, `étapes lisibles à ${width}px`).toBeGreaterThanOrEqual(12);
    expect(disclaimerFontSize, `mention de démonstration lisible à ${width}px`).toBeGreaterThanOrEqual(12);
    expect(progressBadgeContrasts, `contraste des numéros d’étape à ${width}px`).toHaveLength(3);
    expect(Math.min(...progressBadgeContrasts), `contraste des numéros d’étape à ${width}px: ${JSON.stringify(progressBadgeContrasts)}`).toBeGreaterThanOrEqual(4.5);
    expect(howFigureCaptions, `légendes entières sous les images à ${width}px`).toEqual([true, true, true, true]);
    expect(dimensions.backgroundImage, `le bloc de démo ne réintroduit pas de dégradé blanc à ${width}px`).toBe("none");
    expect(dimensions.backgroundColor, `le fond prune homogène de la démo est conservé à ${width}px`).toBe("rgb(73, 18, 140)");
    if (width <= 767) {
      expect(dimensions.controlsTop, `sélecteurs avant téléphone à ${width}px`).toBeLessThan(dimensions.phoneTop);
      expect(dimensions.phoneTop, `téléphone avant les informations à ${width}px`).toBeLessThan(dimensions.storyTop);
    }

    if ([1440, 390, 320].includes(width)) {
      await page.addScriptTag({ content: axe.source });
      const violations = await page.evaluate(async () => {
        const { axe } = window as unknown as { axe: { run: (roots: Element[]) => Promise<{ violations: Array<{ id: string; impact: string | null; help: string; nodes: Array<{ target: string[] }> }> }> } };
        const roots = ["#hero", "#demo", "#benefices", "#fonctionnement"].map(selector => document.querySelector(selector)).filter((root): root is Element => root !== null);
        const result = await axe.run(roots);
        return result.violations.map(({ id, impact, help, nodes }) => ({ id, impact, help, targets: nodes.map(node => node.target) }));
      });
      expect(violations, `axe-core à ${width}px`).toEqual([]);
    }

    if (width >= 1200) {
      const benefitOrder = await page.evaluate(() => {
        const firstImage = document.querySelector("#benefices [data-benefit-visual='loyalty']")!.getBoundingClientRect();
        const firstCopy = document.querySelector("#benefices [data-benefit-copy='loyalty']")!.getBoundingClientRect();
        const animationImage = document.querySelector("#benefices [data-benefit-visual='animation']")!.getBoundingClientRect();
        const animationCopy = document.querySelector("#benefices [data-benefit-copy='animation']")!.getBoundingClientRect();
        const relationshipArt = document.querySelector("#benefices [data-benefit-visual='relationship']")!.getBoundingClientRect();
        const relationshipCopy = document.querySelector("#benefices [data-benefit-copy='relationship']")!.getBoundingClientRect();
        return {
          loyaltyPhotoLeft: firstImage.left < firstCopy.left,
          animationCopyLeft: animationCopy.left < animationImage.left,
          relationshipArtLeft: relationshipArt.left < relationshipCopy.left,
        };
      });
      expect(benefitOrder, "alternance éditoriale des bénéfices sur desktop").toEqual({ loyaltyPhotoLeft: true, animationCopyLeft: true, relationshipArtLeft: true });
      const howHeadingGrouped = await page.locator("#fonctionnement [data-how-it-works-title-group]").evaluate(group => {
        return group.contains(group.querySelector("p:first-child")) && group.contains(group.querySelector("#how-it-works-title"));
      });
      expect(howHeadingGrouped, "surtitre et titre de la section réunis").toBe(true);
    }
  }

  expect(analytics).toEqual([]);
  expect(errors).toEqual([]);
});
