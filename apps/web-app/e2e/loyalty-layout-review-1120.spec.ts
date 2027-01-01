import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const [width, height] of [[1280, 720], [1280, 600], [768, 900], [390, 844]]) {
  test(`@visual-1280 Fidélité : sélecteur et aide à ${width} × ${height}`, async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.route("**/api/**", route => route.fulfill({ json: {} }));
    await page.setViewportSize({ width, height });
    await page.goto("/dev/loyalty-activation?active=1&multiple=1");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const link = page.getByLabel("Lien d’inscription");
    await expect(link).toBeVisible();
    await expect(link).not.toBeEditable();
    const preview = page.getByRole("region", { name: "Prévisualisation du programme" });
    const registration = page.getByRole("region", { name: "Partager la carte de fidélité" });
    const card = preview.getByRole("group", { name: "Carte de fidélité", exact: true });
    for (const threshold of [3, 5, 10, 20]) {
      await page.getByLabel("Tampons nécessaires", { exact: true }).fill(String(threshold));
      await expect(card.getByText(`Après ${threshold} tampons`)).toBeVisible();
      const bounds = await card.evaluate(node => {
        const card = node.getBoundingClientRect();
        const area = node.closest("[data-loyalty-preview-area]")!.getBoundingClientRect();
        return {
          width: card.width,
          height: card.height,
          centerX: card.left + card.width / 2 - area.left - area.width / 2,
          centerY: card.top + card.height / 2 - area.top - area.height / 2,
          overflow: node.scrollHeight - node.clientHeight,
        };
      });
      expect(bounds.width).toBeLessThanOrEqual(500);
      expect(bounds.height).toBeCloseTo(bounds.width * 266 / 500, 0);
      expect(bounds.centerX).toBeCloseTo(0, 0);
      expect(bounds.centerY).toBeCloseTo(0, 0);
      expect(bounds.overflow).toBeLessThanOrEqual(1);
    }
    await page.getByLabel("Tampons nécessaires", { exact: true }).fill("5");
    await preview.scrollIntoViewIfNeeded();
    const previewBox = (await preview.boundingBox())!;
    const registrationBox = (await registration.boundingBox())!;
    if (width >= 1024) {
      expect(previewBox.y).toBeCloseTo(registrationBox.y, 0);
      expect(previewBox.height).toBeCloseTo(registrationBox.height, 0);
    } else {
      expect(registrationBox.y).toBeGreaterThan(previewBox.y + previewBox.height);
    }
    await assertNoPageOverflow(page);
    if (width === 1280 && height === 720) await captureVisualAt1280(page, info, "fidelite");
    else await page.screenshot({ path: info.outputPath(`fidelite-${width}x${height}.png`), animations: "disabled" });

    const selector = page.getByRole("combobox", { name: "Programme de fidélité" });
    await selector.click();
    await expect(page.getByRole("option", { name: "Un café offert Actif" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("option", { name: "Un thé offert Inactif" })).toBeVisible();
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath(`programmes-${width}x${height}.png`), animations: "disabled" });
    await page.keyboard.press("Escape");
    await expect(selector).toBeFocused();

    await page.goto("/dev/loyalty-activation");
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await expect(link).toHaveCount(0);
    if (width >= 1024) {
      const inactivePreviewBox = (await preview.boundingBox())!;
      const inactiveRegistrationBox = (await registration.boundingBox())!;
      expect(inactivePreviewBox.y).toBeCloseTo(inactiveRegistrationBox.y, 0);
      expect(inactivePreviewBox.height).toBeCloseTo(inactiveRegistrationBox.height, 0);
    }
    const sites = page.getByRole("group", { name: "Établissements participants" });
    const help = sites.locator("summary");
    const checkbox = sites.getByRole("checkbox");
    const checked = await checkbox.isChecked();
    await help.press("Enter");
    await expect(sites.getByText("Cocher un établissement ne l’active pas.", { exact: false })).toBeVisible();
    expect(await checkbox.isChecked()).toBe(checked);
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath(`aide-etablissements-${width}x${height}.png`), animations: "disabled" });
    await help.press("Enter");
    await expect(sites.getByText("Cocher un établissement ne l’active pas.", { exact: false })).toBeHidden();
  });
}

test("Fidélité : 20 tampons restent visibles dans la carte sur petit mobile", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.fulfill({ json: {} }));
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/dev/loyalty-activation?active=1");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.getByLabel("Tampons nécessaires", { exact: true }).fill("20");
  await page.getByLabel("Récompense", { exact: true }).fill("Un café offert avec une pâtisserie au choix de la maison");
  await page.getByLabel("Conditions de la récompense").fill("Sur place uniquement, dans la limite des produits disponibles en boutique.");
  const card = page.getByRole("group", { name: "Carte de fidélité", exact: true });
  await expect(card.getByText("Après 20 tampons")).toBeVisible();
  await expect(card.getByLabel("Exemple : 3 sur 20 tampons")).toBeVisible();
  const measured = await card.evaluate(node => {
    const { width, height } = node.getBoundingClientRect();
    return { width, height, overflow: node.scrollHeight - node.clientHeight };
  });
  expect(measured.height).toBeCloseTo(measured.width * 266 / 500, 0);
  expect(measured.overflow).toBeLessThanOrEqual(1);
  await card.screenshot({ path: info.outputPath("carte-20-tampons-320.png"), animations: "disabled" });
});

test("Fidélité : contenu aligné à gauche sur grand écran", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.setViewportSize({ width: 1680, height: 900 });
  await page.goto("/dev/loyalty-activation?active=1");
  const content = page.locator("main > .okado-loyalty-page");
  await expect(content).toHaveCSS("margin-left", "0px");
  await expect(content).toHaveCSS("max-width", "1200px");
  await assertNoPageOverflow(page);
});

for (const [route, name] of [
  ["/dev/dashboard-activation-proof", "accueil"],
  ["/dev/results-proof", "resultats"],
  ["/dev/loyalty-statistics", "statistiques-fidelite"],
]) {
  test(`En-tête partagé : ${name}`, async ({ page, context, baseURL }, info) => {
    await rejectAnalyticsForVisualTests(context, baseURL!);
    await page.route("**/api/**", route => route.fulfill({ status: 503, json: {} }));
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(route);
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const description = page.locator(".okado-page-header h1 + p").first();
    await expect(description).toBeVisible();
    await expect(description).toHaveCSS("margin-top", "8px");
    await captureVisualAt1280(page, info, `entete-${name}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(".okado-page-header h1").first()).toBeVisible();
    await expect(description).toBeHidden();
    await assertNoPageOverflow(page);
  });
}


test("la confirmation de copie se réarme sans déplacer le bloc et les erreurs restent visibles", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.fulfill({ json: {} }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dev/loyalty-activation?active=1");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, "writeText", { configurable: true, value: () => new Promise<void>(resolve => window.addEventListener("finish-clipboard-r13", () => resolve(), { once:true })) });
  });
  const button = page.getByRole("button", { name: "Copier le lien" });
  const region = page.getByRole("region", { name: "Partager la carte de fidélité" });
  await button.scrollIntoViewIfNeeded();
  await expect(region.getByRole("img")).toBeVisible();
  const previous = await region.boundingBox();
  await page.clock.install();
  await button.click();
  const copied = region.getByRole("status");
  await expect(copied).toHaveText("Copie en cours…");
  await expect(button).toBeDisabled();
  expect((await region.boundingBox())?.height).toBe(previous?.height);
  await page.screenshot({path:info.outputPath("copie-en-cours-mobile.png"), animations:"disabled"});
  await page.evaluate(() => {
    window.dispatchEvent(new Event("finish-clipboard-r13"));
    Object.defineProperty(navigator.clipboard, "writeText", { value: () => Promise.resolve() });
  });
  await expect(copied).toHaveText("Lien copié.");
  await page.screenshot({ path: info.outputPath("lien-copie-mobile.png"), animations: "disabled" });
  expect((await region.boundingBox())?.height).toBe(previous?.height);
  await page.clock.fastForward(2000);
  await button.click();
  await page.clock.fastForward(1200);
  await expect(copied).toHaveText("Lien copié.");
  await page.clock.fastForward(1900);
  await expect(copied).toBeEmpty();
  expect((await region.boundingBox())?.height).toBe(previous?.height);

  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, "writeText", { value: () => Promise.reject(new Error("Synthetic denial")) });
  });
  await button.click();
  await page.clock.fastForward(4000);
  await expect(region.getByRole("alert")).toContainText("Copie impossible");
});

test("@visual-1280 Fidélité signale le logo manquant et le compte permet de l’enregistrer", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route("**/api/**", route => route.fulfill({ json: {} }));
  await page.goto("/dev/loyalty-activation?active=1&missingLogo=1");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await expect(page.getByText("Ajoutez le logo de votre établissement pour proposer votre carte dans Google Wallet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ajouter le logo" })).toHaveAttribute("href", "/account#account-logo");
  await expect(page.getByLabel("Lien d’inscription")).toBeVisible();
  await captureVisualAt1280(page, info, "fidelite-logo-manquant");
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({path: info.outputPath("fidelite-logo-manquant-mobile.png"), animations:"disabled"});

  await page.goto("/dev/affiliate-accounts?mode=deferred#account-logo");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const logo = page.getByRole("region", { name: "Logo de l’établissement" });
  const picker = logo.getByLabel("Choisir un fichier");
  const accountSave = page.getByRole("button", { name: "Enregistrer", exact: true });
  await expect(logo).toBeInViewport();
  await expect(logo.getByText("Personnalisez votre établissement avec votre logo.")).toBeVisible();
  await expect(logo.getByRole("button", { name: /Enregistrer/ })).toHaveCount(0);
  await page.route("**/test-logo-etablissement.svg", route => route.fulfill({ contentType:"image/svg+xml",
    body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="8" fill="#005550"/><text x="32" y="39" text-anchor="middle" fill="#fff" font-size="22" font-family="sans-serif">MD</text></svg>' }));
  let requests = 0;
  let accountRequests = 0;
  await page.route("**/api/account", route => {
    accountRequests++;
    const data = route.request().postDataJSON();
    expect(data).toMatchObject({ locationId: "fixture-site-2", companyName: "Maison Douceur modifiée" });
    expect(data).not.toHaveProperty("logoUrl");
    return route.fulfill({ json: {} });
  });
  await page.route("**/api/merchant/images", route => {
    requests++;
    const data = route.request().postData() ?? "";
    expect(data).toContain("establishment-logo");
    expect(data).toContain("fixture-site-2");
    return requests === 1 ? route.fulfill({ status:503, json:{error:"Impossible d’enregistrer le logo. Réessayez."} }) :
      route.fulfill({ status:201, json:{image:{url:"/test-logo-etablissement.svg"}} });
  });
  const file = { name:"logo.png", mimeType:"image/png",
    buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==","base64") };
  await picker.setInputFiles(file);
  await expect(logo.getByRole("alert")).toBeVisible();
  await picker.setInputFiles(file);
  await expect(logo.getByRole("status")).toHaveText("Logo enregistré.");
  const image = logo.getByRole("img", { name:"Logo de l’établissement enregistré" });
  await expect(image).toBeVisible();
  expect(requests).toBe(2);
  expect(accountRequests).toBe(0);
  await expect(logo.getByRole("status")).toBeEmpty({ timeout: 3500 });
  await assertNoPageOverflow(page);
  await logo.screenshot({path:info.outputPath("logo-etablissement-mobile.png"), animations:"disabled"});
  await page.setViewportSize({ width:1280, height:720 });
  await logo.scrollIntoViewIfNeeded();
  await captureVisualAt1280(page, info, "logo-etablissement");

  await page.getByLabel(/Nom du commerce/).fill("Maison Douceur modifiée");
  await page.getByLabel(/Ville \/ commerce/).fill("Bordeaux");
  await accountSave.click();
  await expect.poll(() => accountRequests).toBe(1);
  await expect(image).toHaveAttribute("src", "/test-logo-etablissement.svg");
  const success = page.getByRole("dialog");
  await expect(success).toBeVisible();
  await success.getByRole("button", { name: "Fermer" }).click();
  await page.getByRole("button", { name: /Annexe test/ }).click();
  await expect(page.getByRole("heading", { name: "Configuration de Annexe test" })).toBeVisible();
  await expect(logo.getByLabel("Choisir un fichier")).toBeVisible();
  await expect(image).toHaveCount(0);
});
