import { expect, test, type Page } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280 } from "./helpers/visual-1280";

test.skip(process.env.OKADO_LOYALTY_E2E !== "true", "Requires an isolated synthetic loyalty server");

async function setDevice(page: Page, userAgent: string) {
  await page.addInitScript(agent => Object.defineProperty(navigator, "userAgent", { get: () => agent }), userAgent);
}

async function expectWalletOrder(page: Page) {
  const regions = [
    page.getByRole("heading", { name: "Votre carte de fidélité" }),
    page.getByRole("region", { name: "Code de présentation en caisse" }),
    page.getByText("Un café offert", { exact: true }),
    page.getByRole("region", { name: "Google Wallet" }),
    ...(process.env.OKADO_LOYALTY_MARKETING_CONSENT_ENABLED === "true"
      ? [page.getByRole("button", { name: "Mes préférences e-mail" })] : []),
    page.getByRole("button", { name: "Se déconnecter" }),
    page.getByRole("img", { name: "Okado" }),
  ];
  let previousTop = -Infinity;
  for (const region of regions) {
    await expect(region).toBeVisible();
    const box = await region.boundingBox();
    expect(box!.y).toBeGreaterThan(previousTop);
    previousTop = box!.y;
  }
}

test("@visual-1280 carte et récompense sur ordinateur et mobile", async ({ page }, info) => {
  await page.route("**/api/loyalty/identity**", route => route.fulfill({ json: { authenticated: true } }));
  await page.route("**/api/loyalty/card**", route => route.fulfill({ json: { reconnect: false, commerce: "Maison des fleurs", programs: [{
    active: true, threshold: 10, stamps: 4, reward: "Un café offert", conditions: "Lors de votre prochaine visite.",
    locations: ["Café des fleurs"], rewards: [{ terms: { reward: "Une boisson offerte", conditions: "Sur présentation de la carte." }, awardedAt: "2026-01-02T00:00:00Z", status: "available" }],
  }] } }));
  await page.goto("/fidelite/00000000-0000-4000-8000-000000000001");
  await expect(page.getByText("4 / 10 tampons")).toBeVisible();
  await expect(page.getByText("Encore 6 tampons pour votre récompense.")).toBeVisible();
  await expect(page.getByText("Une boisson offerte")).toBeVisible();
  await expect(page.getByText("Récompense disponible")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ajouter à Apple Wallet" })).toHaveCount(0);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await captureVisualAt1280(page, info, "carte");
  await page.getByRole("button", { name: "Se déconnecter" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("carte-mobile.png"), fullPage: true });
});

test("le code de caisse suit la disponibilité du programme et conserve les récompenses acquises", async ({ page }) => {
  await page.route("**/api/loyalty/identity**", route => route.fulfill({ json: { authenticated: true } }));
  const program = {
    active: false, threshold: 3, stamps: 0, reward: "Un café offert", conditions: "", locations: ["Maison des fleurs"],
    rewards: [{ terms: { reward: "Une boisson offerte" }, awardedAt: "2026-01-02T00:00:00Z", status: "available" }],
  };
  let programs: (typeof program)[] = [];
  await page.route("**/api/loyalty/card**", route => route.fulfill({ json: { reconnect: false, programs } }));
  const cardUrl = "/fidelite/00000000-0000-4000-8000-000000000001";
  const codeButton = page.getByRole("button", { name: "Afficher mon code" });

  await page.goto(cardUrl);
  await expect(page.getByText("Aucun programme de fidélité disponible pour le moment.")).toBeVisible();
  await expect(codeButton).toHaveCount(0);

  programs = [program];
  await page.reload();
  await expect(page.getByText("Une boisson offerte")).toBeVisible();
  await expect(page.getByText("Récompense non utilisée")).toBeVisible();
  await expect(codeButton).toHaveCount(0);

  programs = [{ ...program, active: true }];
  await page.reload();
  await expect(page.getByText("Récompense disponible")).toBeVisible();
  await expect(codeButton).toBeVisible();
});

test("@visual-1280 carte cliente avec capacité Wallet synthétique", async ({ page }, info) => {
  await setDevice(page, "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/605.1.15");
  const badge=`data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="190" height="60"><rect width="190" height="60" rx="8" fill="black"/><text x="12" y="35" fill="white" font-size="14">Badge synthétique</text></svg>').toString("base64")}`;
  await page.route("**/api/loyalty/identity**", route=>route.fulfill({json:{authenticated:true}}));
  await page.route("**/api/loyalty/card**", route=>route.fulfill({json:{reconnect:false,commerce:"Maison des fleurs",appleWalletBadge:badge,appleWalletPrograms:[{id:"00000000-0000-4000-8000-000000000003",name:"Maison des fleurs"}],programs:[{active:true,threshold:10,stamps:4,reward:"Un café offert",conditions:"Sur place",locations:["Maison des fleurs"],rewards:[]}]}}));
  let issued=0, failed=false;
  await page.route("**/api/loyalty/apple-wallet", route=>{issued++;return failed?route.fulfill({status:503,json:{error:"Indisponible"}}):route.fulfill({status:200,contentType:"application/vnd.apple.pkpass",body:"synthetic"});});
  await page.goto("/fidelite/00000000-0000-4000-8000-000000000001");
  await page.addStyleTag({content:"nextjs-portal { display: none !important; }"});
  const button=page.getByRole("button",{name:"Ajouter à Apple Wallet"}); await expect(button).toBeVisible();
  await captureVisualAt1280(page,info,"carte-apple-wallet");
  await page.setViewportSize({width:390,height:844}); await assertNoPageOverflow(page);
  const path=info.outputPath("carte-apple-wallet-mobile.png"); await page.screenshot({path,fullPage:true}); await info.attach("carte-mobile",{path,contentType:"image/png"});
  const download=page.waitForEvent("download"); await button.click(); await download; expect(issued).toBe(1);
  failed=true; await button.click(); await expect(page.getByRole("alert").filter({hasText:"Carte Apple Wallet indisponible"})).toBeVisible();
  const errorPath=info.outputPath("carte-apple-wallet-erreur-mobile.png"); await page.screenshot({path:errorPath,fullPage:true}); await info.attach("erreur-mobile",{path:errorPath,contentType:"image/png"});
  await page.setViewportSize({width:1280,height:720}); await captureVisualAt1280(page,info,"carte-apple-wallet-erreur");
});

test("@visual-1280 carte cliente avec Google Wallet et reprise fournisseur", async ({ page }, info) => {
  await setDevice(page, "Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/145.0 Mobile Safari/537.36");
  const badge=`data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="190" height="60"><rect width="190" height="60" rx="8" fill="black"/><text x="8" y="35" fill="white" font-size="13">Badge Google synthétique</text></svg>').toString("base64")}`;
  const apple=`data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="190" height="60"><rect width="190" height="60" rx="8" fill="black"/><text x="8" y="35" fill="white" font-size="13">Badge Apple synthétique</text></svg>').toString("base64")}`;
  await page.route("**/api/loyalty/identity**", route=>route.fulfill({json:{authenticated:true}}));
  await page.route("**/api/loyalty/card**", route=>route.fulfill({json:{reconnect:false,commerce:"Maison des fleurs",appleWalletBadge:apple,appleWalletPrograms:[{id:"00000000-0000-4000-8000-000000000003",name:"Maison des fleurs"}],googleWalletBadge:badge,googleWalletPrograms:[{id:"00000000-0000-4000-8000-000000000003",name:"Maison des fleurs"}],programs:[{active:true,threshold:10,stamps:4,reward:"Un café offert",conditions:"Sur place",locations:["Maison des fleurs"],rewards:[]}]}}));
  let requests=0;
  await page.route("**/api/loyalty/google-wallet", route=>{if(route.request().postDataJSON().action==="status") return route.fulfill({json:{status:"unknown"}});requests++;return requests===1?route.fulfill({status:503,json:{error:"Indisponible"}}):route.fulfill({json:{url:"https://pay.google.com/gp/v/save/synthetic"}});});
  await page.route("https://pay.google.com/gp/v/save/**",route=>route.fulfill({status:200,body:"Fournisseur synthétique"}));
  await page.goto("/fidelite/00000000-0000-4000-8000-000000000001"); await page.addStyleTag({content:"nextjs-portal { display: none !important; }"});
  const button=page.getByRole("button",{name:"Ajouter à Google Wallet"}); await expect(button).toBeVisible(); await expect(page.getByRole("region",{name:"Apple Wallet"})).toHaveCount(0);
  await expectWalletOrder(page);
  await captureVisualAt1280(page,info,"carte-google-wallet");
  await page.setViewportSize({width:390,height:844}); await assertNoPageOverflow(page);
  await expectWalletOrder(page);
  const mobile=info.outputPath("carte-google-wallet-mobile.png");await page.screenshot({path:mobile,fullPage:true});await info.attach("google-mobile",{path:mobile,contentType:"image/png"});
  await button.click(); await expect(page.getByRole("alert").filter({hasText:"Carte Google Wallet indisponible"})).toBeVisible();
  const error=info.outputPath("carte-google-wallet-erreur-mobile.png");await page.screenshot({path:error,fullPage:true});await info.attach("google-erreur-mobile",{path:error,contentType:"image/png"});
  await page.setViewportSize({width:1280,height:720}); await captureVisualAt1280(page,info,"carte-google-wallet-erreur");
  await button.click(); await expect(page).toHaveURL("https://pay.google.com/gp/v/save/synthetic"); expect(requests).toBe(2);
});

test("@visual-1280 carte Google enregistrée, récupération et affichage non bloquant",async({page},info)=>{
 await setDevice(page, "Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/145.0 Mobile Safari/537.36");
 const program="00000000-0000-4000-8000-000000000003", objectId=`123.${"a".repeat(64)}`;
 const badge=`data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="190" height="60"><rect width="190" height="60" rx="8" fill="black"/></svg>').toString("base64")}`;
 await page.route("**/api/loyalty/identity**",route=>route.fulfill({json:{authenticated:true}}));
 await page.route("**/api/loyalty/card**",route=>route.fulfill({json:{reconnect:false,commerce:"Maison des fleurs",appleWalletBadge:badge,appleWalletPrograms:[{id:program,name:"Maison des fleurs"}],googleWalletBadge:badge,googleWalletPrograms:[{id:program,name:"Maison des fleurs"}],programs:[{active:true,threshold:3,stamps:1,reward:"Un café offert",conditions:"Sur place",locations:["Maison des fleurs"],rewards:[]}]}}));
 let finishStatus:(()=>void)|undefined, deleted=false, firstStatus=true;
 await page.route("**/api/loyalty/google-wallet",async route=>{if(route.request().postDataJSON().action!=="status") return route.fulfill({json:{url:"https://pay.google.com/gp/v/save/synthetic"}});if(firstStatus){firstStatus=false;await new Promise<void>(resolve=>{finishStatus=resolve;});}await route.fulfill({json:deleted?{status:"unknown"}:{url:`https://pay.google.com/gp/v/object/${objectId}`}});});
 await page.goto("/fidelite/00000000-0000-4000-8000-000000000001");
 await expect(page.getByText("1 / 3 tampons")).toBeVisible();await expect(page.getByRole("button",{name:"Ajouter à Google Wallet"})).toBeVisible();
 await expect.poll(()=>!!finishStatus).toBe(true);await expect(page.getByRole("link",{name:"Afficher dans Google Wallet"})).toHaveCount(0);
 finishStatus?.();const view=page.getByRole("link",{name:"Afficher dans Google Wallet"});await expect(view).toHaveAttribute("href",`https://pay.google.com/gp/v/object/${objectId}`);
 await expect(page.getByRole("region",{name:"Apple Wallet"})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Ajouter à Google Wallet",exact:true})).toHaveCount(0);
 const help=page.getByText("Vous ne retrouvez pas votre carte ?",{exact:true});
 const retry=page.getByRole("button",{name:"Ajouter à nouveau dans Google Wallet"});
 await expect(help).toBeVisible();
 await expect(retry).toBeHidden();
 await page.addStyleTag({content:"nextjs-portal { display: none !important; }"});
 await expectWalletOrder(page);await captureVisualAt1280(page,info,"carte-google-deja-enregistree");
 await page.setViewportSize({width:390,height:844});await assertNoPageOverflow(page);await expectWalletOrder(page);const mobile=info.outputPath("google-enregistree-mobile.png");await page.screenshot({path:mobile,fullPage:true});await info.attach("google-enregistree-mobile",{path:mobile,contentType:"image/png"});
 await help.click();
 await expect(page.getByText(/compte utilisé lors de l’ajout/)).toBeVisible();
 await expect(retry).toBeVisible();
 await page.screenshot({path:info.outputPath("google-enregistree-aide-mobile.png"),fullPage:true});
 deleted=true;await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));await expect(view).toHaveCount(0);await expect(page.getByRole("button",{name:"Ajouter à Google Wallet"})).toBeVisible();
});

test("@visual-1280 carte cliente : squelette et reprise après une erreur", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/loyalty/identity**", route => route.fulfill({ json: { authenticated: true } }));
  let attempts = 0;
  let failFirstRequest!: () => void;
  const firstRequest = new Promise<void>(resolve => { failFirstRequest = resolve; });
  await page.route("**/api/loyalty/card**", async route => {
    if (++attempts === 1) {
      await firstRequest;
      return route.fulfill({ status: 503, json: {} });
    }
    return route.fulfill({ json: { reconnect: false, commerce: "Maison des fleurs", programs: [{
      active: true, threshold: 3, stamps: 1, reward: "Un café offert", conditions: "", locations: [], rewards: [],
    }] } });
  });

  await page.goto("/fidelite/00000000-0000-4000-8000-000000000001");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const skeleton = page.getByRole("status", { name: "Chargement de votre carte" });
  try {
    await expect(skeleton).toBeVisible();
    await assertNoPageOverflow(page);
    await page.screenshot({ path: info.outputPath("carte-chargement-mobile.png") });
    await captureVisualAt1280(page, info, "carte-chargement");
  } finally {
    failFirstRequest();
  }
  const cardError = page.getByRole("alert").filter({ hasText: "Carte momentanément indisponible." });
  await expect(cardError).toBeVisible();
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(page.getByText("1 / 3 tampons")).toBeVisible();
  await expect(cardError).toHaveCount(0);
  await expect(page.getByText("Maison des fleurs", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Okado" })).toBeVisible();
  expect(attempts).toBe(2);
});

test("@visual-1280 Google Wallet distingue une panne réessayable d’un programme inéligible", async ({ page }, info) => {
  const identity = "00000000-0000-4000-8000-000000000001";
  const program = { id: "00000000-0000-4000-8000-000000000003", name: "Maison des fleurs" };
  const card = { reconnect: false, programs: [{ active: true, threshold: 3, stamps: 1, reward: "Un café offert", conditions: "", locations: [], rewards: [] }] };
  let state: "unavailable" | "available" | "hidden" = "unavailable";
  await page.route("**/api/loyalty/identity**", route => route.fulfill({ json: { authenticated: true } }));
  await page.route("**/api/loyalty/card**", route => route.fulfill({ json: {
    ...card,
    programs: card.programs.map((program) => ({ ...program, stamps: state === "unavailable" ? 0 : state === "available" ? 2 : 1 })),
    ...(state === "unavailable" ? { googleWalletUnavailable: true } : {}),
    ...(state === "available" ? { googleWalletBadge: "/google-wallet-ajouter-fr.svg", googleWalletPrograms: [program] } : {}),
  } }));
  await page.route("**/api/loyalty/google-wallet", route => route.fulfill({ json: { status: "unknown" } }));
  await page.goto("/fidelite/" + identity);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const wallet = page.getByRole("region", { name: "Google Wallet" });
  await expect(page.getByText("0 / 3 tampons")).toBeVisible();
  await expect(page.getByText("Encore 3 tampons pour votre récompense.")).toBeVisible();
  await expectWalletOrder(page);
  await expect(wallet.getByRole("status")).toContainText("Vous pouvez toujours utiliser votre carte web.");
  await captureVisualAt1280(page, info, "google-wallet-options-indisponibles");
  state = "available";
  await wallet.getByRole("button", { name: "Réessayer Google Wallet" }).click();
  await expect(wallet.getByRole("button", { name: "Ajouter à Google Wallet" })).toBeVisible();
  await expect(wallet.getByText("Retrouvez votre carte directement dans Google Wallet.")).toBeVisible();
  await expect(page.getByText("Encore 1 tampon pour votre récompense.")).toBeVisible();
  await expect.poll(() => wallet.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: width === 1280 ? 720 : 844 });
    await assertNoPageOverflow(page);
    await expectWalletOrder(page);
    const block = await wallet.boundingBox();
    const badge = await wallet.locator("img").boundingBox();
    expect(Math.abs(block!.x + block!.width / 2 - badge!.x - badge!.width / 2)).toBeLessThan(2);
    if (width === 1280) {
      await captureVisualAt1280(page, info, "google-wallet-officiel");
      await page.screenshot({path: info.outputPath("google-wallet-officiel-ordinateur.png"), fullPage: true});
    }
    else await page.screenshot({path: info.outputPath("google-wallet-officiel-mobile.png"), fullPage: true});
  }
  state = "hidden";
  await page.reload();
  await expect(page.getByText("1 / 3 tampons")).toBeVisible();
  await expect(wallet).toHaveCount(0);
});
