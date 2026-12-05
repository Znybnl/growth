import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile, stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const out=resolve(dirname(fileURLToPath(import.meta.url)),"../baseline",process.env.OKADO_CAPTURE_ID||"pr-909");
const url=process.env.OKADO_PREVIEW_URL;
if(!url) throw new Error("Set OKADO_PREVIEW_URL.");
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({deviceScaleFactor:1,reducedMotion:"reduce"});
const page=await context.newPage();
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
await page.waitForSelector("main section",{timeout:30000});
await page.evaluate(async()=>{
  await document.fonts.ready;
  const images=[...document.images];
  images.forEach(i=>i.loading="eager");
  await Promise.race([Promise.all(images.map(i=>i.decode().catch(()=>undefined))),new Promise(r=>setTimeout(r,12000))]);
});
await page.waitForTimeout(500);
const sizes=[[1920,1080],[1440,1000],[1280,900],[1024,900],[768,1024],[390,844],[320,760]];
const shots=[];
for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  await page.waitForTimeout(180);
  const png=await page.screenshot({fullPage:true,animations:"disabled",type:"png"});
  const file=resolve(out,"homepage-"+width+"-full.webp");
  await sharp(png).webp({quality:74,effort:5}).toFile(file);
  shots.push({file:file.split(/[\\/]/).pop(),width,height,bytes:(await stat(file)).size});
  console.log("Captured full page "+width+"px");
}
const sections=await page.locator("main > section, main > aside").evaluateAll(nodes=>nodes.map((n,index)=>({index,tag:n.tagName.toLowerCase(),id:n.id||null,heading:n.querySelector("h1,h2,h3")?.innerText?.trim().replace(/\s+/g," ")||"Réassurance",className:typeof n.className==="string"?n.className:""})));
for(const width of [1440,390]){
  await page.setViewportSize({width,height:width===1440?1000:844});
  for(const s of sections){
    const png=await page.locator("main > section, main > aside").nth(s.index).screenshot({animations:"disabled",type:"png",timeout:20000});
    const name="section-"+String(s.index+1).padStart(2,"0")+"-"+width+".webp";
    const file=resolve(out,name);
    await sharp(png).webp({quality:76,effort:5}).toFile(file);
    shots.push({file:name,width,section:s.heading,bytes:(await stat(file)).size});
  }
  console.log("Captured "+sections.length+" sections at "+width+"px");
}
const consent=await page.locator("#okado-cookie-preferences").count();
const consentVisible=consent?await page.locator("#okado-cookie-preferences").isVisible():false;
if(consentVisible){
  const png=await page.locator("#okado-cookie-preferences").screenshot({animations:"disabled",type:"png"});
  await sharp(png).webp({quality:80}).toFile(resolve(out,"consent-preferences-open.webp"));
}
const report={url:new URL(url).origin,capturedAt:new Date().toISOString(),viewportSizes:sizes,sections,consentPreferencesRendered:Boolean(consent),consentPreferencesVisible:consentVisible,pageErrors:errors,screenshots:shots};
await writeFile(resolve(out,"manifest.json"),JSON.stringify(report,null,2));
if(!consent) await writeFile(resolve(out,"consent-state.md"),"# État de la mesure et du panneau de préférences\n\nLa prévisualisation contrôlée ne rend pas le composant de préférences d’audience (#okado-cookie-preferences) dans son environnement actuel. Aucune bannière n’a été simulée ni ajoutée à la page. Les captures représentent donc l’état réellement livré par le commit de la PR. Le mécanisme de mesure cookieless et les limites de mesure complémentaire sont documentés dans docs/ANALYTICS_TRACKING.md et doivent être validés selon l’environnement configuré.\n");
await browser.close();
console.log(JSON.stringify({sectionCount:sections.length,consentPreferencesRendered:Boolean(consent),pageErrors:errors,screenshotCount:shots.length}));

