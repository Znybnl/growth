import { expect, test, type Page } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import beauty from "../src/lib/beauty-catalog-466.fixture.json";
import additions from "../src/lib/prize-catalog-623.fixture.json";

const suggestions = [...beauty, ...additions].map(item => ({
  ...item,
  industrySubsector: item.industrySubsector ?? undefined,
  isActive: true,
}));

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
  await page.route("**/api/prize-suggestions?**", route => route.fulfill({ json: { suggestions } }));
});

async function start(page: Page, admin = false, scratch = false, business = "beauty") {
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-create" + (admin ? "-admin" : "") + "&business=" + business);
  if (scratch) await page.getByRole("button", { name: /Ticket à gratter/ }).click();
  const next = page.getByTestId("wizard-footer").getByRole("button", { name: "Continuer", exact: true });
  await next.click();
  await page.getByPlaceholder("Ex. La roue gourmande de juin").fill("Jeu de test composition");
  await next.click();
  await next.click();
  await expect(page.getByTestId("wizard-prizes-step")).toBeVisible();
}

async function openLibrary(page: Page, tab: "Suggestions" | "Mes lots" | "Compositions" = "Suggestions") {
  await page.getByRole("button", { name: "Trouver des idées de lots", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Ajouter des lots", exact: true });
  await expect(dialog).toBeVisible();
  if (tab !== "Suggestions") await dialog.getByRole("tab", { name: tab, exact: true }).click();
  return dialog;
}

for (const config of [
  { width: 1280, height: 720, admin: false, scratch: false },
  { width: 1280, height: 600, admin: true, scratch: true },
  { width: 390, height: 740, admin: false, scratch: true },
  { width: 320, height: 740, admin: false, scratch: false },
]) {
  test("@visual-1280 issue 885 : état vide et recettes dans la bibliothèque " + JSON.stringify(config), async ({ page }, info) => {
    await page.setViewportSize(config);
    const writes: Array<{ prizes: Array<Record<string, unknown>> }> = [];
    await page.route("**/campaigns/setup", route => {
      writes.push(route.request().postDataJSON());
      return route.fulfill({ json: { campaign: { id: "test" } } });
    });
    await page.route("**/locations/*/campaigns/setup", route => {
      writes.push(route.request().postDataJSON());
      return route.fulfill({ json: { campaign: { id: "test" } } });
    });
    const catalogRequests: string[] = [];
    page.on("request", request => {
      if (request.url().includes("/api/prize-suggestions?")) catalogRequests.push(request.url());
    });
    await start(page, config.admin, config.scratch);
    await expect(page.getByRole("heading", { name: "Que souhaitez-vous faire gagner ?", exact: true })).toBeVisible();
    await expect(page.getByTestId("wizard-prize-empty-state")).toBeVisible();
    await expect(page.getByTestId("wizard-starter-compositions")).toHaveCount(0);
    await expect(page.getByTestId("wizard-prize-distribution")).toHaveCount(0);
    await expect(page.getByTestId("wizard-losing-probability")).toHaveCount(0);
    await expect(page.getByTestId("wizard-prize-row")).toHaveCount(0);
    await expect(page.getByText("-10% PROCHAINE VISITE", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Trouver des idées de lots", exact: true })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Créer un lot", exact: true })).toHaveCount(1);
    expect(catalogRequests).toHaveLength(0);
    expect(writes).toHaveLength(0);
    if (config.width === 1280) await captureVisualAt1280(page, info, "etat-vide", config.height);
    else {
      await assertNoPageOverflow(page);
      await page.screenshot({ path: info.outputPath("etat-vide-mobile.png"), animations: "disabled" });
    }

    const dialog = await openLibrary(page, "Compositions");
    await expect.poll(() => catalogRequests.length).toBe(1);
    await expect(dialog.getByTestId("wizard-composition-card")).toHaveCount(3);
    await expect(dialog.getByText("Recommandé", { exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Voir la composition : Équilibré", exact: true }).click();
    await expect(dialog.getByRole("list", { name: "Lots de la composition" }).getByRole("listitem")).toHaveCount(3);
    await expect(dialog.getByText("Achat requis pour utiliser ce gain", { exact: true })).toHaveCount(1);
    await expect(dialog.getByText("Conditions d’utilisation proposées", { exact: true })).toHaveCount(3);
    if (config.width === 1280) await captureVisualAt1280(page, info, "detail-conditions", config.height);
    else {
      await assertNoPageOverflow(page);
      await page.screenshot({ path: info.outputPath("detail-conditions-mobile.png"), animations: "disabled" });
    }
    await expect(page.getByTestId("wizard-prize-row")).toHaveCount(0);
    await dialog.getByRole("button", { name: "Utiliser cette composition", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("wizard-prize-row")).toHaveCount(3);
    await page.getByTestId("wizard-footer").getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
    await expect.poll(() => writes.length).toBe(1);
    expect(writes[0].prizes.map(prize => prize.probability)).toEqual([35, 25, 10]);
    expect(writes[0].prizes[1].purchaseRequired).toBe(true);
    expect(writes[0].prizes.every(prize => prize.label !== "PERDU" && prize.usageConditions)).toBe(true);
    await assertNoPageOverflow(page);
  });
}

test("catalogue en erreur puis vide : aucun chargement avant ouverture, réessai et création manuelle", async ({ page }) => {
  let fail = true;
  await page.route("**/api/prize-suggestions?**", route => route.fulfill(fail ? { status: 503, json: {} } : { json: { suggestions: [] } }));
  const catalogRequests: string[] = [];
  page.on("request", request => {
    if (request.url().includes("/api/prize-suggestions?")) catalogRequests.push(request.url());
  });
  await start(page);
  expect(catalogRequests).toHaveLength(0);
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Vérifiez la dotation avant de continuer" })).toHaveCount(0);
  const dialog = await openLibrary(page);
  await expect(dialog.getByRole("alert")).toContainText("Impossible de charger");
  expect(catalogRequests).toHaveLength(1);
  fail = false;
  await dialog.getByRole("button", { name: "Réessayer", exact: true }).click();
  await expect(dialog.getByTestId("wizard-prize-suggestion-card")).toHaveCount(0);
  await dialog.getByRole("tab", { name: "Compositions", exact: true }).click();
  await expect(dialog.getByText(/Aucune composition disponible/)).toBeVisible();
  await expect(page.getByTestId("wizard-prize-row")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Créer un lot", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Créer un lot", exact: true })).toBeVisible();
});

test("suggestion isolée : catégories de la bibliothèque et création manuelle restent accessibles", async ({ page }) => {
  await page.route("**/api/prize-suggestions?**", route => route.fulfill({ json: { suggestions: [suggestions[0]] } }));
  await start(page);
  const dialog = await openLibrary(page);
  await expect(dialog.getByTestId("wizard-prize-suggestion-card")).toHaveCount(1);
  await expect(dialog).toContainText(suggestions[0].label);
  await dialog.getByRole("tab", { name: "Compositions", exact: true }).click();
  await expect(dialog.getByText(/Aucune composition disponible/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Créer un lot", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Créer un lot", exact: true })).toBeVisible();
});

for (const invalid of [{ suggestions: {} }, { suggestions: [null] }]) {
  test("catalogue malformé récupérable : " + JSON.stringify(invalid), async ({ page }) => {
    let broken = true;
    await page.route("**/api/prize-suggestions?**", route => route.fulfill({ json: broken ? invalid : { suggestions } }));
    await start(page);
    const dialog = await openLibrary(page);
    await expect(dialog.getByRole("alert")).toContainText("Impossible de charger");
    await expect(page.getByTestId("wizard-prize-row")).toHaveCount(0);
    broken = false;
    await dialog.getByRole("button", { name: "Réessayer", exact: true }).click();
    await dialog.getByRole("tab", { name: "Compositions", exact: true }).click();
    await expect(dialog.getByTestId("wizard-composition-card")).toHaveCount(3);
    await expect(page.getByTestId("wizard-prize-row")).toHaveCount(0);
  });
}

test("restaurant : la recette de la bibliothèque conserve ses conditions et l’achat requis", async ({ page }) => {
  await start(page, false, false, "restaurant");
  const dialog = await openLibrary(page, "Compositions");
  await dialog.getByRole("button", { name: "Voir la composition : Équilibré", exact: true }).click();
  await expect(dialog.getByRole("list", { name: "Lots de la composition" })).toContainText("BOISSON OFFERTE");
  await expect(dialog).toContainText("commande payante");
  await dialog.getByRole("button", { name: "Utiliser cette composition", exact: true }).click();
  await page.getByRole("button", { name: "Modifier GOURMANDISE OFFERTE", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Modifier le lot", exact: true });
  await expect(editor.getByRole("checkbox", { name: /Un achat est nécessaire/ })).toBeChecked();
  await expect(editor.getByLabel("Conditions d’utilisation")).toHaveValue(/commande payante/);
});
