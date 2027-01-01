import { test, expect } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280 } from "./helpers/visual-1280";

// The server must be started in isolated synthetic mode; the API is mocked here.
test.setTimeout(120_000);
test.skip(process.env.OKADO_LOYALTY_E2E !== "true", "Requires an isolated synthetic loyalty server");
for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 900 }, { width: 1280, height: 720 }]) {
  test(`${viewport.width === 1280 ? "@visual-1280 " : ""}parcours d'identification responsive ${viewport.width}`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    let requests = 0;
    let release!: () => void;
    const resend = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/api/loyalty/identity**", async route => {
      if (route.request().method() === "GET") return route.fulfill({ json: { authenticated: false } });
      const body = route.request().postDataJSON();
      if (body.action === "request") {
        requests++;
        if (requests === 2) {
          await resend;
          return route.fulfill({ status:503,json:{error:"Renvoi indisponible."} });
        }
        return route.fulfill({ json: { challengeId: "00000000-0000-4000-8000-000000000003" } });
      }
      if (body.action === "verify" && body.code !== "123456") return route.fulfill({ status: 400, json: { error: "Code invalide ou expiré." } });
      return route.fulfill({ json: { authenticated: body.action === "verify" } });
    });
    await page.route("**/api/loyalty/card**", route => route.fulfill({ json: { reconnect: false, programs: [] } }));
    const denied = await page.goto("/fidelite/00000000-0000-4000-8000-000000000002");
    expect(denied?.status()).toBe(404);
    await page.goto("/fidelite/00000000-0000-4000-8000-000000000001");
    await expect(page.getByRole("heading", { name: "Retrouvez vos avantages" })).toBeVisible();
    await expect(page.getByText("Maison des fleurs", { exact: true })).toBeVisible();
    const signature = page.getByRole("img", { name: "Okado" });
    await expect(signature).toBeVisible();
    expect(await signature.getAttribute("src")).toContain("/okado-horizontal-principal.svg");
    const footer = await page.locator("footer").boundingBox(), logo = await signature.boundingBox();
    expect(footer && logo && Math.abs(footer.x + footer.width / 2 - logo.x - logo.width / 2)).toBeLessThan(1);
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    if (viewport.width === 1280) await captureVisualAt1280(page, info, "identification-commerce");
    await page.getByLabel("Adresse e-mail").fill("client@example.test");
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    await assertNoPageOverflow(page);
    if (viewport.width === 1280) await captureVisualAt1280(page, info, "identification");
    else await page.screenshot({ path: info.outputPath(`identification-${viewport.width}.png`), fullPage: true });
    if (process.env.OKADO_LOYALTY_CAPTURE === "true") {
      await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
      await page.screenshot({ path: `../../docs/design/loyalty-identity-1049/${viewport.width}.png`, fullPage: true });
    }
    await page.getByRole("button", { name: "Renvoyer le code" }).click();
    try {
      await expect(page.getByRole("button", { name: "Envoi en cours…" })).toBeDisabled();
      await expect(page.getByRole("status")).toContainText("Renvoi du code en cours…");
      await expect.poll(() => requests).toBe(2);
      if (viewport.width === 1280) await captureVisualAt1280(page,info,"renvoi-en-cours");
      else await page.screenshot({path:info.outputPath(`renvoi-${viewport.width}.png`)});
    } finally { release(); }
    await expect(page.getByRole("status")).toContainText("Renvoi indisponible.");
    await page.getByRole("button", { name: "Renvoyer le code" }).click();
    await expect(page.getByRole("status")).toContainText("un code lui a été envoyé");
    expect(requests).toBe(3);
    await page.getByLabel("Code à 6 chiffres").fill("000000");
    await page.getByRole("button", { name: "Vérifier mon code" }).click();
    await expect(page.getByRole("status")).toContainText("Code invalide");
    await page.getByLabel("Code à 6 chiffres").fill("123456");
    await page.getByRole("button", { name: "Vérifier mon code" }).click();
    await expect(page.getByRole("heading", { name: "Votre carte de fidélité" })).toBeVisible();
    await expect(page.getByText("Maison des fleurs", { exact: true })).toBeVisible();
    await expect(signature).toBeVisible();
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page.getByRole("heading", { name: "Retrouvez vos avantages" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 720 }]) {
  test(viewport.width === 1280 ? "@visual-1280 consentement et préférences marketing" : "consentement et préférences marketing mobile", async ({ page }, info) => {
    test.skip(process.env.OKADO_LOYALTY_MARKETING_CONSENT_ENABLED !== "true", "Requires the synthetic preferences server");
    await page.setViewportSize(viewport);
    let optIn: unknown;
    let withdrawals = 0;
    await page.route("**/api/loyalty/identity**", async route => {
      if (route.request().method() === "GET") return route.fulfill({ json: route.request().url().includes("view=marketing")
        ? { preference: "subscribed" } : { authenticated: false } });
      const body = route.request().postDataJSON();
      if (body.action === "request") {
        optIn = body.marketingOptIn;
        return route.fulfill({ json: { challengeId: "00000000-0000-4000-8000-000000000003" } });
      }
      if (body.action === "withdraw-marketing") {
        withdrawals++;
        return route.fulfill({ json: { preference: "not_subscribed" } });
      }
      return route.fulfill({ json: { authenticated: body.action === "verify" } });
    });
    await page.route("**/api/loyalty/card**", route => route.fulfill({ json: { reconnect: false, programs: [] } }));
    await page.goto("/fidelite/00000000-0000-4000-8000-000000000001");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const checkbox = page.getByRole("checkbox", { name: "J’accepte de recevoir par e-mail les offres et actualités de Maison des fleurs." });
    await expect(checkbox).toBeVisible();
    await expect(checkbox).not.toBeChecked();
    await expect(page.getByText(/Facultatif|Responsable du traitement/)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Informations de confidentialité" })).toHaveCount(0);
    if (viewport.width === 1280) await captureVisualAt1280(page, info, "inscription-consentement");
    else await page.screenshot({path: info.outputPath("inscription-consentement-mobile.png"),fullPage:true});
    await page.getByLabel("Adresse e-mail").fill("client@example.test");
    await checkbox.check();
    await page.getByLabel("Adresse e-mail").fill("autre-client@example.test");
    await expect(checkbox).not.toBeChecked();
    if (viewport.width === 1280) await checkbox.check();
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    await expect(page.getByLabel("Code à 6 chiffres")).toBeVisible();
    expect(optIn).toBe(viewport.width === 1280 ? true : undefined);
    expect(withdrawals).toBe(0);
    await page.clock.install();
    await page.getByLabel("Code à 6 chiffres").fill("123456");
    await page.getByRole("button", { name: "Vérifier mon code" }).click();
    await expect(page.getByRole("heading", { name: "Votre carte de fidélité" })).toBeVisible();
    const verification = page.getByText("Votre adresse est vérifiée.", { exact: true });
    await expect(verification).toBeVisible();
    await page.clock.fastForward(3100);
    await expect(verification).toHaveCount(0);
    const toggle = page.getByRole("button", { name: "Mes préférences e-mail" });
    const withdraw = page.getByRole("button", { name: "Me désinscrire des e-mails commerciaux" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(withdraw).toHaveCount(0);
    await toggle.focus();
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText("Vous avez accepté les e-mails commerciaux de ce commerce.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Informations de confidentialité" })).toHaveAttribute("href", "https://www.okado.app/confidentialite");
    if (viewport.width === 1280) await captureVisualAt1280(page, info, "preferences-marketing");
    else await page.screenshot({path: info.outputPath("preferences-marketing-mobile.png"),fullPage:true});
    await toggle.press("Enter");
    await expect(withdraw).not.toBeVisible();
    await toggle.press("Enter");
    await withdraw.click();
    await expect(page.getByText("Vous êtes désinscrit des e-mails commerciaux de ce commerce.")).toBeVisible();
    expect(withdrawals).toBe(1);
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(checkbox).toHaveCount(0);
    await assertNoPageOverflow(page);
  });
}
