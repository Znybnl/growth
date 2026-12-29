import { expect, test } from "@playwright/test";
import QRCode from "qrcode";
import { assertNoPageOverflow, captureVisualAt1280 } from "./helpers/visual-1280";

test.skip(process.env.OKADO_LOYALTY_E2E !== "true", "Requires an isolated synthetic loyalty server");
test("@visual-1280 presentation QR sur ordinateur, tablette et mobile", async ({ page }, info) => {
  const qr = await QRCode.toDataURL("x".repeat(43));
  await page.route("**/api/loyalty/identity**", route => route.fulfill({ json: { authenticated: true } }));
  await page.route("**/api/loyalty/card**", route => route.fulfill({ json: { reconnect: false, commerce: "Maison des fleurs", programs: [{
    active: true, threshold: 10, stamps: 4, reward: "Un café offert", conditions: "Lors de votre prochaine visite.",
    locations: ["Café des fleurs"], rewards: [{ terms: { reward: "Une boisson offerte" }, awardedAt: "2026-01-02T00:00:00Z", status: "used" }],
  }] } }));
  await page.route("**/api/loyalty/presentation", route => route.fulfill({ json: { qr, validForSeconds: 120 } }));
  await page.goto("/fidelite/00000000-0000-4000-8000-000000000001");
  await page.getByRole("button", { name: "Afficher mon code" }).click();
  await expect(page.getByRole("img", { name: "Code de fidélité à présenter en caisse" })).toBeVisible();
  await expect(page.getByText("Récompense utilisée")).toBeVisible();
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await captureVisualAt1280(page, info, "presentation");
  for (const [name, width, height] of [["tablette",768,1024],["mobile",390,844]] as const) {
    await page.setViewportSize({ width, height });
    await assertNoPageOverflow(page);
    await expect(page.getByRole("button", { name: "Masquer le code" })).toBeVisible();
    const path = info.outputPath(`presentation-${name}.png`);
    await page.screenshot({ path, fullPage: true });
    await info.attach(name, { path, contentType: "image/png" });
  }
  await page.getByRole("button", { name: "Masquer le code" }).click();
  await expect(page.getByRole("img", { name: "Code de fidélité à présenter en caisse" })).toHaveCount(0);
  await page.unroute("**/api/loyalty/presentation");
  await page.route("**/api/loyalty/presentation", route => route.fulfill({ status: 503, json: { error: "Indisponible" } }));
  await page.getByRole("button", { name: "Afficher mon code" }).click();
  await expect(page.getByText("Code indisponible. Réessayez dans un instant.")).toBeVisible();
  await captureVisualAt1280(page, info, "presentation-erreur");
  await expect(page.getByRole("button", { name: "Réessayer" })).toBeVisible();
});
