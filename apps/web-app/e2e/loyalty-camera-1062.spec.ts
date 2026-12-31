import { expect, test } from "@playwright/test";
import QRCode from "qrcode";

for (const [kind, token] of [["web", "x".repeat(43)], ["Apple", `oka1.${"a".repeat(43)}`], ["Google", `okg1.${"a".repeat(43)}.1760000000.12345678`]] as const) test(`@visual-1280 lecture caméra synthétique d’un QR fidélité ${kind}`, async ({ page }) => {
  const qr = await QRCode.toDataURL(token, { width: 480, margin: 4 });
  await page.addInitScript(async imageData => {
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
      async getUserMedia() {
        const image = new Image(); image.src = imageData; await image.decode();
        const canvas = document.createElement("canvas"); canvas.width = 480; canvas.height = 480;
        canvas.getContext("2d")!.drawImage(image, 0, 0);
        return canvas.captureStream(10);
      },
    } });
  }, qr);
  await page.route("**/api/**", route => route.fulfill({ json: { frequencies: [], enabled: false, days: 7, canEdit: true, updatedAt: null, counters: {}, items: [] } }));
  let received = "", attempt = "";
  await page.route("**/api/loyalty/checkout", route => {
    received = route.request().postDataJSON().token; attempt = route.request().postDataJSON().scanAttemptId ?? "";
    return route.fulfill({ json: { program: { threshold: 3, stamps: 1, reward: "Un café", conditions: "" }, rewards: [], result: null } });
  });
  await page.goto("/dev/loyalty-checkout");
  await page.getByRole("button", { name: "Activer la caméra" }).click();
  await expect(page.getByText("1 / 3 tampons")).toBeVisible({ timeout: 15000 });
  expect(received).toBe(token);
  if(kind === "Google") expect(attempt).toMatch(/^[0-9a-f-]{36}$/);
});
