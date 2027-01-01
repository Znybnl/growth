import { expect, test, type Page } from "@playwright/test";
import QRCode from "qrcode";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

const fixture = "/dev/loyalty-checkout";
const googleQr = `okg1.${"a".repeat(43)}.1760000000.12345678`;
const android = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Mobile Safari/537.36";
const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

type CameraFixture = { calls: MediaStreamConstraints[]; tracks: MediaStreamTrack[]; error: string | null; permission: PermissionState; draw(url: string): Promise<void> };
declare global { interface Window { cameraFixture: CameraFixture; } }

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.fulfill({ json: {} }));
  await page.addInitScript(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 384;
    const context = canvas.getContext("2d")!;
    const clear = () => { context.fillStyle = "white"; context.fillRect(0, 0, canvas.width, canvas.height); };
    clear();
    let frame: HTMLImageElement | undefined;
    window.setInterval(() => { clear(); if (frame) context.drawImage(frame, 0, 0, 384, 384); }, 75);
    const fixture: CameraFixture = window.cameraFixture = {
      calls: [], tracks: [], error: null, permission: "prompt",
      async draw(url) {
        frame = new Image();
        frame.src = url;
        await frame.decode();
      },
    };
    const query = navigator.permissions.query.bind(navigator.permissions);
    Object.defineProperty(navigator.permissions, "query", { value: (value: PermissionDescriptor) =>
      value.name === ("camera" as PermissionName) ? Promise.resolve({ state: fixture.permission }) : query(value) });
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { configurable: true, value: async (constraints: MediaStreamConstraints) => {
      fixture.calls.push(constraints);
      if (fixture.error) {
        const name = fixture.error;
        if (name === "OverconstrainedError") fixture.error = null;
        throw new DOMException("Synthetic failure", name);
      }
      const stream = canvas.captureStream(12);
      fixture.tracks.push(...stream.getTracks());
      return stream;
    } });
  });
});

test("@visual-1280 caméra : activation, QR Google, rejet local et une seule lecture", async ({ page }, info) => {
  let scans = 0;
  await page.route("**/api/loyalty/checkout", async route => {
    scans++;
    expect(route.request().postDataJSON()).toMatchObject({ operation: "scan", token: googleQr });
    await route.fulfill({ json: { program: { threshold: 5, stamps: 1 }, rewards: [], result: null } });
  });
  const response = await page.goto(fixture);
  expect(response?.headers()["permissions-policy"]).toMatch(/^camera=\(self\)/);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await expect(page.getByRole("heading", { name: "Scanner une carte de fidélité" })).toBeVisible();
  expect(await page.evaluate(() => window.cameraFixture.calls)).toEqual([]);
  await captureVisualAt1280(page, info, "camera-activation");
  await captureVisualAt1280(page, info, "camera-activation", 600);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Activer la caméra" }).click();
  await expect(page.getByText("Placez le QR code de la carte dans le cadre.")).toBeVisible();
  expect(await page.evaluate(() => window.cameraFixture.calls)).toEqual([{ audio: false, video: { facingMode: { ideal: "environment" } } }]);
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("camera-cadre-mobile.png"), fullPage: true });
  const invalid = await QRCode.toDataURL("https://example.test/inscription");
  await page.evaluate(url => window.cameraFixture.draw(url), invalid);
  await expect(page.locator("section[aria-labelledby=loyalty-scan-title]").getByRole("alert")).toContainText("ne correspond pas");
  expect(scans).toBe(0);
  const valid = await QRCode.toDataURL(googleQr);
  await page.evaluate(url => window.cameraFixture.draw(url), valid);
  await expect(page.getByRole("heading", { name: "Progression fidélité" })).toBeVisible();
  expect(scans).toBe(1);
  expect(await page.evaluate(() => window.cameraFixture.tracks.map(track => track.readyState))).toEqual(["ended"]);
});

for (const [platform, userAgent, help] of [
  ["Android", android, "paramètres Android"],
  ["iPhone", iphone, "Réglages du site web"],
] as const) {
  test.describe(platform, () => {
    test.use({ userAgent, viewport: { width: 390, height: 844 } });
    test("refus, autorisation bloquée, reprise et fermeture", async ({ page }, info) => {
      await page.goto(fixture);
      await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
      await page.evaluate(() => { window.cameraFixture.error = "NotAllowedError"; });
      await page.getByRole("button", { name: "Activer la caméra" }).click();
      await expect(page.locator("section[aria-labelledby=loyalty-scan-title]").getByRole("alert")).toContainText("n’a pas été accordée");
      await expect(page.locator("section[aria-labelledby=loyalty-scan-title]").getByRole("alert")).toContainText(help);
      await assertNoPageOverflow(page);
      await page.screenshot({ path: info.outputPath(`camera-refus-${platform}.png`), fullPage: true });
      await page.evaluate(() => { window.cameraFixture.permission = "denied"; });
      await page.getByRole("button", { name: "Réessayer" }).click();
      await expect(page.locator("section[aria-labelledby=loyalty-scan-title]").getByRole("alert")).toContainText("est bloqué");
      await page.evaluate(() => { window.cameraFixture.permission = "granted"; window.cameraFixture.error = "OverconstrainedError"; });
      await page.getByRole("button", { name: "Réessayer" }).click();
      await expect(page.getByText("Placez le QR code de la carte dans le cadre.")).toBeVisible();
      expect(await page.evaluate(() => window.cameraFixture.calls.at(-1))).toEqual({ audio: false, video: true });
      await page.getByRole("button", { name: "Fermer la caméra" }).click();
      expect(await page.evaluate(() => window.cameraFixture.tracks.map(track => track.readyState))).toEqual(["ended"]);
      await page.getByRole("button", { name: "Utiliser un lecteur de codes-barres" }).click();
      await expect(page.getByLabel("Ou utiliser un lecteur de code")).toBeFocused();
    });
  });
}

test("caméra absente, indisponible, lecteur QR et navigateur incompatible", async ({ page }) => {
  await page.goto(fixture);
  await page.evaluate(() => { window.cameraFixture.error = "NotFoundError"; });
  await page.getByRole("button", { name: "Activer la caméra" }).click();
  await expect(page.locator("section[aria-labelledby=loyalty-scan-title]").getByRole("alert")).toContainText("Aucune caméra");
  await page.evaluate(() => { window.cameraFixture.error = "NotReadableError"; });
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(page.locator("section[aria-labelledby=loyalty-scan-title]").getByRole("alert")).toContainText("peut-être déjà utilisée");
  await page.evaluate(() => {
    window.cameraFixture.error = null;
    Object.defineProperty(HTMLVideoElement.prototype, "play", { configurable: true, value: () => { throw new Error("Synthetic playback failure"); } });
  });
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(page.locator("section[aria-labelledby=loyalty-scan-title]").getByRole("alert")).toContainText("lecteur de QR codes n’a pas pu démarrer");
  expect(await page.evaluate(() => window.cameraFixture.tracks.map(track => track.readyState))).toEqual(["ended"]);
  await page.evaluate(() => { Object.defineProperty(navigator.mediaDevices, "getUserMedia", { value: undefined }); });
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(page.locator("section[aria-labelledby=loyalty-scan-title]").getByRole("alert")).toContainText("Ce navigateur ne permet pas");
});

test("chargement du lecteur QR interrompu, puis reprise", async ({ page }) => {
  await page.goto(fixture);
  await page.waitForLoadState("networkidle");
  const chunks = "**/_next/static/chunks/**/*.js";
  await page.route(chunks, route => route.abort());
  await page.getByRole("button", { name: "Activer la caméra" }).click();
  await expect(page.getByText("Le lecteur de QR codes n’a pas pu démarrer.")).toBeVisible();
  expect(await page.evaluate(() => window.cameraFixture.tracks.map(track => track.readyState))).toEqual(["ended"]);
  await page.unroute(chunks);
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(page.getByText("Placez le QR code de la carte dans le cadre.")).toBeVisible();
});

function cameraAllowed(page: Page) {
  return page.evaluate(() => (document as Document & { featurePolicy: { allowsFeature(name: string): boolean } }).featurePolicy.allowsFeature("camera"));
}

test("l’interdiction du document ne déclenche aucune demande de permission", async ({ page }) => {
  await page.goto(`${fixture}?camera=blocked`);
  expect(await cameraAllowed(page)).toBe(false);
  await page.getByRole("button", { name: "Activer la caméra" }).click();
  const alert = page.locator("section[aria-labelledby=loyalty-scan-title]").getByRole("alert");
  await expect(alert).toContainText("bloqué sur cette page Okado");
  await expect(alert.getByRole("button", { name: "Recharger la caisse" })).toBeVisible();
  await expect(alert).not.toContainText("Autoriser");
  expect(await page.evaluate(() => window.cameraFixture.calls)).toEqual([]);
});

test("ouvrir la vraie URL depuis la caisse de retrait charge un nouveau document", async ({ page, context, request }) => {
  const real = await request.get("/caisse/fidelite", { maxRedirects: 0 });
  expect(real.status()).toBe(307);
  expect(real.headers()["permissions-policy"]).toMatch(/^camera=\(self\)/);
  await context.setExtraHTTPHeaders({ "x-okado-camera-fixture": "true" });
  await page.goto(`${fixture}?view=withdrawal`);
  expect(await cameraAllowed(page)).toBe(false);
  const targetDocument = page.waitForRequest(request =>
    request.resourceType() === "document" && new URL(request.url()).pathname === "/caisse/fidelite");
  await page.getByRole("link", { name: "Caisse fidélité" }).click();
  await targetDocument;
  await expect(page).toHaveURL(/\/caisse\/fidelite$/);
  expect(await cameraAllowed(page)).toBe(true);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Activer la caméra" }).click();
  await expect(page.getByText("Placez le QR code de la carte dans le cadre.")).toBeVisible();
  await page.evaluate(() => {
    const fixture = window.cameraFixture;
    window.addEventListener("pagehide", () => sessionStorage.setItem("track-state", fixture.tracks[0].readyState));
  });
  await page.getByRole("navigation", { name: "Parcours de caisse" }).getByRole("link", { name: "Retrait de lot" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  expect(await cameraAllowed(page)).toBe(false);
  expect(await page.evaluate(() => sessionStorage.getItem("track-state"))).toBe("ended");
});
