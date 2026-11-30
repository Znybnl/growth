import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

test.describe("Parcours public d'authentification", () => {
  test("la page de connexion est accessible", async ({ page }) => {
    await page.goto("/connexion");

    await expect(page.getByRole("heading", { name: "Bienvenue" })).toBeVisible();
    await expect(page.getByPlaceholder("Email")).toBeVisible();
    await expect(page.getByPlaceholder("Mot de passe")).toBeVisible();
    await expect(page.getByRole("button", { name: "Se connecter", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Créer un compte" })).toBeVisible();
  });

  test("la connexion affiche une erreur lisible lorsque les identifiants sont refusés", async ({ page }) => {
    await page.route("**/api/auth/signin", async (route) => {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ error: "Identifiants invalides." }),
      });
    });

    await page.goto("/connexion");
    await page.getByPlaceholder("Email").fill("joueur-test@example.com");
    await page.getByPlaceholder("Mot de passe").fill("mot-de-passe-invalide");
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();

    await expect(page.getByText("Identifiants invalides.", { exact: true })).toBeVisible();
  });

  test("la connexion conserve les données et l'option de session lors de l'affichage du mot de passe", async ({ page }) => {
    let submitted: Record<string, unknown> | undefined;
    await page.route("**/api/auth/signin", route => { submitted = route.request().postDataJSON(); return route.fulfill({ status: 401, json: { error: "Identifiants invalides." } }); });
    await page.goto("/connexion");
    await page.getByLabel("Adresse e-mail").fill("test@example.com");
    const password = page.getByLabel("Mot de passe", { exact: true });
    await password.fill("secret-de-test");
    await page.getByRole("button", { name: "Afficher le mot de passe" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Masquer le mot de passe" }).click();
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("checkbox", { name: "Se souvenir de moi" }).uncheck();
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByText("Identifiants invalides.")).toBeVisible();
    expect(submitted).toMatchObject({ email: "test@example.com", password: "secret-de-test", remember: false });
  });

  test("connexion et inscription partagent l'alignement du logo et de la carte", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/inscription");
    const signupColumn = await page.locator(".okado-auth-column").boundingBox();
    const brand = await page.getByTestId("auth-brand").boundingBox();
    const card = await page.getByTestId("auth-card").boundingBox();
    expect(signupColumn).not.toBeNull();
    expect(brand).not.toBeNull();
    expect(card).not.toBeNull();
    const signupCenter = (brand!.y + card!.y + card!.height) / 2;
    expect(Math.abs(signupCenter - (signupColumn!.y + signupColumn!.height / 2))).toBeLessThan(4);
    await page.goto("/connexion");
    const loginColumn = await page.locator(".okado-auth-column").boundingBox();
    const loginBrand = await page.getByTestId("auth-brand").boundingBox();
    const loginCard = await page.getByTestId("auth-card").boundingBox();
    expect(loginColumn).not.toBeNull();
    expect(loginBrand).not.toBeNull();
    expect(loginCard).not.toBeNull();
    const loginCenter = (loginBrand!.y + loginCard!.y + loginCard!.height) / 2;
    expect(Math.abs(loginCenter - (loginColumn!.y + loginColumn!.height / 2))).toBeLessThan(4);
    expect(loginBrand).toMatchObject({ x: brand!.x, width: brand!.width });
    expect(loginCard).toMatchObject({ x: card!.x, width: card!.width });
    await expect(page.getByText("Résultats fictifs, à titre illustratif.")).toHaveCount(0);
    await expect(page.getByText("Connectez-vous à votre espace Okado.", { exact: true })).toBeVisible();
  });

  test("l'inscription réduite conserve le contrôle d'acceptation des conditions", async ({ page }) => {
    let signupRequests = 0;
    await page.route("**/api/auth/signup", route => { signupRequests++; return route.fulfill({ status: 400, json: { error: "Ne doit pas être envoyé" } }); });
    await page.goto("/inscription");
    await expect(page.getByRole("checkbox")).not.toBeChecked();
    await expect(page.getByRole("link", { name: "conditions générales de vente", exact: true })).toHaveAttribute("href", "https://www.okado.app/cgv");
    await expect(page.getByText("Créer un compte", { exact: true })).toHaveCount(0);
    await expect(page.getByText("je souhaite recevoir les conseils", { exact: false })).toHaveCount(0);

    const legalBlock = page.locator("#signup-terms").locator("xpath=../..");
    const additionalInfo = legalBlock.locator("p");
    await expect(legalBlock).toHaveCSS("border-top-width", "0px");
    await expect(legalBlock).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(legalBlock).toHaveCSS("padding", "0px");
    await expect(additionalInfo).toHaveCSS("font-size", "12px");
    await expect(additionalInfo).toHaveCSS("line-height", "16px");
    await expect(additionalInfo).toHaveCSS("margin-top", "8px");
    await expect(additionalInfo).toContainText("Vous recevrez d’Okado des e-mails professionnels de démarrage et de suivi de votre essai");
    await expect(additionalInfo).toContainText("Cette information ne vaut pas consentement marketing général.");
    await expect(page.getByRole("link", { name: "contact@okado.app" })).toHaveAttribute("href", /^mailto:contact@okado\.app/);
    await expect(page.getByTestId("auth-card").getByRole("link", { name: "Politique de confidentialité" })).toHaveAttribute("href", "https://www.okado.app/confidentialite");
    await expect(page.getByRole("link", { name: "Déjà un compte ? Se connecter" })).toHaveAttribute("href", "/connexion");

    await page.locator('input[placeholder="camille@maisonsora.fr"]').fill("camille@example.com");
    await page.locator('input[placeholder="••••••••••"]').fill("Motdepasse123!");
    await expect(page.locator("#signup-firstName, #signup-lastName, #signup-confirmPassword")).toHaveCount(0);
    const reassurance = page.getByRole("list", { name: "Conditions de l’essai gratuit" });
    await expect(reassurance.locator("li")).toHaveText(["30 jours d’essai gratuit", "Sans carte bancaire · Sans engagement"]);
    await expect(reassurance).toHaveCSS("font-size", "13px");
    await expect(reassurance).toHaveCSS("line-height", "18px");
    await expect(page.getByText("ou avec votre e-mail", { exact: true })).toBeVisible();
    await page.getByRole("checkbox").uncheck();
    await page.getByRole("button", { name: "Commencer mon essai gratuit" }).click();

    await expect(page.getByText("Vous devez accepter les conditions pour continuer.")).toBeVisible();
    expect(signupRequests).toBe(0);
  });

  test("l’inscription Google demande l’acceptation des conditions", async ({ page }) => {
    await page.goto("/inscription");
    await page.getByRole("button", { name: "S'inscrire avec Google" }).click();
    await expect(page.getByText("Vous devez accepter les conditions pour continuer.")).toBeVisible();
    await expect(page.getByRole("checkbox")).toBeFocused();
    await expect(page).toHaveURL(/\/inscription/);
  });

  test("Google démarre le parcours existant après acceptation", async ({ page }) => {
    test.skip(!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "Configuration Google non fournie au serveur de test");
    let startUrl = "";
    await page.route("**/api/auth/google/start**", route => { startUrl = route.request().url(); return route.fulfill({status:200,body:"Redirection simulée"}); });
    await page.goto("/inscription");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "S'inscrire avec Google" }).click();
    await expect.poll(() => startUrl).toContain("/api/auth/google/start");
    expect(new URL(startUrl).searchParams.get("next")).toBe("/onboarding");
  });

  test("l'inscription transmet un seul mot de passe sans confirmer une seconde fois", async ({ page }) => {
    let submitted: Record<string, unknown> | undefined;
    await page.route("**/api/auth/signup", route => { submitted = route.request().postDataJSON(); return route.fulfill({status:400,json:{error:"Un compte existe déjà avec cette adresse e-mail."}}); });
    await page.goto("/inscription");
    await page.getByPlaceholder("camille@maisonsora.fr").fill("camille@example.com");
    const password = page.getByPlaceholder("••••••••••");
    await password.fill("Motdepasse123!");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Commencer mon essai gratuit" }).click();
    await expect(page.getByText("Un compte existe déjà avec cette adresse e-mail.", { exact: true })).toBeVisible();
    expect(submitted).toMatchObject({ email: "camille@example.com", password: "Motdepasse123!" });
    expect(submitted).not.toHaveProperty("confirmPassword");
    expect(submitted).not.toHaveProperty("firstName");
    expect(submitted).not.toHaveProperty("lastName");
    await page.getByRole("button", { name: "Afficher le mot de passe", exact: true }).click();
    await expect(password).toHaveAttribute("type", "text");
  });

  test("les champs manquants sont signalés et le premier reçoit le focus", async ({ page }) => {
    await page.goto("/inscription");
    await page.getByRole("button", { name: "Commencer mon essai gratuit" }).click();
    await expect(page.getByText("Renseignez votre mot de passe.")).toBeVisible();
    await expect(page.getByPlaceholder("camille@maisonsora.fr", {exact:true})).toBeFocused();
    await expect(page.getByText("Saisissez une adresse e-mail valide.")).toBeVisible();
  });

  test("l’inscription email conserve les données et masque les erreurs techniques", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/auth/signup", async route => { calls++; await route.fulfill({status:400,json:{error:"internal database detail"}}); });
    await page.goto("/inscription");
    await page.getByPlaceholder("camille@maisonsora.fr").fill("camille@example.com");
    await page.getByPlaceholder("••••••••••").fill("Motdepasse123!");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Commencer mon essai gratuit" }).click();
    await expect(page.getByText("Une erreur est survenue. Veuillez réessayer.")).toBeVisible();
    await expect(page.getByText("internal database detail")).toHaveCount(0);
    await expect(page.getByPlaceholder("camille@maisonsora.fr", {exact:true})).toHaveValue("camille@example.com");
    expect(calls).toBe(1);
  });

  test("l’inscription email envoie les informations et ouvre l’onboarding", async ({ page }) => {
    let submitted: Record<string, unknown> | undefined;
    await page.route("**/api/auth/signup", route => { submitted = route.request().postDataJSON(); return route.fulfill({status:201,json:{}}); });
    await page.route("**/onboarding", route => route.fulfill({status:200,contentType:"text/html",body:"<p>Onboarding simulé</p>"}));
    await page.goto("/inscription");
    await page.getByPlaceholder("camille@maisonsora.fr").fill("camille@example.com");
    await page.getByPlaceholder("••••••••••").fill("Motdepasse123!");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", {name:"Commencer mon essai gratuit"}).click();
    await expect(page).toHaveURL(/\/onboarding/);
    expect(submitted).toMatchObject({email:"camille@example.com",password:"Motdepasse123!"});
    expect(submitted).not.toHaveProperty("firstName");
    expect(submitted).not.toHaveProperty("lastName");
    expect(submitted).not.toHaveProperty("confirmPassword");
  });

  for (const viewport of [
    {width:320,height:640},{width:360,height:800},{width:390,height:844},{width:414,height:896},
    {width:768,height:720},{width:1280,height:600},{width:1280,height:720},{width:1440,height:900},
  ]) {
    test(`inscription responsive ${viewport.width} × ${viewport.height}`, async ({ page }, info) => {
      await page.setViewportSize(viewport);
      await page.goto("/inscription");
      await expect(page.getByRole("heading", { name: "Commencez votre essai gratuit" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      if (viewport.width < 1024) await expect(page.getByRole("complementary", {name:"Découvrez Okado"})).toBeHidden();
      else {
        await expect(page.getByRole("complementary", {name:"Découvrez Okado"})).toBeVisible();
        await expect(page.getByText("Visuels et résultats fictifs, à titre illustratif.")).toHaveCount(0);
        await expect(page.getByText("QR code illustratif")).toHaveCount(0);
        expect(readFileSync(resolve(__dirname, "../../../.vercelignore"), "utf8")).toContain("!apps/web-app/public/images/auth/inscription-jeu.webp");
        const image = page.locator('img[src*="inscription-jeu"]');
        await expect(image).toHaveJSProperty("complete", true);
        expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
      }
      await page.screenshot({path:info.outputPath(`inscription-${viewport.width}.png`),fullPage:true,animations:"disabled"});
    });
  }

  for (const viewport of [{width:390,height:844},{width:1024,height:768},{width:1366,height:768},{width:1440,height:900}]) {
    for (const route of ["inscription", "connexion"]) {
      test(`contraste et mise en page ${route} ${viewport.width} × ${viewport.height}`, async ({page}, info) => {
        await page.setViewportSize(viewport);
        await page.goto(`/${route}`);
        const field = route === "inscription" ? page.getByPlaceholder("camille@maisonsora.fr", {exact:true}) : page.getByPlaceholder("Email", {exact:true});
        const google = page.getByRole("button", {name: route === "inscription" ? "S'inscrire avec Google" : "Continuer avec Google"});
        await expect(google).toHaveCSS("border-top-color", "rgb(169, 158, 175)");
        await expect(google.locator("svg path")).toHaveCount(4);
        await expect(field).toHaveCSS("height", "46px");
        await expect(field).toHaveCSS("border-top-color", "rgb(203, 197, 207)");
        expect(await field.evaluate(element => getComputedStyle(element, "::placeholder").color)).toBe("rgb(118, 112, 125)");
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
        if (viewport.width >= 1024) {
          const art = await page.getByTestId("auth-promo-art").boundingBox();
          const copy = await page.getByTestId("auth-promo-copy").boundingBox();
          expect(copy!.y).toBeGreaterThanOrEqual(art!.y + art!.height + 20);
          if (viewport.width === 1440) {
            const panel = page.getByRole("complementary", {name:"Découvrez Okado"});
            const benefits = panel.locator("li");
            await expect(benefits).toHaveCount(3);
            await expect(benefits.first()).toHaveCSS("font-size", "14px");
            const first = await benefits.first().boundingBox();
            const last = await benefits.last().boundingBox();
            expect(first!.y).toBe(last!.y);
            expect(last!.y + last!.height).toBeLessThanOrEqual(viewport.height);
          }
        }
        if (route === "inscription" && viewport.width === 1440) {
          const button = await page.getByRole("button", {name:"Commencer mon essai gratuit"}).boundingBox();
          expect(button!.y + button!.height).toBeLessThanOrEqual(viewport.height);
        }
        await page.screenshot({path:info.outputPath(`${route}-${viewport.width}x${viewport.height}.png`),fullPage:true,animations:"disabled"});
      });
    }
  }
});
