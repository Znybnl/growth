import { expect, test } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test("@visual-1280 habilitations pilotes : formulaire, tableau, confirmation et erreur",async({page,context,baseURL},info)=>{
 await rejectAnalyticsForVisualTests(context,baseURL!);
 await page.route(/https:\/\//,route=>route.abort());
 await page.route("**/api/**",route=>route.fulfill({json:{}}));
 let state="active",fail=false,posts=0;
 let release!: () => void;
 const pending = new Promise<void>(resolve => { release = resolve; });
 await page.route("**/api/admin/loyalty-pilots",async route=>{
  if(route.request().method()==="POST") {posts++; if(posts===1) await pending; if(fail) return route.fulfill({status:503,json:{error:"Indisponible"}});state=route.request().postDataJSON().state; return route.fulfill({json:{ok:true}});}
  return route.fulfill({json:{authorizations:[{workspaceId:"demo",scopeId:"00000000-0000-4000-8000-000000000001",scopeName:"Maison Douceur",locationId:"site-a",locationName:"Maison Douceur Centre",state,changedAt:"2026-01-01T00:00:00Z",actorId:"admin-test",previousState:null,history:[{actorId:"admin-test",previousState:null,newState:state,changedAt:"2026-01-01T00:00:00Z"}]}]}});
 });
 await page.goto('/dev/loyalty-pilot-admin');
 await expect(page.getByRole('heading',{name:'Pilotes fidélité'})).toBeVisible();
 await page.addStyleTag({content:'nextjs-portal { display: none !important; }'});
 await captureVisualAt1280(page,info,'pilote-tableau'); await captureVisualAt1280(page,info,'pilote-tableau',600);
 await page.getByText('Historique récent').click(); await expect(page.getByText(/Création → Habilité/)).toBeVisible();
 await captureVisualAt1280(page,info,'pilote-historique'); await page.getByText('Historique récent').click();
 await expect(page.getByRole('button',{name:'Suspendre'})).toBeVisible();
 page.once('dialog',dialog=>dialog.dismiss()); await page.getByRole('button',{name:'Suspendre'}).click(); expect(posts).toBe(0);
 page.once('dialog',dialog=>dialog.accept()); await page.getByRole('button',{name:'Suspendre'}).click();
 try {
  await expect(page.getByRole('button',{name:'Suspension…'})).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('Suspension…');
  await expect(page.getByText(/État : Habilité/)).toBeVisible();
  expect(posts).toBe(1);
  await captureVisualAt1280(page,info,'pilote-suspension-en-cours');
 } finally { release(); }
 await expect(page.getByText(/État : Suspendu/)).toBeVisible();
 fail=true; page.once('dialog',dialog=>dialog.accept()); await page.getByRole('button',{name:'Réactiver'}).click();
 await expect(page.getByRole('status')).toContainText('Modification impossible'); await captureVisualAt1280(page,info,'pilote-erreur');
 await page.setViewportSize({width:390,height:844}); await expect(page.locator('#merchant-navigation')).toBeHidden(); await page.waitForTimeout(400);
 await page.locator('main').evaluate(element=>{element.scrollTop=0;}); await assertNoPageOverflow(page);
 const path=info.outputPath('pilote-mobile.png'); await page.screenshot({path,fullPage:true}); await info.attach('mobile',{path,contentType:'image/png'});
 await page.getByRole('button',{name:'Réactiver'}).scrollIntoViewIfNeeded();
 await expect(page.getByRole('button',{name:'Réactiver'})).toBeVisible();
 const actions=info.outputPath('pilote-mobile-actions.png'); await page.screenshot({path:actions,fullPage:false}); await info.attach('mobile-actions',{path:actions,contentType:'image/png'});
});
