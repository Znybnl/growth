import { expect, test, type Locator } from "@playwright/test";
import {
  ANALYTICS_CONSENT_COOKIE,
  ANALYTICS_CONSENT_VERSION,
} from "../src/lib/analytics-consent";

// Remove only fixed overlays from element screenshots, never from the app.
const snapshotStyle = 'header.sticky, button[aria-controls="okado-cookie-preferences"] { visibility: hidden !important; }';

async function expectContentInsidePhone(phone: Locator) {
  const overflow = await phone.evaluate((frame) => {
    const bounds = frame.getBoundingClientRect();
    const screen = frame.querySelector<HTMLElement>("[class*='screen']");
    const violations: string[] = [];
    if (screen) {
      const screenBounds = screen.getBoundingClientRect();
      if (screenBounds.left < bounds.left || screenBounds.right > bounds.right
        || screenBounds.top < bounds.top || screenBounds.bottom > bounds.bottom) {
        violations.push("game screen exceeds the phone frame");
      }
    }
    for (const element of [...frame.querySelectorAll<HTMLElement>("h3, p, button, input, fieldset")]) {
      const style = getComputedStyle(element);
      if (style.visibility === "hidden" || style.clipPath === "inset(50%)") continue;
      const box = element.getBoundingClientRect();
      if (box.width > 0 && (box.left < bounds.left || box.right > bounds.right
        || element.scrollWidth > element.clientWidth + 1)) {
        violations.push(element.tagName + ": " + element.textContent);
      }
    }
    return violations;
  });
  expect(overflow).toEqual([]);
}

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([
    {
      name: ANALYTICS_CONSENT_COOKIE,
      value: encodeURIComponent(
        JSON.stringify({
          version: ANALYTICS_CONSENT_VERSION,
          choice: "rejected",
          decidedAt: Date.now(),
        }),
      ),
      url: baseURL!,
    },
  ]);
  await context.route(/https:\/\/[^/]*posthog\.com\//, (route) =>
    route.abort(),
  );
  await context.route("**/_vercel/insights/**", (route) => route.abort());
});

test("roue entière, étapes lisibles et résultats accessibles dans les trois variantes", async ({
  page,
}, testInfo) => {
  // Three complete journeys, real rotations and per-screen visual evidence.
  test.setTimeout(60000);
  const mutations: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST") mutations.push(request.url());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  for (const [path, reward] of [
    ["/", "un cookie offert"],
    ["/restaurants", "1 dessert"],
    ["/instituts-beaute", "un soin découverte"],
  ]) {
    await page.goto(path);
    const demo = page.locator("#demo");
    await expect(demo.getByRole("heading", { level: 2 })).toHaveText(
      path === "/" ? "Jouez comme un client" : "À vous de jouer.",
    );
    const phoneScreen = demo.getByTestId("demo-phone");
    await expect(phoneScreen).toContainText(
      path === "/" ? "Au Café" : path === "/instituts-beaute" ? "L’atelier beauté" : "Le bistro",
    );
    await expect(demo.getByText("Comprendre cette étape")).toHaveCount(0);
    await expect(demo.getByTestId("demo-disclaimer")).toHaveCount(path === "/" ? 0 : 1);
    if (path !== "/") await expect(demo.getByTestId("demo-disclaimer")).not.toContainText("Saisies non transmises");
    await expect(demo).not.toContainText("Essayez ici");
    await expect(phoneScreen).not.toContainText("Une attention, juste pour vous");
    if (path === "/instituts-beaute") {
      await expect(demo.locator('[data-variant="beauty"]')).toBeVisible();
      await expect(phoneScreen).toHaveCSS("background-color", "rgb(255, 247, 248)");
      await expect(phoneScreen).toHaveCSS("background-image", /beauty-rose-satin/);
      await expect(phoneScreen.locator('[class*="screen"]')).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      expect(await phoneScreen.evaluate((phone) => getComputedStyle(phone.parentElement!).backgroundColor)).toBe("rgb(244, 234, 240)");
    }
    await expect(phoneScreen.getByTestId("demo-disclaimer")).toHaveCount(0);
    await expect(phoneScreen).not.toContainText(
      /simulation|démonstration|fictif/i,
    );
    const play = demo.getByRole("button", { name: "Jouer", exact: true });
    await expect(play).toBeEnabled();
    await expect(play.locator("svg")).toHaveCount(0);
    await expectContentInsidePhone(phoneScreen);
    await expect(demo.getByTestId("demo-business-mark")).toHaveText(
      path === "/" ? "lc" : path === "/instituts-beaute" ? "ab" : "lb",
    );
    await expect(
      demo.getByTestId("demo-business-mark").locator("svg"),
    ).toHaveCount(0);
    await expect(
      demo.getByTestId("demo-wheel").locator("svg path"),
    ).toHaveCount(8);
    await expect(
      demo
        .getByTestId("demo-wheel")
        .locator("svg text")
        .filter({ hasText: "Perdu" }),
    ).toHaveCount(4);
    if (path === "/") {
      await expect(demo.getByText("320", { exact: true })).toHaveCount(0);
    } else {
      await expect(demo.getByText("320", { exact: true })).toBeVisible();
      await expect(demo.getByText("117", { exact: true })).toBeVisible();
      await expect(
        demo.getByRole("img", { name: /320 scans et 117 contacts/ }),
      ).toBeVisible();
    }
    const wheel = await demo
      .getByTestId("demo-wheel")
      .locator("..")
      .boundingBox();
    const phone = await demo.getByTestId("demo-phone").boundingBox();
    expect(wheel!.x).toBeGreaterThan(phone!.x);
    expect(wheel!.x + wheel!.width).toBeLessThan(phone!.x + phone!.width);
    expect(Math.abs(wheel!.width - wheel!.height)).toBeLessThan(1);
    expect((await play.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    if (path !== "/restaurants")
      await demo.screenshot({
        style: snapshotStyle,
        path: testInfo.outputPath(
          `${path === "/" ? "restaurant" : "beauty"}-demo.png`,
        ),
      });

    if (path === "/") {
      await play.click();
      await expect(demo.getByRole("heading", { name: "Bravo ! Un cookie offert" })).toBeFocused();
      await expect(demo.getByTestId("demo-screen")).toHaveCSS("background-image", /au-cafe-espresso-orange/);
      await expectContentInsidePhone(phoneScreen);
      await phoneScreen.screenshot({ path: testInfo.outputPath("restaurant-gain.png"), style: snapshotStyle });
      await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
      await expect(demo.getByRole("heading", { name: "Un cookie offert", exact: true })).toBeFocused();
      await expect(demo.getByRole("img", { name: "Repère du QR code individuel" })).toBeVisible();
      await expect(demo.getByRole("link", { name: "Créer mon jeu" })).toHaveAttribute("href", "https://app.okado.app/inscription");
      await phoneScreen.screenshot({ path: testInfo.outputPath("restaurant-mail.png"), style: snapshotStyle });
      await demo.getByRole("button", { name: "Rejouer" }).click();
      await expect(play).toBeFocused();
      continue;
    }

    await play.click();
    await expect(
      demo.getByRole("heading", { name: "Avant de jouer" }),
    ).toBeFocused();
    await expectContentInsidePhone(phoneScreen);
    if (path !== "/restaurants") await phoneScreen.screenshot({ path: testInfo.outputPath(`${path === "/" ? "restaurant" : "beauty"}-action.png`), style: snapshotStyle });
    await expect(demo.getByRole("button", { name: "ÉCRIRE UN AVIS" })).toBeDisabled();
    await expect(demo.getByRole("radio")).toHaveCount(0);
    await expect(demo).toContainText("Publier un avis reste facultatif et indépendant du jeu.");
    const continueToGame = demo.getByRole("button", { name: "JOUER", exact: true });
    await expect(continueToGame).toBeVisible();
    expect((await continueToGame.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await continueToGame.click();
    const rotor = demo.getByTestId("demo-wheel");
    await expect(
      demo.getByRole("button", { name: "Roue en cours de rotation" }),
    ).toBeDisabled();
    await expect(rotor).toHaveAttribute("style", path === "/" ? /rotate\(1732\.5deg\)/ : /rotate\(1777\.5deg\)/);
    const formTitle = demo.getByRole("heading", {
      name: `Félicitations ! Vous avez remporté « ${reward} »`,
    });
    await expect(formTitle).toBeFocused();
    await expectContentInsidePhone(phoneScreen);
    if (path !== "/restaurants") await phoneScreen.screenshot({ path: testInfo.outputPath(`${path === "/" ? "restaurant" : "beauty"}-form.png`), style: snapshotStyle });
    await expect(
      demo.getByText(
        "Vos informations sont nécessaires pour valider et envoyer votre gain.",
      ),
    ).toHaveCount(0);
    await expect(phoneScreen).not.toContainText(
      /simulation|démonstration|fictif/i,
    );
    await expect(demo.locator('li[aria-current="step"]')).toHaveText(
      /Recevoir/,
    );
    await expect(page.getByLabel("Prénom de démonstration")).toHaveValue("Camille");
    await expect(page.getByLabel("E-mail de démonstration")).toHaveValue("camille@domaine.com");
    const receive = demo.getByRole("button", {
      name: "Recevoir mon gain",
      exact: true,
    });
    expect(
      await receive.evaluate((button) => getComputedStyle(button).fontSize),
    ).toBe("14px");
    await receive.click();
    await expect(
      demo.getByRole("heading", { name: "Votre gain est confirmé !" }),
    ).toBeFocused();
    await expect(demo.locator('li[aria-current="step"]')).toHaveText(/E-mail/);
    await expect(
      demo.getByText(/Vous allez recevoir votre gain par e-mail/),
    ).toBeVisible();
    await expect(demo.getByTestId("demo-redemption-qr")).toBeVisible();
    await expectContentInsidePhone(phoneScreen);
    if (path !== "/restaurants") await phoneScreen.screenshot({ path: testInfo.outputPath(`${path === "/" ? "restaurant" : "beauty"}-confirmation.png`), style: snapshotStyle });
    await expect(
      demo.getByText(
        "Vous allez recevoir votre gain par e-mail (vérifiez vos spams).",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(phoneScreen).not.toContainText(
      /simulation|démonstration|fictif/i,
    );
    await demo.getByRole("button", { name: "Voir l’e-mail" }).click();
    await expect(
      demo.getByRole("heading", { name: "Votre e-mail de gain" }),
    ).toBeFocused();
    await expect(
      demo.getByText("À : camille@domaine.com", { exact: true }),
    ).toBeVisible();
    await expectContentInsidePhone(phoneScreen);
    if (path !== "/restaurants") await phoneScreen.screenshot({ path: testInfo.outputPath(`${path === "/" ? "restaurant" : "beauty"}-mail.png`), style: snapshotStyle });
    await expect(demo.getByTestId("demo-redemption-qr")).toBeVisible();
    if (path === "/") await expect(phoneScreen.getByRole("link", { name: "Créer mon jeu" })).toHaveAttribute("href", "https://app.okado.app/inscription");
    else await expect(phoneScreen.locator("a")).toHaveCount(0);
    await expect(phoneScreen).not.toContainText(
      /simulation|démonstration|fictif|Dans un jeu réel/i,
    );
    await demo
      .getByRole("button", { name: "Revenir à la confirmation" })
      .click();
    await expect(
      demo.getByRole("heading", { name: "Votre gain est confirmé !" }),
    ).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    await demo.getByRole("button", { name: "Redémarrer la démo" }).click();
    await expect(play).toBeFocused();
    await play.click();
    await demo.getByRole("button", { name: "JOUER" }).click();
    await expect(page.getByLabel("Prénom de démonstration")).toHaveValue("Camille");
    await expect(page.getByLabel("E-mail de démonstration")).toHaveValue("camille@domaine.com");
  }
  expect(mutations).toEqual([]);
  expect(errors).toEqual([]);
});

test("parcours clavier et mouvement réduit : accès direct au gain puis à l’aperçu", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const demo = page.locator("#demo");
  const play = demo.getByRole("button", { name: "Jouer", exact: true });
  await play.focus();
  expect(await play.evaluate(button => getComputedStyle(button).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(demo.getByRole("heading", { name: "Bravo ! Un cookie offert" })).toBeFocused({ timeout: 1500 });
  await expect(demo.getByRole("heading", { name: "Avant de jouer" })).toHaveCount(0);
  expect(await demo.getByTestId("demo-wheel").evaluate(wheel => getComputedStyle(wheel).transitionDuration)).toBe("0s");
  await page.keyboard.press("Tab");
  await expect(demo.getByRole("button", { name: "Recevoir mon gain" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(demo.getByRole("heading", { name: "Un cookie offert", exact: true })).toBeFocused();
});

test("changer d’activité pendant la rotation annule le résultat différé", async ({ page }) => {
  await page.goto("/");
  const demo = page.locator("#demo");
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(demo.getByRole("status").filter({ hasText: "La roue tourne…" })).toHaveText("La roue tourne…");
  await demo.getByRole("link", { name: "Beauté & bien-être" }).click();
  await page.waitForTimeout(2300);
  await expect(demo.getByRole("button", { name: "Jouer", exact: true })).toBeEnabled();
  await expect(demo.getByRole("heading", { name: /Bravo/ })).toHaveCount(0);
});

test("les avis Google sont facultatifs et indépendants du jeu et des gains", async ({ page }) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const outgoing: string[] = [];
  page.on("request", (request) => {
    const host = new URL(request.url()).hostname;
    if (
      request.method() === "POST" ||
      /(^|\.)(google\.com|googleapis\.com|gstatic\.com)$/.test(host)
    )
      outgoing.push(host);
  });
  for (const [path, reward] of [
    ["/", "un cookie offert"],
    ["/restaurants", "1 dessert"],
    ["/instituts-beaute", "un soin découverte"],
  ]) {
    await page.goto(path);
    const storage = await page.evaluate(() => [
      Object.entries(localStorage),
      Object.entries(sessionStorage),
    ]);
    const demo = page.locator("#demo");
    await demo.getByRole("button", { name: "Jouer", exact: true }).click();
    if (path === "/") {
      await expect(demo.getByRole("heading", { name: "Bravo ! Un cookie offert" })).toBeFocused();
      await expect(demo.getByRole("heading", { name: "Avant de jouer" })).toHaveCount(0);
      await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
      await expect(demo.getByRole("heading", { name: "Un cookie offert", exact: true })).toBeFocused();
      expect(await page.evaluate(() => [Object.entries(localStorage), Object.entries(sessionStorage)])).toEqual(storage);
      continue;
    }
    await expect(
      demo.getByRole("heading", { name: "Avant de jouer" }),
    ).toBeFocused();
    await expect(demo).toContainText(
      "Publier un avis reste facultatif et indépendant du jeu.",
    );
    await expect(demo.getByRole("button", { name: "ÉCRIRE UN AVIS" })).toBeDisabled();
    await expect(demo.getByRole("radio")).toHaveCount(0);
    await demo.getByRole("button", { name: "JOUER" }).click();
    await expect(
      demo.getByRole("heading", {
        name: `Félicitations ! Vous avez remporté « ${reward} »`,
      }),
    ).toBeFocused();
    await demo
      .getByRole("button", { name: "Recevoir mon gain", exact: true })
      .click();
    await expect(
      demo.getByRole("heading", { name: "Votre gain est confirmé !" }),
    ).toBeFocused();
    if (path === "/") {
      await expect(demo.getByRole("link", { name: "Créer un jeu comme celui-ci" })).toBeVisible();
    } else {
      await expect(demo.getByText("320", { exact: true })).toBeVisible();
      await expect(demo.getByText("117", { exact: true })).toBeVisible();
    }
    expect(
      await page.evaluate(() => [
        Object.entries(localStorage),
        Object.entries(sessionStorage),
      ]),
    ).toEqual(storage);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  expect(outgoing).toEqual([]);
});

test("parcours clavier, aperçu d’e-mail et remise à zéro", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const demo = page.locator("#demo");
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(demo.getByRole("heading", { name: "Bravo ! Un cookie offert" })).toBeFocused();
  await expect(demo.getByLabel("E-mail de démonstration")).toHaveCount(0);
  await demo.getByRole("button", { name: "Recevoir mon gain" }).click();
  await expect(demo.getByRole("heading", { name: "Un cookie offert", exact: true })).toBeFocused();
  await expect(demo.getByText("L’e-mail que reçoit votre client")).toBeVisible();
  await expect(demo.getByRole("img", { name: "Repère du QR code individuel" })).toBeVisible();
  await demo.getByRole("button", { name: "Rejouer" }).click();
  await expect(demo.getByRole("button", { name: "Jouer", exact: true })).toBeFocused();
  await demo.getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(demo.getByRole("heading", { name: "Bravo ! Un cookie offert" })).toBeFocused();
});
