import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { getTemplateGalleryOptions } from "../src/lib/template-gallery-catalog";
import { parseCampaignSetupInput } from "../src/lib/merchant-input";
import { selectWizardStep, openAppearanceTemplateGallery } from "./helpers/wizard-step";

test("la roue Botanical seule est ajoutée au catalogue Fleuriste", () => {
  const ids = (game: "wheel" | "scratch", industry: string) => getTemplateGalleryOptions(game, industry).map(option => option.id);
  expect(ids("wheel", "Fleuriste")).toContain("beauty-botanical");
  expect(ids("wheel", "Beauté")).toContain("beauty-botanical");
  for (const industry of ["Retail", "Restauration", "Agences de voyage", "Services"]) expect(ids("wheel", industry)).not.toContain("beauty-botanical");
  const floristSpecial = ids("wheel", "Fleuriste").filter(id => id.startsWith("beauty-"));
  expect(floristSpecial).toEqual(["beauty-botanical"]);
  expect(ids("scratch", "Fleuriste")).toEqual(ids("scratch", "Retail"));
  expect(ids("wheel", "Fleuriste").filter(id => id !== "beauty-botanical")).toEqual(ids("wheel", "Retail"));
});

test("un fleuriste choisit, personnalise et enregistre Botanical pour son jeu", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { campaign: { actions: [] }, suggestions: [], items: [], assets: {} } }));
  await page.route("**/api/campaigns/setup", route => route.fulfill({ json: { campaign: { id: "template-proof-campaign" } } }));
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic&business=florist&brand=L%27Atelier%20Floral");
  await selectWizardStep(page, 2);
  await openAppearanceTemplateGallery(page);
  const gallery = page.locator("#wizard-appearance-templates");
  const botanical = gallery.getByRole("button", { name: /Botanical/ }).first();
  await botanical.click();
  await expect(botanical).toHaveAttribute("aria-pressed", "true");
  await gallery.getByTestId("personalize-selected-template").click();
  await page.locator("#wizard-appearance-text-panel summary").click();
  await page.getByLabel(/^Police du texte/).first().selectOption("playfair");
  const request = page.waitForRequest(req => req.url().endsWith("/api/campaigns/setup") && req.method() === "POST");
  await page.getByRole("button", { name: "Enregistrer le brouillon", exact: true }).last().click();
  const payload = (await request).postDataJSON();
  expect(payload.presentation.layout.templateId).toBe("beauty-botanical");
  expect(payload.presentation.heading.fontFamily).toBe("playfair");
  const parsed = parseCampaignSetupInput(payload, "template-proof-merchant");
  expect(parsed.presentation.layout.templateId).toBe("beauty-botanical");
  expect(parsed.presentation.heading.fontFamily).toBe("playfair");
  await expect(page.getByRole("dialog", { name: "Votre jeu est enregistré.", exact: true })).toBeVisible();
  execFileSync(process.execPath, ["--experimental-transform-types", "--import", "./scripts/ts-alias-loader.mjs", "--import", "./e2e/helpers/next-test-loader.mjs", "e2e/helpers/florist-memory-save.mjs"], {
    input: JSON.stringify(payload), env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "", ALLOW_MEMORY_STORE_FALLBACK: "true", NODE_ENV: "test" }, stdio: ["pipe", "pipe", "pipe"], timeout: 30000,
  });
  const prize = { id: "reward-ten", label: "-10% PROCHAINE VISITE", probability: 50, purchaseRequired: false };
  await page.route("**/api/public/draw/session", route => route.fulfill({ json: { session: { id: "florist-fixture-session", status: "pending", campaignId: "template-proof-campaign", createdAt: "2026-10-29T10:00:00Z", expiresAt: "2099-10-29T11:00:00Z" }, prize } }));
  await page.route("**/api/public/draw/finalize", route => route.fulfill({ json: { lead: { id: "lead-fixture", campaignId: "template-proof-campaign", firstName: "Camille", email: "camille@example.test", status: "claimed", createdAt: "2026-10-29T10:00:00Z" }, prize, campaign: { actions: [] } } }));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/dev/template-rendering-proof?mode=public&template=beauty-botanical&business=florist&font=playfair&background=%23f6f7f1");
  await expect(page.locator('img[data-template-art="beauty-botanical"]')).toBeVisible();
  await page.getByRole("button", { name: "Jouer à la roue" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Jouer$/i }).click();
  await expect(page.getByPlaceholder("Prénom", { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole("dialog").getByText(/PROCHAINE VISITE/i)).toBeVisible();
  await page.getByPlaceholder("Prénom", { exact: true }).fill("Camille");
  await page.getByPlaceholder("E-mail", { exact: true }).fill("camille@example.test");
  await page.getByRole("button", { name: "Recevoir mon gain", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Votre gain est confirmé !" })).toBeVisible();
});
