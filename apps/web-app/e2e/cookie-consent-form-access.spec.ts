import { expect, test } from "@playwright/test";
import { captureVisualAt1280 } from "./helpers/visual-1280";

const viewports = [
  { width: 320, height: 640 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 414, height: 844 },
  { width: 768, height: 900 },
  { width: 1280, height: 600 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
];

for (const route of ["/connexion", "/inscription"]) {
  for (const viewport of viewports) {
    test(`bandeau et formulaire ${route} ${viewport.width}×${viewport.height} @visual-1280`, async ({ browser, baseURL }, info) => {
      test.skip(!baseURL?.startsWith("http://127.0.0.1:3100"), "Les captures n’utilisent que le serveur local isolé.");
      test.setTimeout(60_000);
      const context = await browser.newContext({ baseURL, viewport, reducedMotion: "reduce" });
      await context.addInitScript(() => {
        Object.defineProperty(navigator, "webdriver", { get: () => false });
        Object.defineProperty(navigator, "userAgentData", { get: () => undefined });
      });
      await context.route(/https:\/\/[^/]*posthog\.com\//, route => route.fulfill({ status: 200, contentType: "application/json", body: '{"status":1}' }));
      await context.route("**/_vercel/insights/**", route => route.fulfill({ status: 200, body: "" }));
      const page = await context.newPage();
      const consentBasedAnalyticsCalls: string[] = [];
      page.on("request", (request) => {
        if (request.url().includes("/_vercel/insights/")) consentBasedAnalyticsCalls.push(request.url());
        if (/posthog\.com/.test(request.url()) && /"trackingVersion"\s*:\s*"v1"/.test(request.postData() ?? "")) {
          consentBasedAnalyticsCalls.push(request.url());
        }
      });
      try {
        await page.goto(route);
        const preferences = page.getByRole("region", { name: "Des cookies pour améliorer Okado" });
        await expect(preferences).toBeVisible();
        await expect(preferences.getByRole("button", { name: "Continuer sans accepter", exact: true })).toBeVisible();
        await expect(preferences.getByRole("button", { name: "Accepter les cookies", exact: true })).toBeVisible();
        const reject = preferences.getByRole("button", { name: "Continuer sans accepter", exact: true });
        const accept = preferences.getByRole("button", { name: "Accepter les cookies", exact: true });
        const [rejectBox, acceptBox] = await Promise.all([reject.boundingBox(), accept.boundingBox()]);
        expect(rejectBox).not.toBeNull();
        expect(acceptBox).not.toBeNull();
        expect(Math.abs(rejectBox!.width - acceptBox!.width)).toBeLessThanOrEqual(1);
        expect(rejectBox!.height).toBe(44);
        expect(acceptBox!.height).toBe(44);
        expect(acceptBox!.y > rejectBox!.y).toBe(viewport.width < 414);
        if (viewport.width >= 414) expect(acceptBox!.y).toBe(rejectBox!.y);
        for (const [button, expectedText, expectedBackground] of [
          [reject, "rgb(97, 31, 105)", "rgb(255, 255, 255)"],
          [accept, "rgb(255, 255, 255)", "rgb(97, 31, 105)"],
        ] as const) {
          await expect(button).toHaveCSS("color", expectedText);
          await expect(button).toHaveCSS("background-color", expectedBackground);
          await expect(button).toHaveCSS("border-top-color", "rgb(97, 31, 105)");
          await expect(button).toHaveCSS("border-top-width", "1px");
          await expect(button).toHaveCSS("font-size", "14px");
          await expect(button).toHaveCSS("font-weight", "600");
          await expect(button).toHaveCSS("border-radius", "4px");
          expect(await button.evaluate((element) => {
            const range = document.createRange();
            range.selectNodeContents(element);
            return range.getClientRects().length;
          })).toBe(1);
        }
        const bounds = (await preferences.boundingBox())!;
        if (viewport.width === 390 && route === "/connexion") console.log("Hauteur consentement connexion 390×844 : " + Math.round(bounds.height) + " px");
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.y).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);

        if (route === "/connexion") {
          await expect(page.getByPlaceholder("Email", { exact: true })).toBeVisible();
          await expect(page.getByPlaceholder("Mot de passe", { exact: true })).toBeVisible();
          await expect(page.getByRole("button", { name: "Continuer avec Google" })).toBeVisible();
          await expect(page.getByRole("button", { name: "Se connecter", exact: true })).toBeVisible();
          await expect(page.getByRole("link", { name: "Créer un compte gratuitement" })).toBeVisible();
          await expect(page.getByRole("link", { name: "Mot de passe oublié ?" })).toBeVisible();
        } else {
          await expect(page.getByLabel("E-mail professionnel")).toBeVisible();
          await expect(page.locator("#signup-password")).toBeVisible();
          await expect(page.getByPlaceholder("camille@maisonsora.fr")).toBeVisible();
          await expect(page.getByPlaceholder("••••••••••").first()).toBeVisible();
          await expect(page.getByRole("button", { name: "S'inscrire avec Google" })).toBeVisible();
          await expect(page.getByRole("button", { name: "Commencer mon essai gratuit", exact: true })).toBeVisible();
          await expect(page.getByRole("link", { name: /compte/ })).toBeVisible();
        }

        const fileStem = `${route.slice(1)}-${viewport.width}x${viewport.height}`;
        await page.screenshot({ path: info.outputPath(`${fileStem}-avec-bandeau.png`), fullPage: false, animations: "disabled" });
        if (viewport.width === 1280 && viewport.height === 720) await captureVisualAt1280(page, info, `${route.slice(1)}-avec-bandeau`);

        await preferences.getByRole("button", { name: "Fermer sans enregistrer mon choix", exact: true }).click();
        await expect(preferences).toBeHidden();
        expect((await context.cookies()).some(cookie => cookie.name === "okado_analytics_consent")).toBe(false);
        expect((await context.cookies()).some(cookie => cookie.name.startsWith("ph_"))).toBe(false);
        expect(consentBasedAnalyticsCalls).toEqual([]);
        if (route === "/connexion") {
          const email = page.getByPlaceholder("Email", { exact: true });
          await email.fill("fixture@example.test");
          await expect(email).toHaveValue("fixture@example.test");
          await expect(page.getByRole("button", { name: "Se connecter", exact: true })).toBeVisible();
        } else {
          const email = page.getByLabel("E-mail professionnel");
          await email.fill("fixture@example.test");
          await expect(email).toHaveValue("fixture@example.test");
          await expect(page.getByRole("button", { name: "Commencer mon essai gratuit", exact: true })).toBeVisible();
        }
        await page.screenshot({ path: info.outputPath(`${fileStem}-sans-choix.png`), fullPage: false, animations: "disabled" });
      } finally {
        await context.close();
      }
    });
  }
}
