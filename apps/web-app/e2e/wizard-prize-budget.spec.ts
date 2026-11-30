import { expect, test, type Page } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import { selectWizardStep } from "./helpers/wizard-step";

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  await page.route("**/api/**", (route) => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
});
async function open(page: Page, width = 1280, mode = "wizard-responsive-edit", template = "classic") {
  await page.setViewportSize({ width, height: 720 });
  await page.goto(`/dev/template-rendering-proof?mode=${mode}&template=${template}`);
  await selectWizardStep(page, 3);
}
async function removeFirst(page: Page) {
  await page.getByRole("button", { name: "Supprimer -10% PROCHAINE VISITE", exact: true }).click();
  await page.getByRole("dialog", { name: "Supprimer ce lot ?", exact: true }).getByRole("button", { name: "Supprimer le lot", exact: true }).click();
}
async function add(page: Page, label: string, probability: string, cost?: string) {
  await page.getByRole("button", { name: "Créer un lot", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Créer un lot", exact: true });
  await editor.getByLabel(/Nom du lot/).fill(label);
  await editor.getByLabel(/Chance de gain/).fill(probability);
  if (cost !== undefined) await editor.getByLabel(/^Coût unitaire estimé/).fill(cost);
  await editor.getByRole("button", { name: "Ajouter le lot", exact: true }).click();
}

test("issue 885 : état vide sans débordement sur les largeurs de référence", async ({ page }, info) => {
  await open(page);
  await removeFirst(page);
  const viewports = [
    [320, 568], [360, 800], [390, 844], [414, 844], [740, 390],
    [768, 900], [1024, 768], [1280, 600], [1280, 720], [1440, 900],
  ] as const;

  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    const wizardWidth = await page.locator(".okado-wizard").evaluate(node => node.getBoundingClientRect().width);
    const expectedLayout = wizardWidth >= 1200 ? "wide" : wizardWidth >= 900 ? "compact" : "narrow";
    await expect(page.locator(".okado-wizard")).toHaveAttribute("data-layout", expectedLayout);
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      const main = document.querySelector<HTMLElement>(".okado-workspace-shell main");
      if (main) main.scrollTop = 0;
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await assertNoPageOverflow(page);
    const emptyState = page.getByTestId("wizard-prize-empty-state");
    await expect(emptyState).toBeVisible();
    await expect(emptyState.getByRole("button", { name: "Trouver des idées de lots", exact: true })).toBeVisible();
    await expect(emptyState.getByRole("button", { name: "Créer un lot", exact: true })).toBeVisible();
    if ([[320, 568], [390, 844], [740, 390], [1280, 720], [1440, 900]].some(([w, h]) => w === width && h === height)) {
      const path = info.outputPath(`etat-vide-${width}x${height}.png`);
      await page.screenshot({ path, animations: "disabled" });
      await info.attach(`État vide — ${width}×${height}`, { path, contentType: "image/png" });
      if (width === 390 || width === 1280) {
        const metrics = await page.evaluate(() => {
          const main = document.querySelector<HTMLElement>(".okado-workspace-shell main");
          const state = document.querySelector<HTMLElement>("[data-testid='wizard-prize-empty-state']");
          return { documentHeight: document.documentElement.scrollHeight, mainHeight: main?.scrollHeight, stateHeight: state?.getBoundingClientRect().height };
        });
        console.info(`Issue 885 layout ${width}×${height}:`, metrics);
      }
    }
  }
});

test("issue 885 : répartition à 100 % et jeu 100 % gagnant restent lisibles", async ({ page }, info) => {
  await open(page);
  const table = page.getByTestId("wizard-prize-table");
  await table.getByRole("spinbutton").first().fill("100");
  await expect(page.getByTestId("wizard-prize-distribution")).toHaveAttribute("aria-label", /100 % de chances de gagner/);
  await table.scrollIntoViewIfNeeded();
  await captureVisualAt1280(page, info, "repartition-100-pour-cent", 720);

  const rules = page.getByTestId("wizard-prize-rules");
  const guaranteed = rules.getByRole("checkbox", { name: "Jeu 100 % gagnant", exact: true });
  await guaranteed.check();
  await expect(guaranteed).toBeChecked();
  await rules.scrollIntoViewIfNeeded();
  await captureVisualAt1280(page, info, "jeu-100-pour-cent-gagnant", 720);
});

test("@visual-1280 coûts conservés et budget masqué dans le wizard", async ({ page }, info) => {
  const writes: Array<{ prizes: Array<{ label: string; estimatedUnitCost: number; estimatedUnitCostKnown?: boolean }> }> = [];
  await page.route("**/api/campaigns/setup", route => { writes.push(route.request().postDataJSON()); return route.fulfill({ json: { campaign: { id: "template-proof-campaign" } } }); });
  await open(page); await removeFirst(page);
  await add(page, "RITUEL", "3", "20");
  await add(page, "MASQUE", "17");
  await expect(page.getByTestId("wizard-prize-budget")).toHaveCount(0);
  await page.getByTestId("wizard-prize-table").scrollIntoViewIfNeeded();
  await captureVisualAt1280(page, info, "composition-plusieurs-lots", 720);
  await page.getByRole("button", { name: "Créer un lot", exact: true }).click();
  const create = page.getByRole("dialog", { name: "Créer un lot", exact: true });
  await captureVisualAt1280(page, info, "editeur-lot-creation", 720);
  await create.getByRole("button", { name: "Annuler", exact: true }).click();
  await page.getByRole("button", { name: "Modifier MASQUE", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Modifier le lot", exact: true });
  await captureVisualAt1280(page, info, "editeur-lot-modification", 720);
  await expect(editor.getByLabel(/^Coût unitaire estimé/)).toHaveValue("");
  await editor.getByLabel(/^Coût unitaire estimé/).fill("0");
  await editor.getByRole("button", { name: "Enregistrer le lot", exact: true }).click();
  await page.getByTestId("wizard-prize-rules").scrollIntoViewIfNeeded();
  await captureVisualAt1280(page, info, "regles-sans-budget", 720);
  await page.getByTestId("wizard-footer").getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].prizes.find(item => item.label === "RITUEL")).toMatchObject({ estimatedUnitCost: 20, estimatedUnitCostKnown: true });
  expect(writes[0].prizes.find(item => item.label === "MASQUE")).toMatchObject({ estimatedUnitCost: 0, estimatedUnitCostKnown: true });
});

test("issue 885 : état vide compact, bibliothèque conservée et catalogue chargé à la demande", async ({ page }) => {
  await open(page); await removeFirst(page);
  const catalogRequests: string[] = [];
  page.on("request", request => {
    if (request.url().includes("/api/prize-suggestions?")) catalogRequests.push(request.url());
  });
  await expect(page.getByRole("heading", { name: "Que souhaitez-vous faire gagner ?", exact: true })).toBeVisible();
  await expect(page.getByText("Découvrez des idées de cadeaux adaptées à votre activité ou créez vos propres lots.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Choisissez votre point de départ", exact: true })).toHaveCount(0);
  await expect(page.getByTestId("wizard-starter-compositions")).toHaveCount(0);
  await expect(page.getByTestId("wizard-prize-distribution")).toHaveCount(0);
  await expect(page.getByTestId("wizard-losing-probability")).toHaveCount(0);
  await expect(page.getByTestId("wizard-losing-probability-segment")).toHaveCount(0);
  await expect(page.getByRole("alert").filter({ hasText: "Vérifiez la dotation avant de continuer" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Trouver des idées de lots", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Créer un lot", exact: true })).toHaveCount(1);
  expect(catalogRequests).toHaveLength(0);

  const catalogRequest = page.waitForRequest(request => request.url().includes("/api/prize-suggestions?"));
  await page.getByRole("button", { name: "Trouver des idées de lots", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Ajouter des lots", exact: true });
  await expect(dialog.getByRole("tab", { name: "Suggestions", exact: true })).toHaveAttribute("aria-selected", "true");
  await catalogRequest;
  await expect.poll(() => catalogRequests.length).toBe(1);
  for (const tab of ["Mes lots", "Compositions"]) {
    await dialog.getByRole("tab", { name: tab, exact: true }).click();
    await expect(dialog.getByRole("tab", { name: tab, exact: true })).toHaveAttribute("aria-selected", "true");
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Trouver des idées de lots", exact: true }).click();
  const reopenedLibrary = page.getByRole("dialog", { name: "Ajouter des lots", exact: true });
  await expect(reopenedLibrary).toBeVisible();
  await expect.poll(() => catalogRequests.length).toBe(1);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("wizard-prize-row")).toHaveCount(0);
  await page.getByRole("button", { name: "Créer un lot", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Créer un lot", exact: true })).toBeVisible();
});

test("issue 885 : une tentative de publication affiche la validation, le brouillon vide reste sauvegardable", async ({ page }) => {
  const writes: Array<{ isActive: boolean; prizes: unknown[] }> = [];
  await page.route("**/api/campaigns/setup", route => {
    writes.push(route.request().postDataJSON());
    return route.fulfill({ json: { campaign: { id: "template-proof-campaign" } } });
  });
  await open(page); await removeFirst(page);
  await page.getByTestId("wizard-footer").getByRole("button", { name: "Continuer", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Vérifiez la dotation avant de continuer" })).toHaveCount(0);
  await page.getByTestId("wizard-save-toolbar").getByRole("button", { name: "Publier", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Vérifiez la dotation avant de continuer" })).toBeVisible();
  expect(writes).toHaveLength(0);
  await page.getByTestId("wizard-footer").getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0]).toMatchObject({ isActive: false, prizes: [] });
});

test("@visual-1280 phase 5 : paramètres explicites, limites et sauvegarde sans correction silencieuse", async ({ page }, info) => {
  const writes: Array<{ rewardRules: { availabilityDurationDays: number; participationIntervalDays: number } }> = [];
  await page.route("**/api/campaigns/setup", (route) => { writes.push(route.request().postDataJSON()); return route.fulfill({ json: { campaign: { id: "template-proof-campaign" } } }); });
  await open(page);
  const rules = page.getByTestId("wizard-prize-rules");
  await expect(rules).toHaveAttribute("open", "");
  await rules.getByLabel("Durée de validité du gain (jours)", { exact: false }).fill("366");
  await rules.getByLabel("Délai minimum entre deux participations (jours)", { exact: false }).fill("0");
  await expect(rules.locator('[aria-invalid="true"]')).toHaveCount(2);
  await rules.getByLabel("Durée de validité du gain (jours)", { exact: false }).evaluate((element) => element.scrollIntoView({ block: "center" }));
  await captureVisualAt1280(page, info, "regles-invalides", 600);
  await page.getByTestId("wizard-footer").getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
  expect(writes).toHaveLength(0);
  await rules.getByLabel("Durée de validité du gain (jours)", { exact: false }).fill("30");
  await rules.getByLabel("Délai minimum entre deux participations (jours)", { exact: false }).fill("2");
  await expect(rules.locator('[aria-invalid="true"]')).toHaveCount(0);
  await rules.locator("summary").click();
  await expect(rules.locator("summary")).toContainText("Valable 30 jours");
  await expect(rules.locator("summary")).toContainText("tous les 2 jours");
  await page.getByTestId("wizard-footer").getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].rewardRules).toMatchObject({ availabilityDurationDays: 30, participationIntervalDays: 2 });
});

for (const width of [320, 390]) test(`coûts modifiables sans budget sur mobile ${width}`, async ({ page }, info) => {
  await open(page, width);
  await expect(page.getByTestId("wizard-prize-budget")).toHaveCount(0);
  await page.getByTestId("wizard-prize-row").first().getByRole("button", { name: /^Modifier/ }).click();
  const editor = page.getByRole("dialog", { name: "Modifier le lot", exact: true });
  await editor.getByLabel(/^Coût unitaire estimé/).fill("1");
  await expect(editor.getByRole("button", { name: "Enregistrer le lot", exact: true })).toBeInViewport();
  await editor.getByRole("button", { name: "Enregistrer le lot", exact: true }).click();
  await page.getByTestId("wizard-prize-rules").scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath(`regles-mobile-${width}.png`), animations: "disabled" });
  await assertNoPageOverflow(page);
});

for (const template of ["classic", "scratch-nude-classic"]) test(`phase 5 : jeu publié ${template}, règles et valeurs conservées`, async ({ page }) => {
  const writes: Array<{ isActive: boolean; gameType: string; prizes: Array<{ probability: number; totalQuantity: null; estimatedUnitCostKnown?: boolean }> }> = [];
  await page.route("**/api/campaigns/setup", (route) => { writes.push(route.request().postDataJSON()); return route.fulfill({ json: { campaign: { id: "template-proof-campaign" } } }); });
  await open(page, 1280, "wizard-responsive-edit-published", template);
  await page.getByTestId("wizard-footer").getByRole("button", { name: "Enregistrer les modifications", exact: true }).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0]).toMatchObject({ isActive: true, gameType: template.includes("scratch") ? "scratch" : "wheel" });
  expect(writes[0].prizes[0]).toMatchObject({ probability: 50, totalQuantity: null, estimatedUnitCostKnown: false });
});

test("@visual-1280 phase 5 : coût inconnu préservé dans l’éditeur classique", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dev/template-rendering-proof?mode=editor-prize-budget&template=classic");
  const cost = page.getByLabel("Coût unitaire", { exact: true });
  await expect(cost).toHaveValue("");
  await cost.fill("0");
  await expect(cost).toHaveValue("0");
  await cost.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await captureVisualAt1280(page, info, "cout-classique-zero", 720);
  await cost.fill("");
  await expect(cost).toHaveValue("");
  await assertNoPageOverflow(page);
});
