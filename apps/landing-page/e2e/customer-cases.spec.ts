import { expect, test } from "@playwright/test";
import { customerCases, customerCasesPath } from "../src/lib/customer-cases";

const canonical = "https://www.okado.app/cas-clients";
const privateLabels = /Authentic Signatures|Cokot|Inside Night Bar|Douce.?Heure|Ollainville|Villacoublay|Saint-Quentin|L.Atelier des Fées|Golden Legends|google\.com\/maps\?cid=/i;

test.describe("Cas clients", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await context.addCookies([{
      name: "okado_analytics_consent",
      value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })),
      url: baseURL!,
    }]);
  });

  test("l’accueil mène aux six ancres publiques avec un bloc horizontal lisible", async ({ page, context }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const section = page.getByRole("region", { name: "Cas clients" });
    const cards = section.getByRole("list", { name: "Les six cas clients" }).getByRole("listitem");
    await expect(cards).toHaveCount(6);
    await expect(section.getByRole("button")).toHaveCount(2);
    await expect(section.getByRole("link", { name: "Voir tous les cas clients" })).toHaveAttribute("href", customerCasesPath);

    await page.evaluate(() => document.fonts.ready);
    const typography = await page.evaluate(() => {
      const stylesFor = (selector: string) => {
        const { fontFamily, fontWeight, letterSpacing } = getComputedStyle(document.querySelector(selector)!);
        return { fontFamily, fontWeight, letterSpacing };
      };
      return {
        reference: stylesFor("#merchant-overview-title"),
        heading: stylesFor("#cas-clients-titre"),
        card: stylesFor("#cas-clients-cartes li h3"),
        description: stylesFor("#cas-clients-cartes li p:nth-of-type(2)"),
      };
    });
    expect(typography.reference.fontFamily).toMatch(/manrope/i);
    expect(typography.heading.fontFamily).toBe(typography.reference.fontFamily);
    expect(typography.heading.fontWeight).toBe(typography.reference.fontWeight);
    expect(typography.card.fontFamily).toBe(typography.reference.fontFamily);
    expect(typography.card.fontWeight).toBe(typography.reference.fontWeight);
    expect(typography.description.fontFamily).toBe(typography.reference.fontFamily);

    for (const [index, story] of customerCases.entries()) {
      const card = cards.nth(index);
      await expect(card).toContainText(story.summary);
      await expect(card.getByRole("link", { name: story.linkLabel })).toHaveAttribute("href", `${customerCasesPath}#${story.id}`);
    }

    const viewport = section.locator("#cas-clients-cartes");
    const dimensions = await viewport.evaluate((element) => {
      const secondCard = element.querySelectorAll("li")[1].getBoundingClientRect();
      const bounds = element.getBoundingClientRect();
      return {
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        left: bounds.left,
        right: bounds.right,
        pageWidth: document.documentElement.clientWidth,
        followingCardVisible: secondCard.left < bounds.right,
        landscape: Array.from(element.querySelectorAll("li")).every(card => {
          const box = card.getBoundingClientRect();
          return box.width > box.height;
        }),
      };
    });
    expect(dimensions.scrollWidth).toBeGreaterThan(dimensions.clientWidth);
    expect(Math.abs(dimensions.left)).toBeLessThan(1);
    expect(Math.abs(dimensions.right - dimensions.pageWidth)).toBeLessThan(1);
    expect(dimensions.followingCardVisible).toBe(true);
    expect(dimensions.landscape).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    const previous = section.getByRole("button", { name: "Cas précédents" });
    const next = section.getByRole("button", { name: "Cas suivants" });
    await next.focus();
    await expect(next).toBeFocused();
    expect(await next.evaluate(element => getComputedStyle(element).outlineStyle)).not.toBe("none");
    await page.keyboard.press("Enter");
    await expect.poll(() => viewport.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    await previous.focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => viewport.evaluate(element => element.scrollLeft)).toBeLessThanOrEqual(1);

    if (testInfo.project.use.hasTouch) {
      await viewport.scrollIntoViewIfNeeded();
      const bounds = (await viewport.boundingBox())!;
      const y = Math.min(bounds.y + 120, page.viewportSize()!.height - 80);
      const x = bounds.x + bounds.width * 0.8;
      const session = await context.newCDPSession(page);
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (const fraction of [0.12, 0.24, 0.36, 0.48]) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x - bounds.width * fraction, y }],
        });
      }
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await session.detach();
      await expect.poll(() => viewport.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
    }

    const first = customerCases[0];
    await cards.nth(0).getByRole("link", { name: first.linkLabel }).click();
    await expect(page).toHaveURL(new RegExp(`/cas-clients#${first.id}$`));
    await expect(page.getByRole("heading", { name: first.title })).toBeVisible();
  });

  test("le défilement boucle, se suspend au survol et laisse la main au clavier", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Le survol est vérifié sur ordinateur");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const section = page.getByRole("region", { name: "Cas clients" });
    const viewport = section.locator("#cas-clients-cartes");
    const scrollPosition = () => viewport.evaluate(element => element.scrollLeft);
    await viewport.scrollIntoViewIfNeeded();
    await expect.poll(scrollPosition).toBeGreaterThan(0);

    await viewport.hover();
    await expect.poll(async () => viewport.evaluate(async element => {
      const start = element.scrollLeft;
      await new Promise(resolve => setTimeout(resolve, 300));
      return Math.abs(element.scrollLeft - start);
    })).toBeLessThanOrEqual(1);

    const span = await viewport.evaluate(element => {
      const cycle = element.querySelector<HTMLElement>("[data-case-cycle]")!;
      element.scrollLeft = cycle.offsetWidth - 8;
      return cycle.offsetWidth;
    });
    expect(await scrollPosition()).toBeGreaterThan(span - 10);
    await page.mouse.move(1, 1);
    await expect.poll(scrollPosition).toBeLessThan(80);

    const next = section.getByRole("button", { name: "Cas suivants" });
    await next.focus();
    await expect.poll(async () => viewport.evaluate(async element => {
      const start = element.scrollLeft;
      await new Promise(resolve => setTimeout(resolve, 300));
      return Math.abs(element.scrollLeft - start);
    })).toBeLessThanOrEqual(1);

    await page.keyboard.press("Enter");
    await expect.poll(scrollPosition).toBeGreaterThan(200);
    await section.getByRole("heading", { name: "Cas clients" }).click();
    await page.mouse.move(1, 1);
    await expect.poll(async () => viewport.evaluate(async element => {
      const start = element.scrollLeft;
      await new Promise(resolve => setTimeout(resolve, 350));
      return Math.abs(element.scrollLeft - start);
    })).toBeLessThanOrEqual(1);
  });

  test("les six accès directs fonctionnent sous le header et la page est référencée", async ({ page, request }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const story of customerCases) {
      const response = await page.goto(`${customerCasesPath}#${story.id}`);
      if (response) expect(response.ok()).toBe(true);
      await expect(page.getByRole("heading", { name: "Cas clients", exact: true })).toBeVisible();
      const target = page.locator(`#${story.id}`);
      await expect(target).toContainText(story.title);
      await expect.poll(() => target.evaluate((element) => {
        const header = document.querySelector("[data-site-header]");
        const heading = element.querySelector("h2");
        if (!header || !heading) return false;
        const bounds = heading.getBoundingClientRect();
        return bounds.top >= header.getBoundingClientRect().bottom && bounds.top < window.innerHeight;
      })).toBe(true);
    }

    await page.reload();
    await expect(page.locator("main section[id]")).toHaveCount(6);
    const pageTitle = page.getByRole("heading", { name: "Cas clients", exact: true });
    await expect(pageTitle).toHaveCSS("font-family", /manrope/i);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
    await expect(page.getByRole("link", { name: "Voir les offres Okado" })).toHaveAttribute("href", "/tarifs");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await page.content()).not.toMatch(privateLabels);
    expect(await page.content()).not.toMatch(/AggregateRating|"@type":"Review"/);
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain(`<loc>${canonical}</loc>`);
  });

  test("sur grand écran, le rail atteint les bords et les commandes restent dans la grille", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Recette grand écran");
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#cas-clients");

    const section = page.getByRole("region", { name: "Cas clients" });
    const dimensions = await section.evaluate((element) => {
      const rail = element.querySelector<HTMLElement>("#cas-clients-cartes")!;
      const railBounds = rail.getBoundingClientRect();
      const heading = element.querySelector("h2")!.getBoundingClientRect();
      const reference = document.querySelector("#merchant-overview-title")!.getBoundingClientRect();
      const next = element.querySelector('button[aria-label="Cas suivants"]')!.getBoundingClientRect();
      rail.scrollLeft = 250;

      return {
        railLeft: railBounds.left,
        railRight: railBounds.right,
        windowWidth: document.documentElement.clientWidth,
        pageWidth: document.documentElement.scrollWidth,
        headingLeft: heading.left,
        referenceLeft: reference.left,
        controlsRight: next.right,
        leftCardVisible: rail.querySelector("li")!.getBoundingClientRect().right > railBounds.left,
      };
    });

    expect(dimensions.railLeft).toBeCloseTo(0);
    expect(dimensions.railRight).toBeCloseTo(dimensions.windowWidth);
    expect(dimensions.pageWidth).toBe(dimensions.windowWidth);
    expect(dimensions.headingLeft).toBeCloseTo(dimensions.referenceLeft);
    expect(dimensions.controlsRight).toBeCloseTo(dimensions.windowWidth - dimensions.headingLeft);
    expect(dimensions.leftCardVisible).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: testInfo.outputPath("accueil-cas-clients-1920.png") });
  });

  test("@visual-1280 recette visuelle de la page et du bloc d’accueil", async ({ page }, testInfo) => {
    test.skip(!["desktop", "mobile"].includes(testInfo.project.name), "Captures bureau et mobile");
    if (testInfo.project.name === "desktop") await page.setViewportSize({ width: 1280, height: 720 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const section = page.getByRole("region", { name: "Cas clients" });
    await expect(section).toBeVisible();
    await section.evaluate(element => window.scrollTo({
      top: element.getBoundingClientRect().top + window.scrollY - 72,
      behavior: "instant",
    }));
    await expect(section.getByRole("link", { name: "Voir tous les cas clients" })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: testInfo.outputPath("accueil-cas-clients.png") });

    await page.goto(`${customerCasesPath}#restauration-rapide-roue`);
    await expect(page.getByRole("heading", { name: customerCases[0].title })).toBeInViewport();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: testInfo.outputPath("page-cas-clients.png") });
  });
});
