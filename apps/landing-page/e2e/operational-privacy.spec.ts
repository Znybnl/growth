import {expect,test} from '@playwright/test';

test("les notices Canada restent accessibles depuis le jeu et dans les CGV @visual-1280", async ({ page }, info) => {
  for (const [width, height] of [[1280, 720], [1280, 600], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/confidentialite");
    await page.getByRole("navigation", { name: "Sommaire" }).getByRole("link", { name: "Canada", exact: true }).click();
    await expect(page).toHaveURL(/#canada$/);
    const notice = page.locator("#canada");
    await expect(notice.getByRole("heading", { name: "Canada", exact: true })).toBeInViewport();
    await expect(notice).toContainText("Commission d’accès à l’information");
    await expect(notice).toContainText("hors du Québec");
    const collection = notice.getByText(/L’accord facultatif concerne les actualités et les offres de l’établissement/);
    await collection.scrollIntoViewIfNeeded();
    await expect(collection).toBeInViewport();
    await expect(collection).toContainText("Celui-ci gère ses envois et les retraits d’accord.");
    await expect(collection).toContainText("la personne qui a créé l’établissement dans Okado");
    await expect(notice).toContainText("un prénom et un courriel");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`confidentialite-canada-${width}x${height}.png`) });

    await page.goto("/cgv");
    const dpa = page.getByRole("heading", { name: "Annexe Canada - Renseignements personnels" });
    await dpa.scrollIntoViewIfNeeded();
    await expect(dpa).toBeInViewport();
    await expect(page.getByText(/l’établissement organisateur détermine les fins de la collecte et gère ses propres envois promotionnels/)).toContainText("La personne qui a créé l’établissement dans Okado est le contact de confidentialité pour les joueurs.");
    await expect(page.getByText(/une entente écrite couvre ses conclusions/)).toBeVisible();
    const incidentNotice = page.getByText(/avise sans délai le responsable de la protection des renseignements personnels du Client/);
    await incidentNotice.scrollIntoViewIfNeeded();
    await expect(incidentNotice).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`dpa-canada-${width}x${height}.png`) });
  }
});

for(const size of [{width:1280,height:720},{width:1280,height:600},{width:390,height:844}]){
 test(`@visual-1280 notice de journalisation serveur ${size.width}x${size.height}`,async({page},testInfo)=>{
  await page.setViewportSize(size);await page.goto('/confidentialite');
  const notice=page.getByText('Pour diagnostiquer les pannes et assurer la fiabilité du service',{exact:false});
  await expect(notice).toContainText('Cette journalisation d’exploitation ne dépend pas du choix de cookies de mesure');
  await notice.scrollIntoViewIfNeeded();await expect(notice).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:testInfo.outputPath(`operational-privacy-${size.width}x${size.height}.png`)});
 });
}
