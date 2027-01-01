import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 caisse fidélité : scan, confirmation, récompense et reprise réseau", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { frequencies: [], enabled: false, days: 7, canEdit: true, updatedAt: null, counters: {}, items: [] } }));
  const id = "11111111-1111-4111-8111-111111111111";
  let stamps = 2, used = false, firstFailure = true;
  const actionKeys: string[] = [];
  await page.route("**/api/loyalty/checkout", async route => {
    const request = route.request().postDataJSON();
    if (request.operation !== "scan") actionKeys.push(request.actionId);
    if (request.operation === "stamp" && firstFailure) { firstFailure = false; await route.abort("failed"); return; }
    if (request.operation === "stamp") stamps = 0;
    if (request.operation === "redeem") used = true;
    await route.fulfill({ json: { program: { threshold: 3, stamps, reward: "Un café offert", conditions: "Sur place" },
      rewards: [{ id, reward: "Une boisson offerte", conditions: "Sur présentation de la carte", status: used ? "used" : "available", awardedAt: "2026-01-02T00:00:00Z", usedAt: used ? "2026-01-03T00:00:00Z" : null }],
      result: request.operation === "stamp" ? { status: "stamped", rewardCreated: true } : request.operation === "redeem" ? { status: "used" } : null } });
  });
  await page.goto("/dev/loyalty-checkout");
  await expect(page.getByRole("heading", { name: "Carte de fidélité", exact: true })).toBeVisible();
  const cashierNavigation = page.getByRole("navigation", { name: "Parcours de caisse" });
  await expect(cashierNavigation.getByRole("link", { name: "Caisse fidélité" })).toHaveAttribute("aria-current", "page");
  await expect(cashierNavigation.getByRole("link", { name: "Retrait de lot" })).toHaveAttribute("href", "/caisse");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await captureVisualAt1280(page, info, "caisse-scan");
  await captureVisualAt1280(page, info, "caisse-scan", 600);
  await expect(page.getByLabel("Ou utiliser un lecteur de code")).toHaveAttribute("type", "password");
  await expect(page.locator("form[data-replay-private]")).toBeVisible();
  await page.getByLabel("Ou utiliser un lecteur de code").fill("invalid");
  await page.getByRole("button", { name: "Vérifier la carte" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "ne correspond pas" })).toBeVisible();
  await captureVisualAt1280(page, info, "caisse-erreur");
  await page.getByLabel("Ou utiliser un lecteur de code").fill("x".repeat(43));
  await page.getByRole("button", { name: "Vérifier la carte" }).click();
  await expect(page.getByText("2 / 3 tampons")).toBeVisible();
  await expect(page.getByText("Disponible", { exact: true })).toBeVisible();
  await captureVisualAt1280(page, info, "caisse-reconnue");
  await captureVisualAt1280(page, info, "caisse-reconnue", 600);
  const stampButton = await page.getByRole("button", { name: "Ajouter un tampon" }).boundingBox();
  expect(stampButton && stampButton.y + stampButton.height).toBeLessThanOrEqual(600);
  await page.getByRole("button", { name: "Ajouter un tampon" }).click();
  await expect(page.getByRole("heading", { name: "Confirmer l’attribution ?" })).toBeFocused();
  await page.getByRole("button", { name: "Confirmer le tampon" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "résultat n’est pas confirmé" })).toBeVisible();
  await captureVisualAt1280(page, info, "caisse-erreur-reseau");
  await page.getByRole("button", { name: "Réessayer la même opération" }).click();
  await expect(page.getByRole("status")).toContainText("une récompense est disponible");
  expect(actionKeys[0]).toBe(actionKeys[1]);
  await captureVisualAt1280(page, info, "caisse-tampon");
  await page.getByRole("button", { name: "Utiliser cette récompense" }).click();
  await page.getByRole("button", { name: "Confirmer l’utilisation" }).click();
  await expect(page.getByRole("status")).toContainText("Récompense fidélité validée");
  await expect(page.getByText("Utilisée", { exact: true })).toBeVisible();
  await captureVisualAt1280(page, info, "caisse-recompense-utilisee");
  for (const [name, width, height] of [["tablette",768,1024],["mobile",390,844]] as const) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(500); await assertNoPageOverflow(page);
    const path = info.outputPath(`caisse-${name}.png`); await page.screenshot({ path, fullPage: true }); await info.attach(name, { path, contentType: "image/png" });
  }
  await page.getByRole("button", { name: "Scanner un autre client" }).click();
  await expect(page.getByRole("heading", { name: "Scanner une carte de fidélité" })).toBeVisible();
});

test("@visual-1280 caisse : vérification distincte de la remise et accès fidélité", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  const code = "OK-AB12CD34";
  const gain = { leadId: "fixture-gain", status: "available", redemptionCode: code, prizeLabel: "Soin découverte",
    campaignTitle: "Roue de bienvenue", firstName: "Camille", purchaseRequired: true };
  let confirmations = 0;
  await page.route("**/api/merchant/cashier/lookup", (route) => route.request().postDataJSON().code === code
    ? route.fulfill({ json: { context: gain } })
    : route.fulfill({ status: 404, json: { error: "Code introuvable." } }));
  await page.route("**/api/merchant/cashier/redeem", (route) => {
    confirmations++;
    expect(route.request().postDataJSON()).toMatchObject({ leadId: gain.leadId, purchaseConfirmed: true, forceRedemption: false });
    return route.fulfill({ json: { context: { ...gain, status: "redeemed" } } });
  });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dev/loyalty-checkout?view=withdrawal");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const cashierNavigation = page.getByRole("navigation", { name: "Parcours de caisse" });
  await expect(cashierNavigation.getByRole("link", { name: "Retrait de lot" })).toHaveAttribute("aria-current", "page");
  await expect(cashierNavigation.getByRole("link", { name: "Caisse fidélité" })).toHaveAttribute("href", "/caisse/fidelite");
  const verify = page.getByRole("button", { name: "Vérifier", exact: true });
  const input = page.getByRole("textbox", { name: "Code de retrait", exact: true });
  await expect(verify).toBeInViewport();
  await captureVisualAt1280(page, info, "caisse-retrait-formulaire");
  await captureVisualAt1280(page, info, "caisse-retrait-formulaire", 600);
  await input.fill("OK-INCONNU0");
  await verify.click();
  await expect(page.getByRole("alert").filter({ hasText: "Code introuvable." })).toBeVisible();
  await captureVisualAt1280(page, info, "caisse-retrait-erreur");
  await input.fill(code);
  await verify.click();
  await expect(page.getByRole("heading", { name: gain.prizeLabel })).toBeVisible();
  const confirm = page.getByRole("button", { name: "Valider le retrait", exact: true });
  await expect(confirm).toBeDisabled();
  expect(confirmations).toBe(0);
  await page.getByRole("checkbox", { name: /Achat vérifié par l’équipe/ }).check();
  await expect(confirm).toBeEnabled();
  await captureVisualAt1280(page, info, "caisse-retrait-confirmation");
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await confirm.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("caisse-retrait-confirmation-mobile.png"), animations: "disabled" });
  await confirm.click();
  await expect(page.getByRole("status").filter({ hasText: "Retrait enregistré" })).toBeVisible();
  expect(confirmations).toBe(1);
});

test("@visual-1280 caisse fidélité : carte Wallet synthétique", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { frequencies: [], enabled: false, days: 7, canEdit: true, updatedAt: null, counters: {}, items: [] } }));
  const contextToken = `okc1.${"z".repeat(43)}`;
  const seen: Array<{ operation: string; token: string }> = [];
  let stamps = 1;
  await page.route("**/api/loyalty/checkout", async route => {
    const body = route.request().postDataJSON(); seen.push(body);
    if (body.operation === "stamp") stamps++;
    await route.fulfill({ json: { program: { threshold: 5, stamps, reward: "Un café offert", conditions: "Sur place" }, rewards: [], result: body.operation === "stamp" ? { status: "stamped" } : null, ...(body.token.startsWith("oka1.") ? { contextToken } : {}) } });
  });
  await page.goto("/dev/loyalty-checkout");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.getByLabel("Ou utiliser un lecteur de code").fill(`oka1.${"a".repeat(43)}`);
  await page.getByRole("button", { name: "Vérifier la carte" }).click();
  await expect(page.getByText("1 / 5 tampons")).toBeVisible();
  await captureVisualAt1280(page, info, "wallet-caisse-carte");
  await captureVisualAt1280(page, info, "wallet-caisse-carte", 600);
  await page.getByRole("button", { name: "Ajouter un tampon" }).click();
  await captureVisualAt1280(page, info, "wallet-caisse-confirmation");
  await page.getByRole("button", { name: "Confirmer le tampon" }).click();
  await expect(page.getByRole("status")).toContainText("Tampon ajouté");
  expect(seen[1].token).toBe(contextToken);
  for (const [name, width, height] of [["tablette",768,1024],["mobile",390,844]] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator("#merchant-navigation")).toBeHidden();
    // Let the responsive sidebar transform settle before capture.
    await page.waitForTimeout(300); await assertNoPageOverflow(page);
    const path=info.outputPath(`wallet-caisse-${name}.png`); await page.screenshot({path,fullPage:true}); await info.attach(name,{path,contentType:"image/png"});
  }
});

test("@visual-1280 caisse fidélité : carte Google et reprise du scan", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { frequencies: [], enabled: false, days: 7, canEdit: true, updatedAt: null, counters: {}, items: [] } }));
  const contextToken=`okc1.${"z".repeat(43)}`, rewardId="11111111-1111-4111-8111-111111111111";
  const attempts:string[]=[]; let first=true,stamp=1,used=false;
  await page.route("**/api/loyalty/checkout",async route=>{
    const body=route.request().postDataJSON();
    if(body.operation==="scan") {attempts.push(body.scanAttemptId); if(first){first=false;await route.abort("failed");return;}}
    else {expect(body.token).toBe(contextToken); if(body.operation==="stamp")stamp++; if(body.operation==="redeem")used=true;}
    await route.fulfill({json:{program:{threshold:5,stamps:stamp,reward:"Un café offert",conditions:"Sur place"},rewards:[{id:rewardId,reward:"Boisson offerte",conditions:"Sur place",status:used?"used":"available",awardedAt:"2026-01-02T00:00:00Z",usedAt:null}],result:body.operation==="stamp"?{status:"stamped"}:body.operation==="redeem"?{status:"used"}:null,...(body.operation==="scan"?{contextToken}:{})}});
  });
  await page.goto("/dev/loyalty-checkout"); await page.addStyleTag({content:"nextjs-portal { display: none !important; }"});
  const qr=`okg1.${"a".repeat(43)}.1760000000.12345678`;
  await page.getByLabel("Ou utiliser un lecteur de code").fill(qr);
  await page.getByRole("button",{name:"Vérifier la carte"}).click();
  await expect(page.getByRole("alert").filter({hasText:"Connexion indisponible"})).toBeVisible();
  await captureVisualAt1280(page,info,"google-caisse-reprise");
  await page.getByRole("button",{name:"Vérifier la carte"}).click();
  expect(attempts).toHaveLength(2); expect(attempts[0]).toBe(attempts[1]);
  await expect(page.getByText("1 / 5 tampons")).toBeVisible();
  await captureVisualAt1280(page,info,"google-caisse-carte"); await captureVisualAt1280(page,info,"google-caisse-carte",600);
  await page.getByRole("button",{name:"Ajouter un tampon"}).click();
  await captureVisualAt1280(page,info,"google-caisse-confirmation");
  await page.setViewportSize({width:390,height:844}); await page.waitForTimeout(500);
  await page.getByRole("button",{name:"Annuler"}).click();
  await page.getByRole("button",{name:"Ajouter un tampon"}).click();
  await page.waitForTimeout(500);
  await page.getByRole("button",{name:"Confirmer le tampon"}).evaluate((button) => button.scrollIntoView({block:"center",behavior:"instant"}));
  await expect(page.getByRole("button",{name:"Confirmer le tampon"})).toBeInViewport({ratio:1});
  await assertNoPageOverflow(page);
  const confirmationPath=info.outputPath("google-caisse-confirmation-mobile.png"); await page.screenshot({path:confirmationPath,fullPage:true}); await info.attach("google-caisse-confirmation-mobile",{path:confirmationPath,contentType:"image/png"});
  await page.setViewportSize({width:1280,height:720}); await page.waitForTimeout(500);
  await page.getByRole("button",{name:"Confirmer le tampon"}).click();
  await expect(page.getByText("2 / 5 tampons")).toBeVisible();
  await page.getByRole("button",{name:"Utiliser cette récompense"}).click();
  await page.getByRole("button",{name:"Confirmer l’utilisation"}).click();
  await expect(page.getByText("Utilisée",{exact:true})).toBeVisible();
  await page.setViewportSize({width:390,height:844}); await page.waitForTimeout(500); await assertNoPageOverflow(page);
  const path=info.outputPath("google-caisse-mobile.png"); await page.screenshot({path,fullPage:true}); await info.attach("google-caisse-mobile",{path,contentType:"image/png"});
  await page.getByRole("button",{name:"Scanner un autre client"}).click(); await assertNoPageOverflow(page);
  const scanPath=info.outputPath("google-caisse-scan-mobile.png"); await page.screenshot({path:scanPath,fullPage:true}); await info.attach("google-caisse-scan-mobile",{path:scanPath,contentType:"image/png"});
});
