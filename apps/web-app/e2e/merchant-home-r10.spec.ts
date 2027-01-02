import { mkdir, readFile, writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { CONTACTS_STOCK_CHANGE_CHANNEL, CONTACTS_STOCK_CHANGE_MESSAGE } from "../src/lib/contacts-stock-change";
import type { ContactsHomeIndicators } from "../src/lib/contacts-home-indicators-server";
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
    const contactsChart = page.getByRole("region", { name: "Activité récente" });
    await page.getByLabel("Période d’analyse").selectOption("30");
    const table = contactsChart.getByRole("table");
    const expectedDays = Array.from({ length: 30 }, (_, index) =>
      index % 4 === 2 ? "Indisponible" : String(index % 5));
    await expect(table.getByRole("cell")).toHaveText(expectedDays);
    await expect(table.getByRole("rowheader").first()).toHaveText("31 oct.");
    await expect(table.getByRole("rowheader").last()).toHaveText("29 nov.");
    await expect(contactsChart.getByText(/Les jours indisponibles laissent une interruption/)).toBeVisible();
    const plot = contactsChart.locator('svg[viewBox="0 0 100 100"]');
    await expect(plot.locator('path[stroke-linecap="round"]')).toHaveCount(expectedDays.filter(day => day !== "Indisponible").length);
    await assertNoPageOverflow(page);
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
      await expect(kpis.getByRole("link", { name: /326 Contacts Actuellement/ })).toHaveAttribute("href", "/contacts");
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

async function openRecordedContacts(page: Page, result: ContactsHomeIndicators) {
  const query = new URLSearchParams({ scenario: "regular", home: "contacts-replay", contactsReplay: JSON.stringify(result) });
  await page.goto("/dev/dashboard-activation-proof?" + query, { waitUntil: "domcontentloaded" });
  const chart = page.getByRole("region", { name: "Activité récente" });
  await chart.getByRole("button", { name: "Contacts", exact: true }).click();
  await chart.getByLabel("Période d’analyse").selectOption("30");
  await chart.getByText("Consulter les valeurs par jour").click();
  return chart;
}

test("R10 rejoue une invalidation puis une série certifiée sur trente jours", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  const days = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 9, 31 + index)).toISOString().slice(0, 10);
    return { date, count: null };
  });
  const pending: ContactsHomeIndicators = {
    state: "unavailable", total: null, days, verifiedAt: null, timeZone: "Europe/Paris",
    sources: { game: "unavailable", manual: "unavailable", loyalty: "absent" },
  };
  const certified: ContactsHomeIndicators = {
    state: "partial", total: 41, verifiedAt: "2026-11-30T00:00:00.000Z", timeZone: "Europe/Paris",
    sources: { game: "complete", manual: "complete", loyalty: "absent" },
    days: days.map((day, index) => ({ ...day, count: index === 22 ? 0 : index === 27 ? 1 : null })),
  };
  const invalidated = await openRecordedContacts(page, pending);
  await expect(invalidated.getByRole("cell", { name: "Indisponible", exact: true })).toHaveCount(30);
  await expect(invalidated.getByRole("cell", { name: "0", exact: true })).toHaveCount(0);

  const started = performance.now();
  const renewed = await openRecordedContacts(page, certified);
  await expect(renewed.getByRole("row", { name: "27 nov. 1" })).toBeVisible();
  const replayToDomMs = Math.round(performance.now() - started);
  await expect(renewed.getByRole("cell", { name: "Indisponible", exact: true })).toHaveCount(28);
  await expect(renewed.getByRole("row", { name: "22 nov. 0" })).toBeVisible();
  await expect(page.getByTestId("dashboard-kpis").getByRole("link", { name: /41 Contacts Actuellement/ })).toBeVisible();
  await mkdir(info.outputDir, { recursive: true });
  const report = info.outputPath("r10-replay-to-dom.json");
  await writeFile(report, JSON.stringify({ replayToDomMs, source: "synthetic reader replay" }));
  await info.attach("r10-replay-to-dom", { path: report, contentType: "application/json" });
});

test("R10 rejoue les certificats journaliers SQL sur 7, 14 et 30 jours", async ({ page, context, baseURL }, info) => {
  const path = process.env.OKADO_R10_CERTIFIED_DAYS_FIXTURE;
  test.skip(!path, "Le résultat du harnais PGlite closed-days est requis");
  if (!path) throw new Error("Missing certified days fixture");
  await rejectAnalyticsForVisualTests(context, baseURL!);
  const raw = await readFile(path, "utf8");
  const fixture = JSON.parse(raw.replace(/^\uFEFF/, "")) as Record<"day7Series" | "day14Series" | "day31Series", ContactsHomeIndicators>;
  const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
  const number = new Intl.NumberFormat("fr-FR");
  const report = [];
  for (const [phase, result] of [["J+7", fixture.day7Series], ["J+14", fixture.day14Series], ["J+31", fixture.day31Series]] as const) {
    expect(result.days).toHaveLength(30);
    const chart = await openRecordedContacts(page, result);
    const table = chart.getByRole("table");
    for (const period of [7, 14, 30]) {
      await chart.getByLabel("Période d’analyse").selectOption(String(period));
      const days = result.days.slice(-period);
      const start = new Date(days[0].date + "T12:00:00Z");
      const end = new Date(days[days.length - 1].date + "T12:00:00Z");
      await expect(chart.getByText(date.formatRange(start, end) + " · Données par jour")).toBeVisible();
      await expect(table.getByRole("cell")).toHaveText(days.map(day => day.count === null ? "Indisponible" : number.format(day.count)));
      const unknown = days.filter(day => day.count === null).length;
      const zero = days.filter(day => day.count === 0).length;
      const newContacts = days.reduce((sum, day) => sum + (day.count ?? 0), 0);
      await expect(table.getByRole("cell", { name: "Indisponible", exact: true })).toHaveCount(unknown);
      await expect(table.getByRole("cell", { name: "0", exact: true })).toHaveCount(zero);
      await expect(chart.getByText(/Les jours indisponibles laissent une interruption/)).toHaveCount(unknown > 0 ? 1 : 0);
      report.push({ phase, period, known: period - unknown, zero, unknown, newContacts });
    }
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    if (phase === "J+7") {
      await chart.getByLabel("Période d’analyse").selectOption("7");
      await page.setViewportSize({ width: 390, height: 844 });
      await chart.screenshot({ path: info.outputPath("r10-jours-partiels-mobile.png"), animations: "disabled" });
      await assertNoPageOverflow(page);
      await page.setViewportSize({ width: 1280, height: 720 });
    }
    if (phase === "J+31") {
      expect(result.state).toBe("complete");
      await chart.getByText("Consulter les valeurs par jour").click();
      await chart.screenshot({ path: info.outputPath("r10-30-jours-certifies-ordinateur.png"), animations: "disabled" });
    }
  }
  await info.attach("r10-certificats-journaliers", {
    body: JSON.stringify(report, null, 2), contentType: "application/json",
  });
});

test("R10 nomme la série Jeux et CRM lorsque le total Fidélité ne peut pas être certifié", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  const path = process.env.OKADO_R10_STANDARD_DAYS_FIXTURE;
  const fixture: ContactsHomeIndicators = path ? JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/, "")) : {
    state: "partial", total: null, seriesScope: "standard",
    sources: { game: "complete", manual: "complete", loyalty: "unavailable" },
    verifiedAt: "2026-11-30T00:00:00.000Z", timeZone: "Europe/Paris",
    days: Array.from({ length: 30 }, (_, index) => ({
      date: new Date(Date.UTC(2026, 9, 31 + index)).toISOString().slice(0, 10),
      count: index === 22 ? null : index === 27 ? 2 : 0,
    })),
  };
  expect(fixture.seriesScope).toBe("standard");
  expect(fixture.total).toBeNull();
  expect(fixture.sources.loyalty).toBe("unavailable");
  const chart = await openRecordedContacts(page, fixture);
  await expect(chart.getByRole("columnheader", { name: "Jeux et ajouts manuels" })).toBeVisible();
  await expect(chart.getByRole("columnheader", { name: "Nouveaux contacts" })).toHaveCount(0);
  await expect(chart.getByRole("cell")).toHaveText(fixture.days.map(day => day.count === null ? "Indisponible" : String(day.count)));
  const contacts = page.getByTestId("dashboard-kpis");
  const standardLabel = fixture.standardTotal === undefined ? /Données partielles Contacts/
    : new Intl.NumberFormat("fr-FR").format(fixture.standardTotal) + " Contacts Jeux et ajouts manuels";
  await expect(contacts.getByRole("link", { name: standardLabel })).toHaveAttribute("href", "/contacts");
  await expect(contacts.getByRole("link", { name: /Contacts Actuellement/ })).toHaveCount(0);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await chart.getByLabel("Période d’analyse").selectOption("7");
  await chart.screenshot({ path: info.outputPath("r10-jeux-ajouts-manuels.png"), animations: "disabled" });
});

test("R10 actualise uniquement le stock Contacts et borne les nouvelles lectures", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  let reads = 0;
  page.on("request", request => {
    if (request.method() === "POST" && request.headers()["next-action"]) reads++;
  });
  const kpis = page.getByTestId("dashboard-kpis");
  const activity = page.getByRole("region", { name: "Activité récente" });
  await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-updating");
  await expect(kpis.getByRole("link", { name: /Mise à jour en cours Contacts/ })).toHaveAttribute("href", "/contacts");
  await expect(kpis.getByRole("link", { name: /326 Contacts/ })).toHaveCount(0);
  await activity.getByRole("button", { name: "Contacts", exact: true }).click();
  await activity.getByLabel("Période d’analyse").selectOption("30");
  await activity.getByText("Consulter les valeurs par jour").click();
  await expect(activity.getByRole("cell", { name: "0", exact: true }).first()).toBeVisible();
  await expect(activity.getByRole("cell", { name: "Indisponible", exact: true }).first()).toBeVisible();
  await expect(kpis.getByRole("link", { name: /0 Contacts Actuellement/ })).toBeVisible();
  await expect(kpis.getByRole("link", { name: /3 Jeux actifs/ })).toBeVisible();
  await expect(kpis.getByRole("link", { name: /84 Cartes de fidélité actives/ })).toBeVisible();
  await expect(activity.getByLabel("Période d’analyse")).toHaveValue("30");
  expect(reads).toBe(1);

  const readsBeforeStall = reads;
  await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-updating-stalled");
  await expect(kpis.getByRole("link", { name: /Mise à jour en cours Contacts/ })).toBeVisible();
  await kpis.screenshot({ path: info.outputPath("accueil-contacts-mise-a-jour.png"), animations: "disabled" });
  await activity.getByRole("button", { name: "Contacts", exact: true }).click();
  await activity.getByText("Consulter les valeurs par jour").click();
  const days = await activity.getByRole("cell").allTextContents();
  expect(days).toContain("0");
  expect(days).toContain("Indisponible");
  await expect(kpis.getByRole("link", { name: /Temporairement indisponible Contacts/ })).toBeVisible();
  expect(reads - readsBeforeStall).toBe(2);
  await expect(kpis.getByRole("link", { name: /Mise à jour en cours Contacts|0 Contacts|326 Contacts/ })).toHaveCount(0);
  await expect(activity.getByRole("cell")).toHaveText(days);
  await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-unavailable");
  await expect(kpis.getByRole("link", { name: /Données indisponibles Contacts/ })).toBeVisible();
  await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-absent");
  await expect(activity.getByRole("button", { name: "Contacts", exact: true })).toHaveCount(0);
  await expect(kpis.getByRole("link", { name: /Contacts/ })).toHaveCount(0);
  expect(reads).toBe(3);
});

test("R10 retire une série Contacts ouverte quand la preuve ou les droits sont fermés", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  for (const [profile, stockStillAllowed] of [["contacts-updating-denied", false], ["contacts-updating-proof-lost", true]] as const) {
    const hold = Promise.withResolvers<void>();
    const action = "**/dev/dashboard-activation-proof**";
    await page.route(action, async route => {
      if (route.request().method() === "POST") await hold.promise;
      await route.continue();
    });
    try {
      await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=" + profile);
      const activity = page.getByRole("region", { name: "Activité récente" });
      const kpis = page.getByTestId("dashboard-kpis");
      await activity.getByRole("button", { name: "Contacts", exact: true }).click();
      await activity.getByLabel("Période d’analyse").selectOption("30");
      await activity.getByText("Consulter les valeurs par jour").click();
      await expect(activity.getByRole("cell", { name: "0", exact: true }).first()).toBeVisible();
      await expect(activity.getByRole("cell", { name: "Indisponible", exact: true }).first()).toBeVisible();
      hold.resolve();
      await expect(activity.getByRole("button", { name: "Contacts", exact: true })).toHaveCount(0);
      await expect(activity.getByRole("columnheader", { name: "Nouveaux contacts" })).toHaveCount(0);
      await expect(activity.getByRole("heading", { name: "Scans et participations par jour" })).toBeVisible();
      await expect(activity.getByLabel("Période d’analyse")).toHaveValue("30");
      await expect(kpis.getByRole("link", { name: /3 Jeux actifs/ })).toBeVisible();
      await expect(kpis.getByRole("link", { name: /84 Cartes de fidélité actives/ })).toBeVisible();
      await expect(kpis.getByRole("link", { name: /0 Contacts Actuellement/ })).toHaveCount(stockStillAllowed ? 1 : 0);
      await expect(kpis.getByRole("link", { name: /Mise à jour en cours Contacts/ })).toHaveCount(0);
    } finally {
      hold.resolve();
      await page.unroute(action);
    }
  }
});

async function signalLocalContactsChange(page: Page, count = 1) {
  await page.evaluate(({ channelName, message, count }) => {
    const channel = new BroadcastChannel(channelName);
    for (let index = 0; index < count; index++) channel.postMessage(message);
    channel.close();
  }, { channelName: CONTACTS_STOCK_CHANGE_CHANNEL, message: CONTACTS_STOCK_CHANGE_MESSAGE, count });
}

test("R10 actualise un accueil ouvert et suspend les lectures de stock en arrière-plan", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  const arrivals = [];
  let reads = 0;
  let documents = 0;
  page.on("request", request => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    if (request.method() === "POST" && request.headers()["next-action"]) reads++;
  });
  const mutation = async (value: string) => context.addCookies([{ name: "okado_test_r10_stock", value, url: baseURL! }]);
  const visibility = async (state: DocumentVisibilityState) => page.evaluate(state => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
  const kpis = page.getByTestId("dashboard-kpis");
  const activity = page.getByRole("region", { name: "Activité récente" });
  const stock = (total: number) => kpis.getByRole("link", { name: total + " Contacts Actuellement" });
  await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-live");
  await expect(stock(326)).toBeVisible();
  await activity.getByRole("button", { name: "Contacts", exact: true }).click();
  await activity.getByLabel("Période d’analyse").selectOption("14");
  await activity.getByText("Consulter les valeurs par jour").click();
  const days = await activity.getByRole("cell").allTextContents();
  for (const [phase, total] of [["collected", 327], ["edited", 328]] as const) {
    const started = performance.now();
    const previousReads = reads;
    const hold = Promise.withResolvers<void>();
    const action = "**/dev/dashboard-activation-proof**";
    await page.route(action, async route => {
      if (route.request().method() === "POST") await hold.promise;
      await route.continue();
    });
    try {
      await mutation(phase);
      await signalLocalContactsChange(page, 3);
      await expect.poll(() => reads).toBe(previousReads + 1);
      await expect(stock(total - 1)).toBeVisible();
      await expect(kpis.getByRole("link", { name: /Mise à jour en cours Contacts/ })).toHaveCount(0);
      hold.resolve();
      await expect(stock(total)).toBeVisible();
    } finally {
      hold.resolve();
      await page.unroute(action);
    }
    expect(reads - previousReads).toBe(1);
    arrivals.push({ phase, elapsedMs: Math.round(performance.now() - started) });
  }
  await expect(activity.getByRole("cell")).toHaveText(days);

  await visibility("hidden");
  const hiddenReads = reads;
  await mutation("while-hidden");
  await signalLocalContactsChange(page);
  await new Promise(resolve => setTimeout(resolve, 900));
  expect(reads).toBe(hiddenReads);
  const resumed = performance.now();
  await visibility("visible");
  await expect(stock(329)).toBeVisible();
  arrivals.push({ phase: "visible", elapsedMs: Math.round(performance.now() - resumed) });
  await expect(activity.getByRole("cell")).toHaveText(days);
  await expect(activity.getByLabel("Période d’analyse")).toHaveValue("14");

  await mutation("standard-only");
  await signalLocalContactsChange(page);
  await expect(activity.getByRole("button", { name: "Contacts", exact: true })).toHaveCount(0);
  const standardStock = kpis.getByRole("link", { name: "324 Contacts Jeux et ajouts manuels" });
  await expect(standardStock).toBeVisible();
  await expect(stock(329)).toHaveCount(0);
  await mutation("wrong-site");
  await signalLocalContactsChange(page);
  await expect(standardStock).toHaveCount(0);
  await expect(activity.getByRole("button", { name: "Contacts", exact: true })).toHaveCount(0);
  const closedReads = reads;
  await visibility("hidden");
  await visibility("visible");
  expect(reads).toBe(closedReads);
  expect(documents).toBe(1);
  const report = info.outputPath("r10-live-ui-fixture.json");
  await writeFile(report, JSON.stringify(arrivals, null, 2));
  await info.attach("r10-live-fixture", { path: report, contentType: "application/json" });
});

test("R10 sur mobile borne les lectures périodiques et reprend après le retour de navigation", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Math.random = () => 0;
    document.hasFocus = () => true;
  });
  await page.clock.install();
  let reads = 0;
  let documents = 0;
  page.on("request", req => {
    if (req.method() === "POST" && req.headers()["next-action"]) reads++;
    if (req.isNavigationRequest() && req.frame() === page.mainFrame()) documents++;
  });
  await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-live");
  const main = page.getByTestId("dashboard-kpis");
  await expect(main.getByRole("link", { name: /326 Contacts Actuellement/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Contacts", exact: true })).toBeEnabled();
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1_000)));
  const first = reads;
  expect(first).toBeLessThanOrEqual(1);
  await page.clock.runFor(52_000);
  expect(reads).toBe(first);
  await page.clock.runFor(9_000);
  await expect.poll(() => reads).toBe(first + 1);
  await page.clock.runFor(55_000);
  expect(reads).toBe(first + 1);

  await page.clock.fastForward(6 * 60_000);
  expect(reads).toBe(first + 1);
  await context.addCookies([{ name: "okado_test_r10_stock", value: "edited", url: baseURL! }]);
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    window.dispatchEvent(new FocusEvent("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.clock.runFor(1_000);
  await expect(main.getByRole("link", { name: /328 Contacts Actuellement/ })).toBeVisible();
  expect(reads).toBe(first + 2);
  expect(documents).toBe(1);
  await assertNoPageOverflow(page);
});

test("R10 mesure le stock conditionnel du worker sur un accueil déjà ouvert", async ({ context, page, request, baseURL }, info) => {
  const origin = process.env.OKADO_R10_LIVE_TIMING_ENDPOINT;
  test.skip(!origin, "Le harnais local de stock conditionnel est requis");
  if (!origin || !/^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(origin)) throw new Error("Le harnais doit être local");
  await rejectAnalyticsForVisualTests(context, baseURL!);
  const baseline = await request.get(origin + "/home");
  expect(baseline.ok()).toBe(true);
  const initial = await baseline.json() as ContactsHomeIndicators;
  if (initial.total === null) throw new Error("Missing certified baseline");
  const now = () => performance.timeOrigin + performance.now();
  const kpis = page.getByTestId("dashboard-kpis");
  const stock = (total: number) => kpis.getByRole("link", { name: new Intl.NumberFormat("fr-FR").format(total) + " Contacts Actuellement" });
  let documents = 0;
  let reads = 0;
  page.on("request", req => {
    if (req.method() === "POST" && req.headers()["next-action"]) reads++;
    if (req.isNavigationRequest() && req.frame() === page.mainFrame()) documents++;
  });
  await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-live-worker");
  await expect(stock(initial.total)).toBeVisible();
  const activity = page.getByRole("region", { name: "Activité récente" });
  if (initial.days.some(day => day.count !== null)) {
    await activity.getByRole("button", { name: "Contacts", exact: true }).click();
    await activity.getByLabel("Période d’analyse").selectOption("30");
    await activity.getByText("Consulter les valeurs par jour").click();
    await expect(activity.getByRole("cell")).toHaveText(initial.days.map(day => day.count === null ? "Indisponible" : String(day.count)));
  }
  const collected = await request.post(origin + "/collect");
  expect(collected.status()).toBe(204);
  await signalLocalContactsChange(page);
  await expect(stock(initial.total + 1)).toBeVisible();
  const collectedInDom = now();
  const collectionTrace = await (await request.get(origin + "/snapshots")).json() as WorkerTrace;

  // A name edit can renew the certificate without changing the displayed number.
  const attestation = kpis.locator("[data-r10-stock-version]");
  const previous = await attestation.getAttribute("data-r10-stock-version");
  expect(previous).toBeTruthy();
  const edit = await request.post(origin + "/edit");
  expect(edit.status()).toBe(204);
  await signalLocalContactsChange(page);
  await expect.poll(async () => {
    const version = await attestation.getAttribute("data-r10-stock-version", { timeout: 500 }).catch(() => null);
    return Boolean(version && version !== previous);
  }).toBe(true);
  await expect(stock(initial.total + 1)).toBeVisible();
  const editAcknowledged = now();
  const editTrace = await (await request.get(origin + "/snapshots")).json() as WorkerTrace;
  expect(editTrace.afterCertification.total).toBe(initial.total + 1);

  const visible = async (state: DocumentVisibilityState) => page.evaluate(state => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
  await visible("hidden");
  const readsAtHide = reads;
  expect((await request.post(origin + "/manual")).status()).toBe(204);
  await signalLocalContactsChange(page);
  await new Promise(resolve => setTimeout(resolve, 900));
  expect(reads).toBe(readsAtHide);
  const resumed = now();
  await visible("visible");
  await expect(stock(initial.total + 2)).toBeVisible();
  const focusToDomMs = Math.round(now() - resumed);

  try {
    const revoked = await request.post(origin + "/revoke");
    expect(revoked.ok()).toBe(true);
    const revokedAt = now();
    await visible("hidden");
    await visible("visible");
    await expect(stock(initial.total + 2)).toHaveCount(0);
    await expect(activity.getByRole("button", { name: "Contacts", exact: true })).toHaveCount(0);
    expect(documents).toBe(1);
    const report = info.outputPath("r10-live-worker-to-dom.json");
    await writeFile(report, JSON.stringify({
      collectionToDomMs: Math.round(collectedInDom - collectionTrace.committed),
      editToConfirmedDomMs: Math.round(editAcknowledged - editTrace.committed),
      focusToDomMs,
      hiddenReads: 0,
      revokedToHiddenMs: Math.round(now() - revokedAt),
      documents,
    }, null, 2));
    await info.attach("r10-live-worker", { path: report, contentType: "application/json" });
  } finally {
    expect((await request.post(origin + "/restore")).ok()).toBe(true);
  }
});

type WorkerTrace = {
  phase: string;
  requestStarted: number;
  committed: number;
  wakeFinished: number;
  certificateRead: number;
  simulatedMaintenanceWaitMs: number;
  before: ContactsHomeIndicators;
  beforeWake: ContactsHomeIndicators;
  afterWake: ContactsHomeIndicators;
  afterPendingBatch?: ContactsHomeIndicators;
  afterCertification: ContactsHomeIndicators;
};

test("R10 mesure le chemin du worker synthétique jusqu’au graphique", async ({ page, context, baseURL, request }, info) => {
  const origin = process.env.OKADO_R10_TIMING_ENDPOINT;
  test.skip(!origin, "Le harnais PGlite synthétique est requis");
  if (!origin || !/^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(origin)) throw Error("Le harnais doit être local");
  await rejectAnalyticsForVisualTests(context, baseURL!);
  const snapshots = async () => {
    const response = await request.get(origin + "/snapshots");
    expect(response.ok()).toBe(true);
    return await response.json() as Partial<WorkerTrace>;
  };
  const domValue = (count: number | null) => count === null ? "Indisponible" : new Intl.NumberFormat("fr-FR").format(count);
  const initial = await snapshots();
  const baseline = initial.afterCertification ?? initial.before;
  if (baseline) await openRecordedContacts(page, baseline);
  const report = [];
  const scenarios = [["jour-courant", "/collect", 1], ["jour-clos", "/collect?day=closed", 1], ["deux-lots", "/collect?batch=21", 21]] as const;
  for (const [scenario, path, size] of scenarios) {
    const previous = (await snapshots()).requestStarted ?? 0;
    const collection = await request.post(origin + path);
    expect(collection.status()).toBe(204);
    let latest: Partial<WorkerTrace> = {};
    await expect.poll(async () => {
      latest = await snapshots();
      return latest.phase === "done" && (latest.requestStarted ?? 0) > previous;
    }, { intervals: [20, 40, 100], timeout: 15_000 }).toBe(true);
    const trace = latest as WorkerTrace;
    expect(trace.beforeWake.total).toBeNull();
    expect(trace.afterCertification.total).toBe((trace.before.total ?? 0) + size);
    expect(trace.afterCertification.days).toHaveLength(30);
    expect(trace.committed).toBeLessThanOrEqual(trace.wakeFinished);
    expect(trace.wakeFinished).toBeLessThanOrEqual(trace.certificateRead);

    const graph = await openRecordedContacts(page, trace.afterCertification);
    await expect(graph.getByRole("table").getByRole("cell"))
      .toHaveText(trace.afterCertification.days.map(day => domValue(day.count)));
    if (trace.afterCertification.total === null) throw new Error("Certified stock is missing");
    const total = new Intl.NumberFormat("fr-FR").format(trace.afterCertification.total);
    const updatedStock = page.getByTestId("dashboard-kpis").getByRole("link", { name: total + " Contacts Actuellement" });
    await expect(updatedStock).toBeVisible();
    const rendered = performance.timeOrigin + performance.now();
    if (scenario === "deux-lots") {
      const pending = trace.afterPendingBatch;
      if (!pending) throw new Error("Missing snapshot between projection batches");
      expect(pending.total).toBeNull();
      expect(pending.totalStatus).toBe("updating");
      const pendingChart = await openRecordedContacts(page, pending);
      await expect(updatedStock).toHaveCount(0);
      await expect(page.getByTestId("dashboard-kpis").getByRole("link", { name: /Mise à jour en cours Contacts/ })).toBeVisible();
      await expect(pendingChart.getByRole("cell")).toHaveText(pending.days.map(day => domValue(day.count)));
    }
    const before = trace.before.days.at(-1);
    const after = trace.afterCertification.days.at(-1);
    expect(after?.date).toBe(before?.date);
    if (scenario === "jour-courant") expect(trace.afterCertification.days).toEqual(trace.before.days);
    else if (scenario === "jour-clos" && before?.count != null && after?.count != null) expect(after.count).toBe(before.count + 1);
    report.push({
      scenario, simulatedMaintenanceWaitMs: trace.simulatedMaintenanceWaitMs,
      certifiedTotal: trace.afterCertification.total, pendingStockObserved: trace.afterPendingBatch?.totalStatus === "updating",
      collectionToWakeMs: Math.round(trace.wakeFinished - trace.committed),
      collectionToCertificateMs: Math.round(trace.certificateRead - trace.committed),
      certificateToDomMs: Math.round(rendered - trace.certificateRead),
      collectionToDomMs: Math.round(rendered - trace.committed),
      dayCount: after?.count ?? null,
    });
  }
  await mkdir(info.outputDir, { recursive: true });
  const path = info.outputPath("r10-worker-to-dom.json");
  await writeFile(path, JSON.stringify(report, null, 2));
  await info.attach("r10-worker-to-dom", { path, contentType: "application/json" });
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
  const desktop = viewport.width === 1280;
  test(desktop ? "@visual-1280 accueil Contacts standard, périmètre et couverture" : "accueil Contacts standard sur mobile", async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.setViewportSize(viewport);
    await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-standard-games");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const kpis = page.getByTestId("dashboard-kpis");
    await expect(kpis.getByRole("link", { name: /0 Contacts Jeux/ })).toHaveAttribute("href", "/contacts");
    await expect(page.getByRole("link", { name: "Consulter les contacts" })).toHaveAttribute("href", "/contacts");
    await expect(kpis.getByRole("link", { name: /3 Jeux actifs/ })).toBeVisible();
    await expect(kpis.getByRole("link", { name: /Cartes de fidélité actives/ })).toHaveCount(0);

    const activity = page.getByRole("region", { name: "Activité récente" });
    await activity.getByRole("button", { name: "Contacts", exact: true }).click();
    await expect(activity.getByText("Données partielles.", { exact: false })).toBeVisible();
    await expect(activity.getByText(/Premières collectes des contacts visibles/)).toBeVisible();
    if (desktop) await captureVisualAt1280(page, info, "r10-contacts-standard-jeux");
    else await page.screenshot({ path: info.outputPath("r10-contacts-standard-mobile.png"), animations: "disabled" });

    await activity.getByText("Consulter les valeurs par jour").click();
    const table = activity.getByRole("table");
    await expect(table.getByRole("columnheader", { name: "Jeux", exact: true })).toBeVisible();
    await expect(table.getByRole("cell", { name: "Indisponible", exact: true })).toHaveCount(2);
    await expect(table.getByRole("cell", { name: "0", exact: true })).toHaveCount(5);
    await activity.getByLabel("Période d’analyse").selectOption("30");
    await expect(table.getByRole("cell", { name: "Indisponible", exact: true })).toHaveCount(25);
    await expect(table.getByRole("cell", { name: "0", exact: true })).toHaveCount(5);
    await expect(kpis.getByRole("link", { name: /0 Contacts Jeux/ })).toBeVisible();
    await assertNoPageOverflow(page);

    await page.goto("/dev/dashboard-activation-proof?scenario=regular&home=contacts-standard-games-and-manual");
    await expect(kpis.getByRole("link", { name: /326 Contacts Jeux et ajouts manuels/ })).toBeVisible();
    await activity.getByRole("button", { name: "Contacts", exact: true }).click();
    await activity.getByText("Consulter les valeurs par jour").click();
    await expect(table.getByRole("columnheader", { name: "Jeux et ajouts manuels", exact: true })).toBeVisible();
    await expect(table.getByRole("cell", { name: "4", exact: true })).toBeVisible();
    await assertNoPageOverflow(page);
  });
}
