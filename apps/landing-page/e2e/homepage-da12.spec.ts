import { expect, test, type BrowserContext } from "@playwright/test";
import axe from "axe-core";
import { APP_URL } from "../src/lib/site";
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
const affectedRoutes = [
  "/",
  "/restaurants",
  "/instituts-beaute",
  "/guides",
  "/blog",
  "/tarifs",
  "/confidentialite",
  "/cgv",
  "/securite-et-donnees",
];

const footerHrefs = [
  "/",
  "mailto:contact@okado.app",
  "/comment-ca-marche",
  "/roue-de-la-fortune",
  "/#modeles",
  "/ticket-a-gratter",
  "/affiches-qr-code",
  "/tarifs",
  "/instituts-beaute",
  "/restaurants",
  "/boutiques-commerces",
  "/fleuristes",
  "/agences-voyages",
  "/guides",
  "/blog",
  "/a-propos",
  "/securite-et-donnees",
  "/confidentialite",
  "/cgv",
  "/campaign/reglement",
  `${APP_URL}/connexion`,
];

async function setRejectedConsent(
  context: BrowserContext,
  baseURL: string,
) {
  await context.addCookies([{
    name: ANALYTICS_CONSENT_COOKIE,
    value: encodeURIComponent(JSON.stringify({
      version: ANALYTICS_CONSENT_VERSION,
      choice: "rejected",
      decidedAt: Date.now(),
    })),
    url: baseURL,
  }]);
}

test("DA-12 : FAQ éditoriale, états natifs, CTA final et axe-core", async ({ page, context, baseURL }, testInfo) => {
  test.setTimeout(180_000);
  test.skip(testInfo.project.name !== "desktop", "La matrice couvre explicitement les neuf dimensions dans un seul projet.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await setRejectedConsent(context, baseURL!);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));

  for (const { width, height } of responsiveViewports) {
    await page.setViewportSize({ width, height });
    const response = await page.goto("/", { waitUntil: "load" });
    expect(response?.status()).toBe(200);
    await page.evaluate(() => document.fonts.ready);
    await page.addScriptTag({ content: axe.source });

    const faq = page.locator("#faq");
    const summaries = faq.locator("[data-faq-question] > summary");
    await expect(faq.getByRole("heading", { level: 2 })).toHaveText("Tout savoir avant de vous lancer.");
    await expect(faq.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /manrope/i);
    await expect(faq.getByRole("link", { name: "contact@okado.app" })).toHaveAttribute("href", "mailto:contact@okado.app");
    await expect(summaries).toHaveCount(16);
    await expect(faq.getByRole("link", { name: "Confidentialité" })).toHaveAttribute("href", "/confidentialite");
    await expect(faq.getByRole("link", { name: "CGV et DPA" })).toHaveAttribute("href", "/cgv");
    await expect(faq.getByRole("link", { name: "Guides pratiques" })).toHaveAttribute("href", "/guides");

    const firstItem = faq.locator("[data-faq-question]").first();
    const firstSummary = summaries.first();
    await expect(firstItem).toHaveJSProperty("open", true);
    await firstSummary.focus();
    await expect(firstSummary).toBeFocused();
    await expect(firstSummary).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Enter");
    await expect(firstItem).not.toHaveJSProperty("open", true);
    await page.keyboard.press("Enter");
    await expect(firstItem).toHaveJSProperty("open", true);
    await expect(firstItem.locator("p")).toBeVisible();

    const longItem = faq.locator("[data-faq-question]").nth(3);
    await longItem.locator("summary").click();
    await expect(longItem).toHaveJSProperty("open", true);
    await expect(firstItem).toHaveJSProperty("open", true);

    const schema = await page.locator('script[type="application/ld+json"]').evaluateAll(scripts =>
      scripts.flatMap(script => JSON.parse(script.textContent ?? "{}")["@graph"] ?? [])
        .filter(item => item["@type"] === "FAQPage"),
    );
    expect(schema).toHaveLength(1);
    expect(schema[0].mainEntity).toHaveLength(16);
    expect(schema[0].mainEntity.map((item: { name: string }) => item.name)).toEqual(
      await summaries.allTextContents().then(text => text.map(value => value.trim())),
    );
    expect(schema[0].mainEntity.map((item: { acceptedAnswer: { text: string } }) => item.acceptedAnswer.text)).toEqual(
      await faq.locator("[data-faq-question] > p").allTextContents().then(answers => answers.map(answer => answer.trim())),
    );
    await expect(faq.locator("[data-faq-question]").first()).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

    const economics = page.locator("#tarifs");
    await expect(economics.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /manrope/i);
    await expect(economics.getByRole("heading", { name: "Tous les outils pour lancer votre jeu." })).toHaveCSS("font-family", /manrope/i);
    await expect(economics.locator("input[type=number]")).toHaveCount(4);
    await expect(economics.locator("input[type=range]")).toHaveCount(4);
    await expect(economics.locator("output").getByTestId("break-even-value")).toHaveText("2");

    const finalCta = page.locator('section[aria-labelledby="final-cta-title"]');
    await expect(finalCta.getByText("À votre tour", { exact: true })).toBeHidden();
    await expect(finalCta.getByRole("heading", { name: "Quel jeu allez-vous proposer à vos clients ?" })).toBeVisible();
    await expect(finalCta.getByRole("heading", { level: 2 })).toHaveCSS("font-family", /manrope/i);
    await expect(finalCta).toHaveCSS("background-color", "rgb(53, 16, 120)");
    await expect(finalCta).toHaveCSS("background-image", "none");
    const decoration = finalCta.getByTestId("final-cta-decoration");
    await expect(decoration).toHaveAttribute("aria-hidden", "true");
    await expect(finalCta).toHaveCSS("background-image", "none");
    const createGame = finalCta.getByRole("link", { name: "Créer mon premier jeu" });
    await expect(createGame).toHaveAttribute("href", `${APP_URL}/inscription`);
    await expect(createGame).toHaveCSS("background-color", "rgb(223, 255, 101)");
    await expect(createGame).toHaveCSS("color", "rgb(33, 19, 38)");
    await expect(finalCta.getByText("30 jours gratuits · Sans carte bancaire")).toBeVisible();
    await expect(page.locator("footer")).toHaveCSS("background-color", "rgb(250, 247, 242)");
    await expect(page.locator("footer")).toHaveCSS("font-family", /manrope/i);
    await finalCta.getByRole("link", { name: "Tester un jeu" }).click();
    await expect(page).toHaveURL(/#demo$/);

    const economicsBoxes = await economics.locator(':scope > div > div > [data-testid="localized-offer"], :scope > div > div > section').evaluateAll(sections => sections.map(section => {
      const { x, y, width: boxWidth, height: boxHeight } = section.getBoundingClientRect();
      return { x, y, width: boxWidth, height: boxHeight };
    }));
    expect(economicsBoxes).toHaveLength(2);
    if (width > 960) {
      expect(economicsBoxes[0].x + economicsBoxes[0].width).toBeLessThanOrEqual(economicsBoxes[1].x + 1);
      expect(economicsBoxes[1].y).toBeLessThan(economicsBoxes[0].y + economicsBoxes[0].height);
      expect(economicsBoxes[0].y).toBeLessThan(economicsBoxes[1].y + economicsBoxes[1].height);
    } else {
      expect(economicsBoxes[1].y).toBeGreaterThan(economicsBoxes[0].y + economicsBoxes[0].height - 1);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const violations = await page.evaluate(async () => {
      const roots = ["#faq", 'section[aria-labelledby="final-cta-title"]', "footer"]
        .map(selector => document.querySelector(selector))
        .filter((root): root is Element => root !== null);
      const result = await (window as unknown as { axe: { run: (context: Element[]) => Promise<{ violations: Array<{ id: string; impact: string | null; nodes: Array<{ target: string[] }> }> }> } }).axe.run(roots);
      return result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) }));
    });
    expect(violations, JSON.stringify(violations)).toEqual([]);
    expect(errors).toEqual([]);
  }
});

test("DA-12 : inventaire du footer conservé sur les routes marketing partagées", async ({ page, context, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Les routes sont contrôlées une fois; les largeurs sont exercées par la matrice responsive.");
  await setRejectedConsent(context, baseURL!);
  const widths = [320, 1440] as const;

  for (const [index, route] of affectedRoutes.entries()) {
    const width = widths[index % widths.length];
    await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
    const response = await page.goto(route, { waitUntil: "load" });
    expect(response?.status(), `route accessible : ${route}`).toBe(200);
    const footer = page.locator("footer");
    await expect(footer).toBeVisible();
    await expect(footer.getByRole("navigation", { name: "Découvrir" })).toBeVisible();
    await expect(footer.getByRole("navigation", { name: "Votre activité" })).toBeVisible();
    await expect(footer.getByRole("navigation", { name: "Informations" })).toBeVisible();
    await expect(footer.getByRole("link")).toHaveCount(footerHrefs.length);
    expect(await footer.getByRole("link").evaluateAll(links => links.map(link => link.getAttribute("href")))).toEqual(footerHrefs);
    await expect(footer.getByText(/Édité par BRUNELLE PEROLS INVESTISSEMENT/)).toBeVisible();
    await expect(footer).toHaveCSS("background-color", route === "/" ? "rgb(250, 247, 242)" : "rgb(255, 255, 255)");
    const cookieLauncher = page.getByRole("button", { name: "Gérer les cookies" });
    if (await cookieLauncher.count()) await expect(cookieLauncher).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
