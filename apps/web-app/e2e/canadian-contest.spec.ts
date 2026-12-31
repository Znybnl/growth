import { expect, test } from "@playwright/test";
import { selectWizardStep } from "./helpers/wizard-step";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test.setTimeout(90_000);

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({
    json: { campaign: { id: "fixture-saved", actions: [] }, suggestions: [], items: [], assets: {} },
  }));
});

test("règlement et avis du jeu canadien, règlement historique hors Canada @visual-1280", async ({ page }, info) => {
  await page.goto("/campaign/dev-cookie-proof?canada=1");
  await page.getByRole("button", { name: "Règlement", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Commerce fictif");
  await expect(dialog).toContainText("Montréal, Canada");
  await expect(dialog).toContainText(/29 décembre 2026.*10 h 15/);
  await expect(dialog).toContainText("Le jeu est disponible jusqu’à sa désactivation par le commerçant.");
  await expect(dialog).toContainText(/Mise en jeu : 10.*Disponibles : 7.*29,50/);
  await expect(dialog).toContainText("Présentez le QR code de retrait au commerçant");
  await expect(dialog).not.toContainText(/jours pour.*retir|valable pendant|période de retrait/i);
  await captureVisualAt1280(page, info, "reglement-canada");
  await captureVisualAt1280(page, info, "reglement-canada", 600);

  await page.setViewportSize({ width: 390, height: 844 });
  await dialog.getByText("Valeur approximative", { exact: false }).scrollIntoViewIfNeeded();
  await expect(dialog.getByText("Valeur approximative", { exact: false })).toBeInViewport();
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("reglement-canada-mobile.png") });
  await dialog.getByRole("button", { name: "Fermer", exact: true }).click();
  await page.getByRole("button", { name: "JOUER", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Confidentialité" })).toHaveAttribute("href", /#canada$/);
  await expect(page.getByRole("dialog").getByRole("link", { name: /Exercer vos droits/ })).toHaveAttribute("href", "mailto:jeu@example.test");
  await expect(page.getByRole("dialog")).toContainText("enregistrer votre participation");
  const optIn = page.getByRole("dialog").getByRole("checkbox", { name: /actualités et offres.*facultatif/ });
  await expect(optIn).toBeVisible();
  await expect(optIn).not.toBeChecked();
  await page.screenshot({ path: info.outputPath("avis-canada-mobile.png") });
  const continueButton = page.getByRole("button", { name: "Continuer vers le jeu", exact: true });
  await continueButton.scrollIntoViewIfNeeded();
  await expect(continueButton).toBeInViewport();

  await page.route("**/api/public/draw/session", route => route.fulfill({
    status: 201,
    json: {
      session: { id: "canadian-session", prizeId: "fixture-prize", status: "pending" },
      prize: { id: "fixture-prize", label: "Lot fictif" },
    },
  }));
  await page.goto("/campaign/dev-cookie-proof?canada=1&afterGain=1");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "JOUER", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("vous envoyer et vous remettre votre gain", { timeout: 15_000 });
  await expect(optIn).toBeVisible();
  await expect(optIn).not.toBeChecked();
  await page.screenshot({ path: info.outputPath("avis-canada-apres-gain-mobile.png") });
  const receiveButton = page.getByRole("button", { name: "Recevoir mon gain", exact: true });
  await receiveButton.scrollIntoViewIfNeeded();
  await expect(receiveButton).toBeInViewport();

  await page.goto("/campaign/dev-cookie-proof?capture=1");
  await page.getByRole("button", { name: "Règlement", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Préambule et définitions" })).toBeVisible();
  await expect(page.getByText("Montréal, Canada")).toHaveCount(0);
  await page.getByRole("dialog").getByRole("button", { name: "Fermer", exact: true }).click();
  await page.getByRole("button", { name: "JOUER", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("checkbox")).toBeVisible();
});

test("Canada détecté par le fuseau et règlement prérempli dans le Wizard @visual-1280", async ({ page }, info) => {
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&business=beauty&canada=zone");
  await selectWizardStep(page, 3);
  await expect(page.getByLabel("Ce jeu est destiné au Canada")).toHaveCount(0);
  const contactEmail = page.getByRole("textbox", { name: "Courriel public de l’établissement" });
  await expect(contactEmail).toHaveAccessibleDescription(/la personne qui a créé l’établissement/);
  await expect(contactEmail).toHaveValue("responsive@example.test");
  await contactEmail.fill("jeu@example.test");
  await expect(page.getByLabel("Fuseau horaire du jeu")).toHaveValue("America/Halifax");
  const value = page.getByLabel(/Valeur marchande unitaire en CAD/).first();
  await expect(value).toHaveValue("3.25");
  await value.fill("29.50");
  for (const height of [720, 600]) {
    await page.setViewportSize({ width: 1280, height });
    await value.evaluate(element => element.scrollIntoView({ block: "center" }));
    await expect(value).toBeInViewport();
    await captureVisualAt1280(page, info, "reglages-reglement-canada", height);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await value.scrollIntoViewIfNeeded();
  await expect(value).toBeInViewport();
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("reglages-reglement-canada-mobile.png") });
  const request = page.waitForRequest(request => request.url().endsWith("/api/campaigns/setup") && request.method() === "POST");
  await page.getByTestId("wizard-footer").getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
  const payload = (await request).postDataJSON();
  expect(payload.canadianContest).toEqual({ contactEmail: "jeu@example.test", timeZone: "America/Halifax" });
  expect(payload.prizes[0].canadianRetailValueCents).toBe(2950);
});

test("l’éditeur classique détecte le Canada par la fiche Google et enregistre la valeur @visual-1280", async ({ page }, info) => {
  await page.goto("/dev/template-rendering-proof?mode=editor-prize-budget&business=beauty&canada=google");
  await expect(page.getByLabel("Ce jeu est destiné au Canada")).toHaveCount(0);
  const contactEmail = page.getByRole("textbox", { name: "Courriel public de l’établissement" });
  await expect(contactEmail).toHaveAccessibleDescription(/la personne qui a créé l’établissement/);
  await expect(contactEmail).toHaveValue("cost@example.test");
  await expect(page.getByLabel("Fuseau horaire du jeu")).toHaveValue("Europe/Paris");
  await contactEmail.fill("jeu@example.test");
  const value = page.getByLabel(/Valeur marchande unitaire en CAD/).first();
  await expect(value).toHaveValue("3.25");
  await value.fill("18");
  for (const height of [720, 600]) {
    await page.setViewportSize({ width: 1280, height });
    await value.evaluate(element => element.scrollIntoView({ block: "center" }));
    await expect(value).toBeInViewport();
    await captureVisualAt1280(page, info, "editeur-reglement-canada", height);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await value.scrollIntoViewIfNeeded();
  await expect(value).toBeInViewport();
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("editeur-reglement-canada-mobile.png") });
  const request = page.waitForRequest(request => request.url().endsWith("/api/campaigns/setup") && request.method() === "POST");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  const payload = (await request).postDataJSON();
  expect(payload.canadianContest.contactEmail).toBe("jeu@example.test");
  expect(payload.prizes[0].canadianRetailValueCents).toBe(1800);
});

test("la case Canada et les champs dédiés sont absents des éditeurs en métropole", async ({ page }) => {
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&business=beauty");
  await selectWizardStep(page, 3);
  await expect(page.getByTestId("wizard-prizes-step")).toBeVisible();
  await expect(page.getByLabel("Ce jeu est destiné au Canada")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Règlement du jeu" })).toHaveCount(0);

  await page.goto("/dev/template-rendering-proof?mode=editor-prize-budget&business=beauty");
  await expect(page.getByRole("button", { name: "Enregistrer", exact: true })).toBeVisible();
  await expect(page.getByLabel("Ce jeu est destiné au Canada")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Règlement du jeu" })).toHaveCount(0);
});
