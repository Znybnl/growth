import { expect,test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { assertNoPageOverflow,captureVisualAt1280,rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test.afterEach(async({context,baseURL})=>{const response=await context.request.post(`${baseURL}/dev/contacts-sql-1091/end`,{headers:{origin:baseURL!}});expect(response.status()).toBe(204);});

test("@visual-1280 contacts SQL fictifs : recherche, fiche, ajout persistant et export",async({page,context,baseURL,browser},info)=>{
  test.setTimeout(120_000);
  await rejectAnalyticsForVisualTests(context,baseURL!);
  const requestUrls:string[]=[];page.on("request",request=>requestUrls.push(request.url()));
  const unexpected:string[]=[];
  await page.route(/\/api\/(auth\/signout|merchant\/email-alerts)/,route=>{unexpected.push(new URL(route.request().url()).pathname);return route.abort();});
  await page.goto("/dev/contacts-sql-1091");
  // A change from 127.0.0.1 to localhost loses both the consent choice and
  // the synthetic session cookie, even though both hosts reach this server.
  await expect.poll(()=>new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  await expect.poll(async()=> (await context.cookies()).some(cookie=>cookie.name==="okado_analytics_consent" && decodeURIComponent(cookie.value).includes('"choice":"rejected"'))).toBe(true);
  await page.addStyleTag({content:"nextjs-portal { display: none !important; }"});
  await expect(page.getByText(/base PGlite temporaire/)).toBeVisible();
  await expect(page.getByRole("heading",{name:"Contacts",exact:true})).toBeVisible();
  await page.getByLabel("Recherche").fill("");
  await page.getByRole("button",{name:"Filtrer"}).click();
  await expect.poll(()=>new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  await expect(page.locator("#merchant-navigation")).toHaveAttribute("inert","");
  await captureVisualAt1280(page,info,"contacts-sql-liste");
  await captureVisualAt1280(page,info,"contacts-sql-liste",600);
  await page.setViewportSize({width:768,height:900});await page.waitForTimeout(500);await assertNoPageOverflow(page);
  await page.screenshot({path:info.outputPath("contacts-sql-tablette.png"),fullPage:true});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await assertNoPageOverflow(page);
  await page.screenshot({path:info.outputPath("contacts-sql-mobile.png"),fullPage:true});
  await page.setViewportSize({width:1280,height:720});
  await page.getByRole("link",{name:"Suivant"}).click();
  await expect(page.getByText(/Page 2 sur/)).toBeVisible();
  await page.getByRole("link",{name:"Précédent"}).click();
  await expect(page.getByLabel("Source",{exact:true}).locator("option[value=loyalty]")).toHaveAttribute("disabled","");
  await page.getByLabel("Source",{exact:true}).selectOption("game");
  await page.getByLabel("Recherche").fill("Jean-Pierre");
  await page.getByRole("button",{name:"Filtrer"}).click();
  await expect(page).not.toHaveURL(/Jean-Pierre/);
  const jean=page.getByRole("table").getByRole("link",{name:"Jean",exact:true});
  await expect(jean).toBeVisible();
  await captureVisualAt1280(page,info,"contacts-sql-projection-jeu");
  await jean.click();
  await expect(page.getByText("Prénom renseigné : Jean-Pierre")).toBeVisible();
  const detailUrl=new URL(page.url());
  expect(detailUrl.pathname).toMatch(/^\/dev\/contacts-sql-1091\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  expect(detailUrl.href).not.toContain("person@example.test");
  await captureVisualAt1280(page,info,"contacts-sql-fiche");
  await captureVisualAt1280(page,info,"contacts-sql-fiche",600);
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await assertNoPageOverflow(page);
  await page.screenshot({path:info.outputPath("contacts-sql-fiche-mobile.png"),fullPage:true});
  await page.setViewportSize({width:1280,height:720});
  await page.getByRole("link",{name:/Retour aux contacts/}).click();
  await expect(page.getByLabel("Recherche")).toHaveValue("Jean-Pierre");
  await page.getByRole("link",{name:"Ajouter un contact"}).click();
  const email=`sql${Date.now()}@example.test`;
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByRole("button",{name:"Ajouter le contact"}).click();
  await expect(page).toHaveURL(/\/dev\/contacts-sql-1091$/);
  await expect.poll(()=>new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  await page.reload();
  await page.getByLabel("Recherche").fill(email);
  await page.getByRole("button",{name:"Filtrer"}).click();
  await expect(page).not.toHaveURL(/example\.test/);
  await expect(page.getByRole("table").getByText(email)).toBeVisible();
  const download=page.waitForEvent("download");
  await page.getByRole("link",{name:"Exporter",exact:true}).click();
  const file=await download;
  expect(file.suggestedFilename()).toBe("contacts-fictifs.csv");
  expect(await readFile((await file.path())!,"utf8")).toContain(email);
  expect(requestUrls.every(url=>!url.includes("Jean-Pierre")&&!url.includes(email))).toBe(true);
  expect(unexpected).toEqual([]);
  const other=await browser.newContext({baseURL});
  try {
    await rejectAnalyticsForVisualTests(other,baseURL!);
    const otherPage=await other.newPage();await otherPage.goto("/dev/contacts-sql-1091");
    await otherPage.getByLabel("Recherche").fill(email);
    await otherPage.getByRole("button",{name:"Filtrer"}).click();
    await expect(otherPage.getByText("Aucun contact accessible ne correspond à votre recherche ; d’autres données sont indisponibles.")).toBeVisible();
    await otherPage.getByLabel("Source",{exact:true}).selectOption("manual");
    await otherPage.getByRole("button",{name:"Filtrer"}).click();
    await expect(otherPage.getByText("Aucun contact ne correspond à votre recherche.")).toBeVisible();
  } finally {
    expect((await other.request.post(`${baseURL}/dev/contacts-sql-1091/end`,{headers:{origin:baseURL!}})).status()).toBe(204);
    await other.close();
  }
});
