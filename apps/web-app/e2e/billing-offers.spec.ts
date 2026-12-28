import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("choix du pays facturé, prix et erreur de paiement @visual-1280", async ({ context, page, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  const submitted: unknown[] = [];
  await page.route("**/api/stripe/checkout-session", async (route) => {
    submitted.push(route.request().postDataJSON());
    await route.fulfill({ status: 409, json: { error: "Un paiement est déjà ouvert." } });
  });
  await page.goto("/dev/billing-offers-proof");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const country = page.getByLabel("Pays de facturation");
  const checkout = page.getByRole("button", { name: /Souscrire à Pro/ });
  await expect(checkout).toBeDisabled();
  await country.selectOption("CA");
  await expect(checkout).toContainText("29 $ CA HT");
  await captureVisualAt1280(page, info, "facturation-multidevise-cad");
  await expect(checkout).toBeInViewport();
  await captureVisualAt1280(page, info, "facturation-multidevise-cad", 600);
  await expect(checkout).toBeInViewport();

  await page.setViewportSize({ width: 390, height: 844 });
  await country.selectOption("CH");
  await expect(checkout).toContainText("20 CHF HT");
  await checkout.click();
  expect(submitted).toEqual([{ market: "CH" }]);
  const alert = page.getByText("Un paiement est déjà ouvert.", { exact: true });
  await alert.scrollIntoViewIfNeeded();
  await expect(alert).toBeInViewport();
  await expect(checkout).toBeEnabled();
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("facturation-multidevise-chf-mobile.png"), fullPage: true });

  await country.selectOption("FR");
  await expect(checkout).toContainText("20 € HT");
  await expect(alert).toHaveCount(0);
});
