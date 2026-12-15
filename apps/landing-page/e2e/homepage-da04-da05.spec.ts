import { expect, test } from "@playwright/test";
import axe from "axe-core";
import {
  ANALYTICS_CONSENT_COOKIE,
  ANALYTICS_CONSENT_VERSION,
} from "../src/lib/analytics-consent";

const responsiveViewports = [
  [1920, 1080],
  [1440, 900],
  [1280, 720],
  [1024, 900],
  [768, 1024],
  [390, 844],
  [320, 844],
] as const;

test("DA-04/DA-05 : compositions, ressources, lisibilité et accessibilité responsive", async ({ page, context, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "The single recipe iterates over all seven target viewports.");

  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({
      version: ANALYTICS_CONSENT_VERSION,
      choice: "rejected",
      decidedAt: Date.now(),
    })),
    url: baseURL!,
  }]);
  await page.route("https://app.okado.app/inscription**", route => route.fulfill({ status: 200, body: "" }));

  const pageErrors: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/?utm_source=da04-05-e2e&utm_campaign=responsive-recipe", { waitUntil: "load" });
  await page.addStyleTag({ content: "[data-site-header], .skip-link { display: none !important; }" });
  await page.addScriptTag({ content: axe.source });
  await page.evaluate(() => document.fonts.ready);

  const benefits = page.locator("#benefices");
  const steps = page.locator("#fonctionnement");
  await expect(benefits.getByRole("heading", { level: 2 })).toHaveText("Bien plus qu’un jeu. Un atout pour votre commerce.");
  await expect(benefits.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /manrope/i);
  await expect(steps.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /manrope/i);
  const benefitArticles = benefits.locator("[data-benefit]");
  await expect(benefitArticles).toHaveCount(3);
  const benefitHeadings = ["Fidélisez vos clients.", "Animez votre commerce.", "Développez votre relation client."];
  const benefitEyebrows = ["01 · Fidélisation", "02 · Animation commerciale", "03 · Relation client"];
  const expectedDescriptions = [
    "Une visite peut en préparer une autre. Offrez à vos clients une raison supplémentaire de revenir grâce à des récompenses adaptées à votre activité, à vos produits et à votre budget.",
    "Surprenez vos clients avec une expérience ludique à votre image. En quelques secondes, un QR code transforme un passage en boutique ou un repas au restaurant en occasion de jouer.",
    "Prolongez la relation au-delà du jeu. Retrouvez les contacts de vos participants et gardez le lien avec ceux qui souhaitent recevoir vos prochaines offres.",
  ];
  const expectedPoints = [
    ["Encouragez les prochaines visites.", "Faites découvrir vos produits et services.", "Choisissez vos propres récompenses."],
    ["Roue de la fortune et ticket à gratter.", "Participation directement sur smartphone.", "Affiches et QR codes personnalisés."],
    ["Retrouvez les contacts de vos jeux.", "Identifiez les consentements marketing.", "Exportez vos contacts."],
  ];
  for (let index = 0; index < 3; index += 1) {
    const article = benefitArticles.nth(index);
    await expect(article.getByRole("heading", { level: 3 })).toHaveText(benefitHeadings[index]);
    await expect(article.locator("[data-benefit-eyebrow]")).toHaveText(benefitEyebrows[index]);
    await expect(article.locator("[data-benefit-description]")).toHaveText(expectedDescriptions[index]);
    await expect(article.locator("ul li")).toHaveText(expectedPoints[index]);
    await expect(article.locator("ul li svg")).toHaveCount(3);
  }
  await expect(benefits.getByText(/Les avis restent facultatifs et indépendants du jeu et des gains\./)).toHaveCount(0);
  await expect(benefits.getByText(/Le consentement marketing est facultatif et ne conditionne ni le jeu ni le gain\./)).toBeVisible();
  const benefitImages = benefits.locator("[data-benefit-visual] img");
  await expect(benefitImages).toHaveCount(3);
  await expect(benefitImages.nth(0)).toHaveAttribute("src", /benefit-loyalty-v3/);
  await expect(benefitImages.nth(2)).toHaveAttribute("src", /benefit-relationship-v3/);
  for (const image of await benefitImages.all()) {
    await expect(image).toHaveAttribute("loading", "lazy");
    await expect(image).toHaveAttribute("sizes", /min-width/);
  }
  const localVisibility = page.locator("#cas-usage");
  await expect(localVisibility.getByRole("heading", { name: "Renforcez votre visibilité locale sur Google." })).toBeVisible();
  await expect(localVisibility.getByText(/Proposez un lien vers votre fiche Google/)).toBeVisible();
  await expect(localVisibility.getByText(/Les avis peuvent soutenir votre visibilité locale\./)).toBeVisible();
  await expect(localVisibility.getByText(/Les avis restent facultatifs\. Ils ne conditionnent ni la participation au jeu ni l’obtention d’un cadeau\./)).toBeVisible();
  await expect(steps.getByRole("heading", { level: 2 })).toHaveText("Votre premier jeu en quatre étapes.");
  await expect(steps.locator(":scope > div > ol > li")).toHaveCount(4);
  const suppliedIllustrations = steps.locator("img[data-how-it-works-illustration]");
  await expect(suppliedIllustrations).toHaveCount(4);
  await expect(suppliedIllustrations.nth(0)).toHaveAttribute("data-how-it-works-illustration", "create-game");
  await expect(suppliedIllustrations.nth(1)).toHaveAttribute("data-how-it-works-illustration", "display-qr");
  await expect(suppliedIllustrations.nth(2)).toHaveAttribute("data-how-it-works-illustration", "customer-plays");
  await expect(suppliedIllustrations.nth(3)).toHaveAttribute("data-how-it-works-illustration", "prize-email");
  await expect(steps.getByRole("link", { name: /Découvrir les affiches et QR/ })).toHaveAttribute("href", "/affiches-qr-code");
  await expect(steps.getByRole("link", { name: /Créer mon premier jeu/ })).toHaveAttribute("href", "https://app.okado.app/inscription");

  const visibleMarketingCopy = `${await benefits.innerText()}\n${await steps.innerText()}`;
  expect(visibleMarketingCopy).not.toMatch(/visuel illustratif|données de démonstration|exemple fictif/i);

  for (const [width, height] of responsiveViewports) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `horizontal overflow at ${width}px`).toBeLessThanOrEqual(width);
    const columnCount = await steps.locator("ol").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length);
    expect(columnCount, `step card columns at ${width}px`).toBe(width >= 1024 ? 4 : width >= 768 ? 2 : 1);

    const benefitLayout = await benefitArticles.evaluateAll(articles => articles.map(article => {
      const image = article.querySelector("[data-benefit-visual]")!.getBoundingClientRect();
      const eyebrow = article.querySelector("[data-benefit-eyebrow]")!.getBoundingClientRect();
      const title = article.querySelector("h3")!.getBoundingClientRect();
      const description = article.querySelector("[data-benefit-description]")!.getBoundingClientRect();
      const points = article.querySelector("[data-benefit-points]")!.getBoundingClientRect();
      const styles = getComputedStyle(article);
      const mediaStyles = getComputedStyle(article.querySelector("[data-benefit-visual]")!);
      const copyStyles = getComputedStyle(article.querySelector("[data-benefit-copy]")!);
      return { image: { x: image.x, y: image.y, width: image.width, height: image.height }, eyebrowY: eyebrow.y, titleY: title.y, descriptionY: description.y, pointsY: points.y, borderTopWidth: styles.borderTopWidth, copyBackgroundColor: copyStyles.backgroundColor, mediaRadii: [mediaStyles.borderTopLeftRadius, mediaStyles.borderTopRightRadius, mediaStyles.borderBottomRightRadius, mediaStyles.borderBottomLeftRadius] };
    }));
    for (const [index, layout] of benefitLayout.entries()) {
      expect(Math.abs(layout.image.width / layout.image.height - 1), `benefit ${index + 1} image is square at ${width}px`).toBeLessThan(0.01);
      expect(layout.borderTopWidth, `benefit ${index + 1} has no separator at ${width}px`).toBe("0px");
      expect(layout.copyBackgroundColor, `benefit ${index + 1} has no text panel at ${width}px`).toBe("rgba(0, 0, 0, 0)");
      expect(new Set(layout.mediaRadii).size, `benefit ${index + 1} has even image corners at ${width}px`).toBe(1);
      if (width >= 768) {
        const mediaFirst = index !== 1;
        expect(layout.image.x < width / 2, `benefit ${index + 1} media column at ${width}px`).toBe(mediaFirst);
      } else {
        expect(layout.eyebrowY, `benefit ${index + 1} eyebrow precedes the title at ${width}px`).toBeLessThan(layout.titleY);
        expect(layout.titleY, `benefit ${index + 1} title precedes the image at ${width}px`).toBeLessThan(layout.image.y);
        expect(layout.image.y, `benefit ${index + 1} image precedes the copy at ${width}px`).toBeLessThan(layout.descriptionY);
        expect(layout.descriptionY, `benefit ${index + 1} copy precedes the points at ${width}px`).toBeLessThan(layout.pointsY);
      }
    }

    for (const [section, label] of [[benefits, "benefices"], [steps, "etapes"]] as const) {
      await section.scrollIntoViewIfNeeded();
      const bounds = await section.boundingBox();
      expect(bounds, `${label} exists at ${width}px`).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);

      for (const image of await section.locator("img:visible").all()) {
        await image.evaluate(element => (element as HTMLImageElement).decode());
        const alt = await image.getAttribute("alt");
        const illustrationName = await image.getAttribute("data-how-it-works-illustration");
        const dimensions = await image.evaluate(element => {
          const imageElement = element as HTMLImageElement;
          const box = imageElement.getBoundingClientRect();
          return {
            loaded: imageElement.naturalWidth > 0 && imageElement.naturalHeight > 0,
            sourceRatio: imageElement.naturalWidth / imageElement.naturalHeight,
            renderedRatio: box.width / box.height,
          };
        });
        expect(dimensions.loaded, `${label} image loads at ${width}px`).toBe(true);
        if (illustrationName) {
          expect(alt, "decorative illustration").toBe("");
          expect(await image.evaluate(el => Boolean(el.closest("figure")?.querySelector("figcaption")?.textContent?.trim()))).toBe(true);
          const ratioDifference = Math.abs(dimensions.renderedRatio - dimensions.sourceRatio) / dimensions.sourceRatio;
          expect(ratioDifference, `${illustrationName} keeps its native illustration proportions at ${width}px`).toBeLessThan(0.015);
        }
        if (alt?.startsWith("Ticket à gratter de La petite boutique")) {
          expect(dimensions.renderedRatio, "the authentic scratch game keeps its native phone proportions").toBeCloseTo(dimensions.sourceRatio, 2);
        }
      }

      if ((label === "benefices" && [1440, 768, 390, 320].includes(width)) || (label === "etapes" && [1440, 390].includes(width))) {
        await section.screenshot({ path: testInfo.outputPath(`homepage-${label}-${width}x${height}.png`), animations: "disabled" });
      }
    }

    const audit = await page.evaluate(async () => {
      const { axe } = window as unknown as {
        axe: { run: (context: Element[]) => Promise<{ violations: Array<{ id: string; impact: string | null; help: string; nodes: Array<{ target: string[] }> }> }> };
      };
      const roots = [document.querySelector("#benefices"), document.querySelector("#fonctionnement")];
      const selectedRoots = roots.filter((root): root is Element => root !== null);
      const result = await axe.run(selectedRoots);
      return {
        rootCount: selectedRoots.length,
        violations: result.violations.map(({ id, impact, help, nodes }) => ({
          id,
          impact,
          help,
          targets: nodes.map(node => node.target),
        })),
      };
    });
    expect(audit.rootCount, `both complete sections are audited at ${width}px`).toBe(2);
    expect(audit.violations, `axe-core violations at ${width}px: ${JSON.stringify(audit.violations)}`).toEqual([]);
  }

  const signup = steps.getByRole("link", { name: /Créer mon premier jeu/ });
  await signup.focus();
  await expect(signup).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(steps.getByRole("link", { name: /Découvrir les affiches et QR/ })).toBeFocused();
  const signupRequestPromise = page.waitForRequest(request => request.url().startsWith("https://app.okado.app/inscription"));
  await signup.click();
  const signupRequest = await signupRequestPromise;
  const attributedSignup = new URL(signupRequest.url());
  expect(attributedSignup.searchParams.get("utm_source")).toBe("da04-05-e2e");
  expect(attributedSignup.searchParams.get("utm_campaign")).toBe("responsive-recipe");

  expect(pageErrors).toEqual([]);
});
