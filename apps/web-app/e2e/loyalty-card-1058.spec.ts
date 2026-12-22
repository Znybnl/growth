import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280 } from "./helpers/visual-1280";

test.skip(process.env.OKADO_LOYALTY_E2E !== "true", "Requires an isolated synthetic loyalty server");
test("@visual-1280 carte et récompense sur ordinateur et mobile", async ({ page }, info) => {
  await page.route("**/api/loyalty/identity**", route => route.fulfill({ json: { authenticated: true } }));
  await page.route("**/api/loyalty/card**", route => route.fulfill({ json: { reconnect: false, commerce: "Maison des fleurs", programs: [{
    active: true, threshold: 10, stamps: 4, reward: "Un café offert", conditions: "Lors de votre prochaine visite.",
    locations: ["Café des fleurs"], rewards: [{ terms: { reward: "Une boisson offerte", conditions: "Sur présentation de la carte." }, awardedAt: "2026-01-02T00:00:00Z" }],
  }] } }));
  await page.goto("/fidelite/00000000-0000-4000-8000-000000000001");
  await expect(page.getByText("4 / 10 tampons")).toBeVisible();
  await expect(page.getByText("Une boisson offerte")).toBeVisible();
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await captureVisualAt1280(page, info, "carte");
  await page.getByRole("button", { name: "Se déconnecter" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("carte-mobile.png"), fullPage: true });
});
