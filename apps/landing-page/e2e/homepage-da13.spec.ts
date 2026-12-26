import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { ANALYTICS_CONSENT_COOKIE, ANALYTICS_CONSENT_VERSION } from "../src/lib/analytics-consent";

const anchors = ["demo", "modeles", "suivi", "fonctionnalites", "cas-usage", "tarifs", "faq"];

test("DA-13 : les ancres restent lisibles sous l’en-tête fixe sur mobile et petit desktop", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Les deux profils de fenêtre sont exercés dans un seul projet.");

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 600 },
  ]) {
    await page.setViewportSize(viewport);
    // Reset the previous fragment and scroll before testing this width. Otherwise
    // changing the viewport can retain the previous anchor's scroll position.
    await page.goto("/", { waitUntil: "load" });
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => window.scrollTo(0, 0));
    for (const id of anchors) {
      await page.evaluate(targetId => { window.location.hash = targetId; }, id);
      const target = page.locator(`#${id}`);
      await expect(target).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect.poll(() => page.evaluate((targetId) => {
        const element = document.getElementById(targetId);
        const header = document.querySelector<HTMLElement>("[data-site-header]");
        if (!element || !header) return -1;
        return element.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
      }, id), `${id} ne doit pas passer sous le header à ${viewport.width}px`).toBeGreaterThanOrEqual(id === "demo" ? 0 : 4);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#demo-retail", { waitUntil: "load" });
  await expect(page.locator("#demo").getByRole("navigation", { name: "Activité de la démo" }).getByRole("link", { name: "Boutique" })).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("group", { name: "Type de jeu" })).toHaveCount(0);
  await expect(page.locator("#demo").getByTestId("demo-game")).toHaveAttribute("data-game-type", "scratch");

  const menuButton = page.getByRole("button", { name: "Ouvrir le menu" });
  await menuButton.focus();
  await page.keyboard.press("Enter");
  const modelsLink = page.getByRole("navigation", { name: "Navigation mobile" }).getByRole("link", { name: "Modèles" });
  await expect(modelsLink).toBeVisible();
  await modelsLink.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#modeles$/);
  await expect(page.getByRole("button", { name: "Ouvrir le menu" })).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => page.evaluate(() => {
    const target = document.getElementById("modeles");
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    return target && header ? target.getBoundingClientRect().top - header.getBoundingClientRect().bottom : -1;
  })).toBeGreaterThanOrEqual(4);
});

test("DA-13 : la FAQ garde la ponctuation française et son JSON-LD conforme", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Une vérification suffit pour le contenu commun.");
  await page.goto("/#faq", { waitUntil: "load" });

  const firstQuestion = "Comment mettre en place mon premier jeu\u202F?";
  await expect(page.locator("#faq [data-faq-question] > summary").first()).toHaveText(firstQuestion);
  const questions = await page.locator("#faq [data-faq-question] > summary").allTextContents();
  const schema = await page.locator('script[type="application/ld+json"]').evaluateAll(scripts =>
    scripts.flatMap(script => JSON.parse(script.textContent ?? "{}")["@graph"] ?? [])
      .filter(item => item["@type"] === "FAQPage"),
  );
  expect(schema).toHaveLength(1);
  expect(schema[0].mainEntity.map((item: { name: string }) => item.name)).toEqual(questions.map(question => question.trim()));
});

test("DA-07 : Vert bouteille garde son visuel intégral sans fond pastel artificiel", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Une vérification suffit pour la ressource commune.");
  await page.goto("/#modeles", { waitUntil: "load" });
  await page.getByText("Voir tous les modèles et les filtres").click();
  const gallery = page.getByRole("region", { name: "Galerie des modèles Okado, faites défiler avec les flèches" });
  const card = gallery.getByRole("article").filter({ hasText: "Vert bouteille & rubans" });
  await expect(card).toBeVisible();
  const art = card.getByTestId("home-model-art");
  const phone = card.getByTestId("home-model-phone");
  await expect(art).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(phone).toHaveCSS("background-color", "rgb(16, 13, 19)");
  expect(await phone.evaluate(element => (element as HTMLElement).style.backgroundColor)).toBe("");
  const image = phone.locator("img");
  await expect(image).toHaveAttribute("src", /catalog-scratch-christmas-evergreen/);
  await expect.poll(() => image.evaluate(element => (element as HTMLImageElement).naturalWidth > 0)).toBe(true);
  const ratio = await image.evaluate(element => (element as HTMLImageElement).naturalWidth / (element as HTMLImageElement).naturalHeight);
  expect(ratio).toBeCloseTo(780 / 1480, 2);
});

test("DA-13 : le panneau de consentement et son bouton ne recouvrent pas les commandes tarifaires", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Les deux dispositions de consentement sont exercées dans un seul projet.");

  for (const viewport of [
    { width: 1280, height: 600 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/#tarifs", { waitUntil: "load" });
    const preferences = page.locator("#okado-cookie-preferences");
    if (viewport.width === 1280) await expect(preferences).toBeVisible();
    if (await preferences.isVisible()) {
      await preferences.getByRole("button", { name: "Continuer sans accepter" }).click();
      await expect(preferences).toBeHidden();
    }

    const launcher = page.getByRole("button", { name: "Gérer les cookies" });
    await expect(launcher).toBeVisible();
    await launcher.click();
    await expect(preferences).toBeVisible();
    await expect(preferences.getByRole("heading", { name: "Votre choix de mesure d’audience" })).toBeVisible();
    await preferences.getByRole("button", { name: "Continuer sans modifier mon choix" }).click();
    await expect(preferences).toBeHidden();

    const controls = page.locator("#tarifs input, #tarifs button, #tarifs a");
    for (const control of await controls.all()) {
      await control.scrollIntoViewIfNeeded();
      const overlap = await control.evaluate(node => {
        const trigger = document.querySelector<HTMLElement>(".okado-cookie-trigger");
        if (!trigger) return false;
        const a = trigger.getBoundingClientRect();
        const b = node.getBoundingClientRect();
        return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      });
      expect(overlap, `Le bouton Gérer les cookies ne doit pas recouvrir une commande à ${viewport.width}px`).toBe(false);
    }
  }
});

test("DA-13 : le lanceur cookies ne recouvre pas les indicateurs de l’espace marchand", async ({ page, context, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Les différents formats sont exercés dans un seul projet.");

  await context.addCookies([{ name: ANALYTICS_CONSENT_COOKIE, value: encodeURIComponent(JSON.stringify({ version: ANALYTICS_CONSENT_VERSION, choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  for (const viewport of [
    { width: 320, height: 844 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1024, height: 900 },
    { width: 1280, height: 900 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/#suivi", { waitUntil: "load" });
    const preferences = page.locator("#okado-cookie-preferences");
    if (await preferences.isVisible()) await preferences.getByRole("button", { name: "Continuer sans accepter" }).click();

    const more = page.getByText("Voir en détail les outils de l’espace marchand");
    if (!await more.locator("..").evaluate((element: HTMLDetailsElement) => element.open)) {
      await more.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
      await more.click();
    }
    const metric = page.locator("#suivi dt").filter({ hasText: "Coût estimé" });
    await expect(metric).toBeVisible();
    const overlap = await metric.evaluate(node => {
      const trigger = document.querySelector<HTMLElement>(".okado-cookie-trigger");
      if (!trigger) return false;
      const a = trigger.getBoundingClientRect();
      const b = node.getBoundingClientRect();
      return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    });
    expect(overlap, `Le lanceur cookies ne doit pas recouvrir le coût du lot à ${viewport.width}px`).toBe(false);
  }
});

test("DA-14 : axe-core contrôle la page entière aux largeurs desktop, tablette et mobile", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "La même page entière est auditée à quatre largeurs dans un seul projet.");
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
    await page.goto("/", { waitUntil: "load" });
    const preferences = page.locator("#okado-cookie-preferences");
    if (await preferences.isVisible()) await preferences.getByRole("button", { name: "Continuer sans accepter" }).click();
    await page.addScriptTag({ content: axe.source });

    const sectionRoots = page.locator("main > section, main > [role='region'], main > [role='complementary'], footer");
    const roots = await sectionRoots.all();
    expect(roots.length, "tous les chapitres et le footer sont audités").toBe(10);
    for (const root of roots) {
      await root.evaluate(element => element.scrollIntoView({ block: "start" }));
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const sectionViolations = await root.evaluate(async element => {
        const result = await (window as unknown as {
          axe: { run: (context: Element, options: { runOnly: { type: "tag"; values: string[] } }) => Promise<{ violations: Array<{ id: string; impact: string | null; nodes: Array<{ target: string[] }> }> }> };
        }).axe.run(element, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] } });
        return result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) }));
      });
      expect(sectionViolations, `axe-core sur une région visible à ${width}px : ${JSON.stringify(sectionViolations)}`).toEqual([]);
    }

    const pageViolations = await page.evaluate(async () => {
      const result = await (window as unknown as {
        axe: { run: (context: Element, options: { runOnly: { type: "tag"; values: string[] }; rules?: Record<string, { enabled: boolean }> }) => Promise<{ violations: Array<{ id: string; impact: string | null; nodes: Array<{ target: string[] }> }> }> };
      }).axe.run(document.body, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }, rules: { "color-contrast": { enabled: false } } });
      return result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) }));
    });
    expect(pageViolations, `axe-core structure de page à ${width}px : ${JSON.stringify(pageViolations)}`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `débordement global à ${width}px`).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
  }
});
