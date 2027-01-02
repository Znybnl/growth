import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

const demo = "/dev/contacts-sql-1091";

test("@visual-1280 Contacts B3 : recherche privée, filtres et historique réactifs", async ({ page, context, baseURL }, info) => {
  test.setTimeout(180_000);
  await rejectAnalyticsForVisualTests(context, baseURL!);
  const urls: string[] = [];
  page.on("request", request => urls.push(request.url()));
  try {
    await page.goto(demo + "?live=1");
    const search = page.getByRole("searchbox", { name: "Recherche" });
    const rows = page.getByRole("table");
    const camille = page.getByRole("link", { name: "Camille Martin", exact: true });
    await expect(search).toBeVisible();
    await expect(page.getByRole("button", { name: "Filtrer", exact: true })).toHaveCount(0);
    await expect(camille).toBeVisible();
    const origin = await page.evaluate(() => performance.timeOrigin);

    await page.route("**/contacts-sql-1091/filter", async route => {
      if (new URLSearchParams(route.request().postData() ?? "").get("q") === "Jean") {
        await new Promise(resolve => setTimeout(resolve, 450));
      }
      await route.continue();
    });
    const first = page.waitForRequest(request => request.method() === "POST" && request.url().endsWith("/filter"));
    await search.fill("Jean");
    await first;
    await search.fill("Camille Martin");
    await expect(page.getByText("Recherche en cours…")).toBeVisible();
    await expect(camille).toBeVisible();
    await expect(rows.getByRole("row")).toHaveCount(2);
    await expect(search).toBeFocused();
    const requestsBeforeSubmit = urls.filter(url => url.endsWith("/filter")).length;
    await search.press("Enter");
    await expect(camille).toBeVisible();
    expect(urls.filter(url => url.endsWith("/filter"))).toHaveLength(requestsBeforeSubmit);
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(origin);

    const source = page.getByLabel("Source", { exact: true });
    await source.selectOption("manual");
    await expect(page).toHaveURL(url => url.searchParams.get("source") === "manual");
    const box = await search.boundingBox();
    if (!box) throw new Error("Champ de recherche invisible");
    await search.focus();
    await search.click({ position: { x: box.width - 8, y: box.height / 2 } });
    await expect(search).toHaveValue("");
    await expect(source).toHaveValue("manual");
    await expect(camille).toBeVisible();
    await page.getByRole("button", { name: "Réinitialiser les filtres" }).click();
    await expect(source).toHaveValue("all");
    await expect(page).toHaveURL(url => url.searchParams.get("source") === "all" && url.searchParams.get("page") === "1");

    await page.route("**/contacts-sql-1091/filter", route => route.fulfill({ status: 503 }), { times: 1 });
    await search.fill("aucun contact fictif");
    await expect(page.getByRole("alert").filter({hasText:"La recherche est momentanément indisponible."})).toBeVisible();
    await page.getByRole("button", { name: "Réessayer" }).click();
    await expect(page.getByText("Aucun contact ne correspond à votre recherche.")).toBeVisible();
    await search.fill("Camille Martin");
    await expect(camille).toBeVisible();

    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await captureVisualAt1280(page, info, "contacts-b3-liste");
    await captureVisualAt1280(page, info, "contacts-b3-liste", 600);
    for (const width of [390, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 844 });
      await page.locator(".okado-merchant-sidebar").evaluate(async sidebar => {
        await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        await Promise.allSettled(sidebar.getAnimations().map(animation => animation.finished));
      });
      await assertNoPageOverflow(page);
      if (width >= 1440) {
        const left = await page.locator("main").evaluate(main => {
          const heading = main.querySelector("h1")!.getBoundingClientRect();
          return heading.left - main.getBoundingClientRect().left - parseFloat(getComputedStyle(main).paddingLeft);
        });
        expect(Math.abs(left)).toBeLessThan(2);
      }
      await page.screenshot({path:info.outputPath(`contacts-b3-${width}.png`),caret:"initial"});
    }

    await page.setViewportSize({width:1280,height:720});
    await camille.click();
    await expect(page.getByRole("heading",{name:"Camille Martin",exact:true})).toBeVisible();
    const tabs = page.getByRole("navigation", { name: "Filtrer l’historique" });
    await page.route("**/history?*", async route => {
      if (new URL(route.request().url()).searchParams.get("event") === "loyalty") await new Promise(resolve => setTimeout(resolve, 450));
      await route.continue().catch(() => undefined);
    });
    await tabs.getByRole("button",{name:"Fidélité",exact:true}).click();
    await expect(tabs.getByRole("button",{name:"Fidélité",exact:true})).toHaveAttribute("aria-current","page");
    await expect(page.getByText("Chargement de l’historique…")).toBeVisible();
    await expect(page.getByRole("progressbar",{name:"Progression du cycle"})).toBeVisible();
    await tabs.getByRole("button",{name:"E-mails",exact:true}).click();
    await expect(page).toHaveURL(url => url.searchParams.get("event") === "email");
    await expect(page.getByText("E-mail de gain distribué",{exact:true})).toBeVisible();
    await expect(page.getByText("Tampon ajouté",{exact:true})).toHaveCount(0);

    // HTTP cache validators can be added, removed or weakened by the transport.
    await page.route("**/history?*", async route => {
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), etag: 'W/"transport-only"' } });
    }, {times:1});
    await tabs.getByRole("button",{name:"Fidélité",exact:true}).click();
    await expect(page.getByText("Tampon ajouté",{exact:true}).first()).toBeVisible();
    await expect(page.getByRole("heading",{name:"Camille Martin",exact:true})).toBeVisible();
    await tabs.getByRole("button",{name:"Jeux",exact:true}).click();
    await expect(page.getByText("Participation enregistrée",{exact:true}).first()).toBeVisible();

    await page.route("**/history?*", route => route.fulfill({status:503}), {times:1});
    await tabs.getByRole("button",{name:"Contact",exact:true}).click();
    await expect(page.getByRole("alert").filter({hasText:"L’historique est momentanément indisponible."})).toBeVisible();
    await expect(page.getByRole("heading",{name:"Camille Martin",exact:true})).toBeVisible();
    await expect(page.getByRole("progressbar",{name:"Progression du cycle"})).toBeVisible();
    await captureVisualAt1280(page, info, "contacts-historique-erreur");
    await captureVisualAt1280(page, info, "contacts-historique-erreur", 600);
    await page.setViewportSize({width:390,height:844});
    await assertNoPageOverflow(page);
    await page.getByRole("button",{name:"Réessayer",exact:true}).scrollIntoViewIfNeeded();
    await page.screenshot({path:info.outputPath("contacts-historique-erreur-mobile.png"),animations:"disabled"});
    await page.getByRole("button",{name:"Réessayer",exact:true}).click();
    await expect(page.getByText("Contact CRM",{exact:true}).first()).toBeVisible();
    await page.setViewportSize({width:1280,height:720});
    await tabs.getByRole("button",{name:"Tous",exact:true}).click();
    await expect(page.getByText("Tampon ajouté",{exact:true}).first()).toBeVisible();
    await page.getByRole("link",{name:/Retour aux contacts/}).click();
    await expect(search).toHaveValue("Camille Martin");
    await expect(camille).toBeFocused();
    expect(urls.every(url => !/Camille(?:%20|\+| )Martin|aucun%20contact|[?&]q=/.test(url))).toBe(true);

    await camille.click();
    await page.route("**/history?*", async route => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...await response.json(), version: "changed-fixture" } });
    }, {times:1});
    await tabs.getByRole("button",{name:"Contact",exact:true}).click();
    await expect(page.getByRole("alert").filter({hasText:"Les informations accessibles ont changé"})).toBeVisible();
    await expect(page.getByRole("progressbar",{name:"Progression du cycle"})).toHaveCount(0);
    await page.getByRole("button",{name:"Actualiser la fiche",exact:true}).click();
    await expect(page.getByRole("heading",{name:"Camille Martin",exact:true})).toBeVisible();
    await page.route("**/history?*", route => route.fulfill({status:404}), {times:1});
    await tabs.getByRole("button",{name:"Contact",exact:true}).click();
    await expect(page.getByRole("alert").filter({hasText:"Cette fiche n’est plus accessible"})).toBeVisible();
    await expect(page.getByRole("heading",{name:"Camille Martin",exact:true})).toHaveCount(0);
  } finally {
    await context.request.post(baseURL! + demo + "/end", { headers: { origin: baseURL! } });
  }
});


test("@visual-1280 Contacts : retour depuis Résultats avec les choix et la position", async ({ page, context, baseURL }, info) => {
  test.setTimeout(150_000);
  await rejectAnalyticsForVisualTests(context, baseURL!);
  try {
    await page.goto(demo + "?live=1");
    const search = page.getByRole("searchbox", { name: "Recherche" });
    await search.fill("Client fictif");
    await expect(page.getByText("35 contacts", { exact: false }).first()).toBeVisible();
    await page.getByLabel("Source", { exact: true }).selectOption("game");
    await expect(page).toHaveURL(url => url.searchParams.get("source") === "game");
    await page.getByRole("group", { name: "E-mails marketing" }).getByText("Sans accord", { exact: true }).click();
    await expect(page).toHaveURL(url => url.searchParams.get("marketing") === "unknown");
    await page.getByLabel("Trier par", { exact: true }).selectOption("name");
    await expect(page).toHaveURL(url => url.searchParams.get("sort") === "name");
    await page.getByRole("button", { name: "Suivant", exact: true }).click();
    await expect(page).toHaveURL(url => url.searchParams.get("page") === "2");
    const list = page.getByRole("table");
    await expect(list.getByRole("row")).toHaveCount(11);
    const main = page.locator("main");
    const offset = await main.evaluate(element => {
      element.scrollTop = 320;
      return element.scrollTop;
    });
    expect(offset).toBeGreaterThan(100);
    // Keep the list scrolled while leaving through the shell.
    await page.getByRole("link", { name: "Résultats de recette", exact: true }).evaluate(link => (link as HTMLElement).click());
    await expect(page.getByRole("heading", { name: "Résultats de recette" })).toBeVisible();
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const before = await page.evaluate(() => performance.timeOrigin);
    let release!: () => void;
    const delayed = new Promise<void>(resolve => { release = resolve; });
    const restoreRequests: string[] = [];
    const listUrl = (url: URL) => url.pathname === demo;
    await page.route(listUrl, async route => {
      restoreRequests.push(route.request().url());
      await delayed;
      await route.continue().catch(() => undefined);
    });
    try {
      await page.getByRole("navigation", { name: "Navigation marchand" }).getByRole("link", { name: "Contacts", exact: true }).click({ noWaitAfter: true, timeout: 8000 });
      await expect(page.getByText("Chargement des contacts…", { exact: true })).toBeVisible();
      await expect(list).toHaveCount(0);
      await captureVisualAt1280(page, info, "contacts-retour-attente");
      await captureVisualAt1280(page, info, "contacts-retour-attente", 600);
    } finally { release(); }
    await expect(search).toHaveValue("Client fictif");
    await expect(page.getByLabel("Source", { exact: true })).toHaveValue("game");
    await expect(page.getByRole("radio", { name: "Sans accord" })).toBeChecked();
    await expect(page.getByLabel("Trier par", { exact: true })).toHaveValue("name");
    await expect(page).toHaveURL(url => url.searchParams.get("page") === "2");
    await expect.poll(() => main.evaluate(element => element.scrollTop)).toBe(offset);
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(before);
    expect(restoreRequests).toHaveLength(1);
    expect(restoreRequests.every(url => !/Client|[?&]q=/.test(url))).toBe(true);
    await captureVisualAt1280(page, info, "contacts-retour-liste");
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath("contacts-retour-mobile.png"), animations: "disabled" });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.unroute(listUrl);

    // A revoked filter response discards the prior selection before the next visit.
    await page.route("**/contacts-sql-1091/filter", route => route.fulfill({ status: 404 }), { times: 1 });
    await search.fill("fictif");
    await expect(page.getByText("L’accès à cette liste n’est plus disponible.", { exact: false })).toBeVisible();
    await expect(list).toHaveCount(0);
    await page.getByRole("link", { name: "Résultats de recette", exact: true }).click();
    await page.getByRole("navigation", { name: "Navigation marchand" }).getByRole("link", { name: "Contacts", exact: true }).click({ noWaitAfter: true, timeout: 8000 });
    await expect(page.getByLabel("Source", { exact: true })).toHaveValue("all");
    await expect(page.getByLabel("Trier par", { exact: true })).toHaveValue("recent");
  } finally {
    await context.request.post(baseURL! + demo + "/end", { headers: { origin: baseURL! } });
  }
});
