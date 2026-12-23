import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280 } from "./helpers/visual-1280";

test.skip(process.env.OKADO_LOYALTY_E2E !== "true", "Requires an isolated synthetic loyalty server");
test("@visual-1280 carte et récompense sur ordinateur et mobile", async ({ page }, info) => {
  await page.route("**/api/loyalty/identity**", route => route.fulfill({ json: { authenticated: true } }));
  await page.route("**/api/loyalty/card**", route => route.fulfill({ json: { reconnect: false, commerce: "Maison des fleurs", programs: [{
    active: true, threshold: 10, stamps: 4, reward: "Un café offert", conditions: "Lors de votre prochaine visite.",
    locations: ["Café des fleurs"], rewards: [{ terms: { reward: "Une boisson offerte", conditions: "Sur présentation de la carte." }, awardedAt: "2026-01-02T00:00:00Z" }],
  }] } }));
  await page.goto("/fidelite/00000000-0000-4000-8000-000000000001");
  await expect(page.getByText("4 / 10 tampons")).toBeVisible();
  await expect(page.getByText("Une boisson offerte")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ajouter à Apple Wallet" })).toHaveCount(0);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await captureVisualAt1280(page, info, "carte");
  await page.getByRole("button", { name: "Se déconnecter" }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("carte-mobile.png"), fullPage: true });
});

test("@visual-1280 carte cliente avec capacité Wallet synthétique", async ({ page }, info) => {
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
  const badge=`data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="190" height="60"><rect width="190" height="60" rx="8" fill="black"/><text x="8" y="35" fill="white" font-size="13">Badge Google synthétique</text></svg>').toString("base64")}`;
  const apple=`data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="190" height="60"><rect width="190" height="60" rx="8" fill="black"/><text x="8" y="35" fill="white" font-size="13">Badge Apple synthétique</text></svg>').toString("base64")}`;
  await page.route("**/api/loyalty/identity**", route=>route.fulfill({json:{authenticated:true}}));
  await page.route("**/api/loyalty/card**", route=>route.fulfill({json:{reconnect:false,commerce:"Maison des fleurs",appleWalletBadge:apple,appleWalletPrograms:[{id:"00000000-0000-4000-8000-000000000003",name:"Maison des fleurs"}],googleWalletBadge:badge,googleWalletPrograms:[{id:"00000000-0000-4000-8000-000000000003",name:"Maison des fleurs"}],programs:[{active:true,threshold:10,stamps:4,reward:"Un café offert",conditions:"Sur place",locations:["Maison des fleurs"],rewards:[]}]}}));
  let requests=0;
  await page.route("**/api/loyalty/google-wallet", route=>{requests++;return requests===1?route.fulfill({status:503,json:{error:"Indisponible"}}):route.fulfill({json:{url:"https://pay.google.com/gp/v/save/synthetic"}});});
  await page.route("https://pay.google.com/gp/v/save/**",route=>route.fulfill({status:200,body:"Fournisseur synthétique"}));
  await page.goto("/fidelite/00000000-0000-4000-8000-000000000001"); await page.addStyleTag({content:"nextjs-portal { display: none !important; }"});
  const button=page.getByRole("button",{name:"Ajouter à Google Wallet"}); await expect(button).toBeVisible(); await expect(page.getByRole("button",{name:"Ajouter à Apple Wallet"})).toBeVisible();
  await captureVisualAt1280(page,info,"carte-google-wallet");
  await page.setViewportSize({width:390,height:844}); await assertNoPageOverflow(page);
  const mobile=info.outputPath("carte-google-wallet-mobile.png");await page.screenshot({path:mobile,fullPage:true});await info.attach("google-mobile",{path:mobile,contentType:"image/png"});
  await button.click(); await expect(page.getByRole("alert").filter({hasText:"Carte Google Wallet indisponible"})).toBeVisible();
  const error=info.outputPath("carte-google-wallet-erreur-mobile.png");await page.screenshot({path:error,fullPage:true});await info.attach("google-erreur-mobile",{path:error,contentType:"image/png"});
  await page.setViewportSize({width:1280,height:720}); await captureVisualAt1280(page,info,"carte-google-wallet-erreur");
  await button.click(); await expect(page).toHaveURL("https://pay.google.com/gp/v/save/synthetic"); expect(requests).toBe(2);
});
