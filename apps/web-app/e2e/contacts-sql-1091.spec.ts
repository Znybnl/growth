import { expect,test,type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { assertNoPageOverflow,captureVisualAt1280,rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test.use({actionTimeout:15_000});
test.afterEach(async({context,baseURL})=>{const response=await context.request.post(`${baseURL}/dev/contacts-sql-1091/end`,{headers:{origin:baseURL!}});expect(response.status()).toBe(204);});

async function submitEditor(page:Page,buttonName:string) {
  const [response]=await Promise.all([
    page.waitForResponse(item=>item.request().method()==="POST" && new URL(item.url()).pathname==="/dev/contacts-sql-1091/create"),
    page.getByRole("dialog").getByRole("button",{name:buttonName,exact:true}).click(),
  ]);
  expect(response.status()).toBe(200);
}

test("@visual-1280 contacts SQL fictifs : recherche, fiche, ajout persistant et export",async({page,context,baseURL,browser},info)=>{
  // The flow includes dev compilation and two independent database sessions.
  // Capture actual visibility timings independently of the test time budget.
  test.setTimeout(240_000);
  await rejectAnalyticsForVisualTests(context,baseURL!);
  const requestUrls:string[]=[];page.on("request",request=>requestUrls.push(request.url()));
  const unexpected:string[]=[];
  await page.route(/\/api\/(auth\/signout|merchant\/email-alerts)/,route=>{unexpected.push(new URL(route.request().url()).pathname);return route.abort();});
  await page.goto("/dev/contacts-sql-1091");
  // A change from 127.0.0.1 to localhost loses both the consent choice and
  // the synthetic session cookie, even though both hosts reach this server.
  await expect.poll(()=>new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  const firstSession=(await context.cookies()).find(cookie=>cookie.name==="okado_demo_contacts_1091")?.value;
  expect(firstSession).toBeTruthy();
  await page.goto("/dev/contacts-sql-1091/start");
  expect((await context.cookies()).find(cookie=>cookie.name==="okado_demo_contacts_1091")?.value).toBe(firstSession);
  await expect.poll(async()=> (await context.cookies()).some(cookie=>cookie.name==="okado_analytics_consent" && decodeURIComponent(cookie.value).includes('"choice":"rejected"'))).toBe(true);
  await page.addStyleTag({content:"nextjs-portal { display: none !important; }"});
  await expect(page.getByText("Données fictives",{exact:true})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Contacts",exact:true})).toBeVisible();
  await page.getByLabel("Recherche").fill("");
  await Promise.all([
    page.waitForURL(url=>url.searchParams.get("source")==="all"),
    page.getByRole("button",{name:"Filtrer"}).click(),
  ]);
  await page.waitForLoadState("domcontentloaded");
  await expect.poll(()=>new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  await expect.poll(()=>page.locator("#merchant-navigation").evaluate(node=>(node as HTMLElement).inert)).toBe(true);
  await expect(page.getByRole("link",{name:"Exporter en CSV",exact:true}).locator("svg")).toBeVisible();
  await expect(page.getByRole("button",{name:"Ajouter un contact",exact:true})).toBeEnabled();
  await expect(page.getByRole("button",{name:"Ajouter un contact",exact:true}).locator("svg")).toBeVisible();
  const camille=page.getByRole("row",{name:/Camille Martin/});
  await expect(camille.getByRole("progressbar",{name:"Progression des tampons"})).toHaveAttribute("value","7");
  await expect(camille.getByRole("progressbar",{name:"Progression des tampons"})).toHaveAttribute("max","10");
  await expect(camille.getByText("Tampon ajouté",{exact:true})).toBeVisible();
  await expect(camille.getByText("Sans accord",{exact:true})).toBeVisible();
  await expect(camille.locator('[data-contact-source="game"]')).toHaveCSS("background-color","rgb(237, 244, 255)");
  await expect(camille.locator('[data-contact-source="manual"]')).toHaveCSS("background-color","rgb(241, 240, 244)");
  await page.addStyleTag({content:"nextjs-portal { display: none !important; }"});
  await captureVisualAt1280(page,info,"contacts-sql-liste");
  await captureVisualAt1280(page,info,"contacts-sql-liste",600);
  await page.setViewportSize({width:768,height:900});await page.waitForTimeout(500);await assertNoPageOverflow(page);
  await expect(page.getByRole("table")).toBeVisible();
  expect(await page.getByRole("table").evaluate(table=>table.getBoundingClientRect().right<=table.parentElement!.getBoundingClientRect().right+1)).toBe(true);
  await page.screenshot({path:info.outputPath("contacts-sql-tablette.png"),fullPage:true});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await assertNoPageOverflow(page);
  const filterToggle=page.getByRole("button",{name:"Filtres et tri"});
  await expect(filterToggle).toBeVisible();
  await filterToggle.click();
  await expect(page.getByLabel("Source",{exact:true})).toBeVisible();
  await page.screenshot({path:info.outputPath("contacts-sql-mobile.png"),fullPage:true});
  await filterToggle.click();
  await page.setViewportSize({width:1280,height:720});
  await page.getByRole("link",{name:"Suivant"}).click();
  await expect(page.getByText(/Page 2 sur/)).toBeVisible();
  await page.getByRole("link",{name:"Précédent"}).click();
  await expect(page.getByLabel("Source",{exact:true}).locator("option[value=loyalty]")).not.toHaveAttribute("disabled","");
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
  await page.getByRole("button",{name:"Ajouter un contact"}).click();
  const editor=page.getByRole("dialog");
  await expect(editor.getByLabel("Adresse e-mail")).toBeFocused();
  await editor.getByRole("button",{name:"Créer le contact"}).click();
  await expect(editor.getByRole("alert")).toBeVisible();
  const email=`sql${Date.now()}@example.test`;
  await editor.getByLabel("Adresse e-mail").fill(email);
  await editor.getByLabel("Prénom").fill("Élise");
  await editor.getByLabel(/^Nom/).fill("Lefèvre");
  await page.keyboard.press("Escape");
  await expect(editor.getByText("Abandonner les modifications en cours", {exact:false})).toBeVisible();
  await editor.getByRole("button",{name:"Continuer la saisie"}).click();
  await captureVisualAt1280(page,info,"contacts-b2-creation");
  await submitEditor(page,"Créer le contact");
  await expect(page.getByRole("heading",{name:"Élise Lefèvre",exact:true})).toBeVisible({timeout:15_000});
  await expect(page.getByText("Contact enregistré.",{exact:true})).toBeVisible();
  await page.getByRole("link",{name:/Retour aux contacts/}).click();
  await expect(page.getByRole("heading",{name:"Contacts",exact:true})).toBeVisible();
  await page.reload();
  await page.getByLabel("Source",{exact:true}).selectOption("all");
  await page.getByLabel("Recherche").fill(email);
  await page.getByRole("button",{name:"Filtrer"}).click();
  await expect(page).not.toHaveURL(/example\.test/);
  await expect(page.getByRole("table").getByText(email)).toBeVisible();
  await expect(page.locator('[data-contacts-reader="projection"]')).toBeVisible();
  const download=page.waitForEvent("download");
  await page.getByRole("link",{name:"Exporter en CSV",exact:true}).click();
  const file=await download;
  expect(file.suggestedFilename()).toBe("contacts-fictifs.csv");
  expect(await readFile((await file.path())!,"utf8")).toContain(email);
  await page.getByRole("button",{name:"Ajouter un contact"}).click();
  await editor.getByLabel("Adresse e-mail").fill("person@example.test");
  const b1Start=performance.now();
  await submitEditor(page,"Créer le contact");
  await expect(page.getByText("Contact enregistré.",{exact:true})).toBeVisible({timeout:15_000});
  await page.getByRole("link",{name:/Retour aux contacts/}).click();
  await page.getByLabel("Recherche").fill("Jean-Pierre");
  await page.getByRole("button",{name:"Filtrer"}).click();
  const mixed=page.getByRole("table").getByRole("row").filter({hasText:"person@example.test"});
  await expect(mixed.locator('[data-contact-source="manual"]')).toBeVisible();
  const visibilityMs=Math.round(performance.now()-b1Start);
  const freshness={manualCreationMs:visibilityMs,manualEditMs:0,gameMs:0,stampMs:0};
  await page.getByLabel("Source",{exact:true}).selectOption("manual");
  await page.getByLabel("Trier par",{exact:true}).selectOption("participations");
  await page.getByLabel("Recherche").fill("Jean-Pierre");
  await page.getByRole("button",{name:"Filtrer"}).click();
  await expect(mixed.locator('[data-contact-source="game"]')).toBeVisible();
  await expect(mixed.locator('[data-contact-source="manual"]')).toBeVisible();
  await expect(mixed.getByRole("cell",{name:"2 participations 1 gain",exact:true})).toBeVisible();
  await expect(page.locator('[data-contacts-reader="projection"]')).toBeVisible();
  await captureVisualAt1280(page,info,"contacts-b1-mixte");
  await mixed.getByRole("link",{name:"Jean",exact:true}).click();
  await expect(page.getByText("Prénom renseigné : Jean-Pierre")).toBeVisible();
  await page.getByRole("button",{name:"Modifier le contact"}).click();
  await expect(editor.getByText("Cette adresse est en lecture seule après la création du contact.")).toBeVisible();
  await expect(editor.getByText("person@example.test",{exact:true})).toBeVisible();
  await expect(editor.locator('input[name="email"]')).toHaveCount(0);
  await expect(editor.getByLabel("Prénom")).toBeFocused();
  await editor.getByLabel("Prénom").fill("Jean Baptiste");
  await captureVisualAt1280(page,info,"contacts-b2-modification");
  await captureVisualAt1280(page,info,"contacts-b2-modification",600);
  await page.setViewportSize({width:390,height:844});
  await expect(editor.getByText("person@example.test",{exact:true})).toBeVisible();
  await assertNoPageOverflow(page);
  await page.screenshot({path:info.outputPath("contacts-b2-modification-mobile.png")});
  const editStarted=performance.now();
  await submitEditor(page,"Enregistrer");
  await expect(page.getByRole("heading",{name:"Jean Baptiste",exact:true})).toBeVisible({timeout:15_000});
  await page.setViewportSize({width:1280,height:720});
  await page.getByRole("link",{name:/Retour aux contacts/}).click();
  await page.getByLabel("Recherche").fill("Jean Baptiste");
  await page.getByRole("button",{name:"Filtrer"}).click();
  await expect(page.locator('[data-contacts-reader="projection"]')).toBeVisible();
  await expect(mixed.getByRole("link",{name:"Jean Baptiste"})).toBeVisible();
  freshness.manualEditMs=Math.round(performance.now()-editStarted);
  await page.getByLabel("Recherche").fill("Jean-Pierre");
  await page.getByLabel("Source",{exact:true}).selectOption("all");
  await page.getByRole("button",{name:"Filtrer"}).click();
  await expect(mixed.locator('[data-contact-source="game"]')).toBeVisible();
  await expect(mixed.locator('[data-contact-source="manual"]')).toBeVisible();
  await expect(mixed.getByRole("cell",{name:"2 participations 1 gain",exact:true})).toBeVisible();
  await page.getByLabel("Recherche").fill("louise.robert@example.test");
  await page.getByLabel("Source",{exact:true}).selectOption("loyalty");
  await page.getByRole("button",{name:"Filtrer"}).click();
  const loyaltyOnly=page.getByRole("table").getByRole("row").filter({hasText:"louise.robert@example.test"});
  await expect(loyaltyOnly.getByText("3 / 10")).toBeVisible();
  await loyaltyOnly.getByRole("link").press("Enter");
  await expect(page.getByText("Lecture seule",{exact:true})).toBeVisible();
  await expect(page.getByText("Carte créée",{exact:true})).toBeVisible();
  await captureVisualAt1280(page,info,"contacts-b2-carte-seule");
  await page.getByRole("link",{name:/Retour aux contacts/}).click();
  await expect(loyaltyOnly.getByRole("link")).toBeFocused();
  await page.getByText("Actions de recette",{exact:true}).click();
  const stampStarted=performance.now();
  await page.getByRole("button",{name:/Ajouter un tampon fictif/}).click();
  const testCard=page.getByRole("table").getByRole("row").filter({hasText:"Camille Martin"});
  await expect(testCard.getByText("8 / 10")).toBeVisible();
  freshness.stampMs=Math.round(performance.now()-stampStarted);
  await testCard.getByRole("link",{name:"Camille Martin"}).click();
  await expect(page.getByText("Ajout manuel",{exact:true})).toBeVisible();
  await expect(page.getByText("Jeu",{exact:true})).toBeVisible();
  await page.getByRole("navigation",{name:"Filtrer l’historique"}).getByRole("link",{name:"Fidélité"}).click();
  await expect(page.getByText("Tampon ajouté",{exact:true})).toHaveCount(8);
  await expect(page.getByText("Participation enregistrée",{exact:true})).toHaveCount(0);
  await captureVisualAt1280(page,info,"contacts-b2-fiche-mixte");
  await page.getByText("Actions de recette",{exact:true}).click();
  const gameStarted=performance.now();
  await page.getByRole("button",{name:/Enregistrer une participation fictive/}).click();
  await expect(page.getByRole("table").getByRole("link",{name:"Jeu de recette",exact:true})).toBeVisible();
  freshness.gameMs=Math.round(performance.now()-gameStarted);
  await expect(page.locator('[data-contacts-reader="projection"]')).toBeVisible();
  await info.attach("b2-fraicheur-navigateur",{body:JSON.stringify(freshness),contentType:"application/json"});
  await page.getByText("Actions de recette",{exact:true}).click();
  await page.getByRole("button",{name:/Simuler une couverture historique manquante/}).click();
  await expect(page.getByText("Les résultats affichés sont partiels.",{exact:false})).toBeVisible();
  await expect(page.getByRole("link",{name:"Exporter en CSV",exact:true})).toHaveCount(0);
  await page.getByLabel("Recherche").fill("louise.robert@example.test");
  await page.getByLabel("Source",{exact:true}).selectOption("loyalty");
  await page.getByRole("button",{name:"Filtrer"}).click();
  await expect(page.getByRole("table").getByRole("link",{name:"louise.robert@example.test",exact:true})).toBeVisible();
  expect(requestUrls.every(url=>!url.includes("Jean-Pierre")&&!url.includes(email))).toBe(true);
  expect(unexpected).toEqual([]);
  const other=await browser.newContext({baseURL});
  try {
    await rejectAnalyticsForVisualTests(other,baseURL!);
    const otherPage=await other.newPage();await otherPage.goto("/dev/contacts-sql-1091");
    await otherPage.getByLabel("Recherche").fill(email);
    await otherPage.getByRole("button",{name:"Filtrer"}).click();
    await expect(otherPage.getByText("Aucun contact ne correspond à votre recherche.")).toBeVisible();
    await otherPage.getByLabel("Source",{exact:true}).selectOption("manual");
    await Promise.all([
      otherPage.waitForURL(url=>url.searchParams.get("source")==="manual"),
      otherPage.getByRole("button",{name:"Filtrer"}).click(),
    ]);
    await expect(otherPage.getByText("Aucun contact ne correspond à votre recherche.")).toBeVisible();
    await otherPage.getByRole("button",{name:"Ajouter un contact"}).click();
    const otherEmail=`autre${Date.now()}@example.test`;
    await otherPage.getByLabel("Adresse e-mail").fill(otherEmail);
    await submitEditor(otherPage,"Créer le contact");
    await expect(otherPage.getByText("Contact enregistré.",{exact:true})).toBeVisible({timeout:15_000});
    await otherPage.getByRole("link",{name:/Retour aux contacts/}).click();
    await expect(otherPage.getByRole("heading",{name:"Contacts",exact:true})).toBeVisible();
    await page.bringToFront();
    const [reset]=await Promise.all([
      page.waitForResponse(item=>item.request().method()==="POST" && new URL(item.url()).pathname==="/dev/contacts-sql-1091/reset"),
      // Recreating an isolated SQL database on a cold Windows session can take over 15 seconds.
      page.getByRole("button",{name:"Réinitialiser mes données fictives"}).click({timeout:45_000}),
    ]);
    expect(reset.status()).toBe(303);
    await expect(page).toHaveURL(url=>url.pathname==="/dev/contacts-sql-1091" && url.search==="");
    await expect.poll(async()=> {
      const current=(await context.cookies()).find(cookie=>cookie.name==="okado_demo_contacts_1091")?.value;
      return Boolean(current && current!==firstSession);
    }).toBe(true);
    await expect(page.getByText("Les résultats affichés sont partiels.",{exact:false})).toHaveCount(0);
    await page.getByLabel("Source",{exact:true}).selectOption("manual");
    await page.getByLabel("Recherche").fill(email);
    await page.getByRole("button",{name:"Filtrer"}).click();
    await expect(page.getByText("Aucun contact ne correspond à votre recherche.")).toBeVisible();
    await otherPage.bringToFront();
    await otherPage.getByLabel("Recherche").fill(otherEmail);
    await otherPage.getByRole("button",{name:"Filtrer"}).click();
    await expect(otherPage.getByRole("table").getByText(otherEmail)).toBeVisible();
  } finally {
    expect((await other.request.post(`${baseURL}/dev/contacts-sql-1091/end`,{headers:{origin:baseURL!}})).status()).toBe(204);
    await other.close();
  }
});

test("Contacts historiques sur PostgreSQL natif",async({page,context,baseURL})=>{
  test.skip(!process.env.OKADO_CONTACTS_NATIVE_DEMO_PORT,"Recette PostgreSQL locale");
  test.setTimeout(180_000);
  await rejectAnalyticsForVisualTests(context,baseURL!);
  await page.goto("/dev/contacts-sql-1091?live=1");
  await expect(page.getByRole("row",{name:/Camille Martin/})).toBeVisible();
  await expect(page.getByRole("link",{name:"Exporter en CSV",exact:true})).toHaveCount(0);
  const search=page.getByLabel("Recherche");
  await search.fill("Jean-Pierre");
  const jean=page.getByRole("link",{name:"Jean",exact:true});
  await expect(jean).toBeVisible();
  await jean.click();
  await expect(page.getByRole("heading",{name:"Jean",exact:true})).toBeVisible();
  await page.getByRole("link",{name:/Retour aux contacts/}).click();
  await expect(search).toHaveValue("Jean-Pierre");
  const filtered=page.waitForResponse(response=>new URL(response.url()).pathname.endsWith("/filter"));
  await search.fill("efface@example.test");
  expect((await (await filtered).json()).data.rows).toEqual([]);
  await expect(page.getByRole("link",{name:"Prénom fictif effacé",exact:true})).toHaveCount(0);
  const collected=page.waitForResponse(response=>new URL(response.url()).pathname.endsWith("/filter"));
  await search.fill("abandon@example.test");
  const {data:abandoned}=await (await collected).json();
  expect(abandoned.rows).toHaveLength(1);
  expect(abandoned.rows[0].participations).toBe(0);
  const exportResponse=await context.request.get("/dev/contacts-sql-1091/export");
  expect(exportResponse.status()).toBe(400);
  const started=Date.now();
  const added=await context.request.post("/dev/contacts-sql-1091/activity",{
    headers:{origin:baseURL!},form:{action:"game"},maxRedirects:0,
  });
  expect(added.status()).toBe(303);
  await page.goto("/dev/contacts-sql-1091?live=1");
  await expect(page.getByRole("link",{name:"Jeu de recette",exact:true})).toBeVisible();
  console.log(`Recette PostgreSQL, collecte vers affichage local: ${Date.now()-started} ms`);
});
