import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const out=resolve(dirname(fileURLToPath(import.meta.url)),"../baseline/production");
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1,reducedMotion:"reduce"});
await page.goto("https://www.okado.app/",{waitUntil:"domcontentloaded",timeout:60000});
await page.waitForSelector("#okado-cookie-preferences",{timeout:30000});
await page.evaluate(async()=>{await document.fonts.ready;[...document.images].forEach(i=>i.loading="eager");await Promise.race([Promise.all([...document.images].map(i=>i.decode().catch(()=>undefined))),new Promise(r=>setTimeout(r,12000))])});
const before=await page.locator("#okado-cookie-preferences").isVisible();
const bannerPng=await page.screenshot({fullPage:false,animations:"disabled",type:"png"});
await sharp(bannerPng).webp({quality:76,effort:5}).toFile(resolve(out,"consent-open-1440-viewport.webp"));
await page.setViewportSize({width:390,height:844});
await page.waitForTimeout(100);
const mobilePng=await page.screenshot({fullPage:false,animations:"disabled",type:"png"});
await sharp(mobilePng).webp({quality:76,effort:5}).toFile(resolve(out,"consent-open-390-viewport.webp"));
await page.getByRole("button",{name:"Refuser"}).click();
await page.waitForTimeout(250);
const after=await page.locator("#okado-cookie-preferences").isVisible().catch(()=>false);
const sizes=[[1920,1080],[1440,1000],[1280,900],[1024,900],[768,1024],[390,844],[320,760]];
const shots=[];
for(const [width,height] of sizes){
 await page.setViewportSize({width,height});
 const png=await page.screenshot({fullPage:true,animations:"disabled",type:"png"});
 const file=resolve(out,"no-preferences/homepage-"+width+"-full.webp");
 await mkdir(dirname(file),{recursive:true});
 await sharp(png).webp({quality:74,effort:5}).toFile(file);
 shots.push({width,height,file:file.split(/[\\/]/).slice(-2).join("/")});
}
await page.addStyleTag({content:"header,[role=banner]{visibility:hidden!important}"});
const nodes=page.locator("main > section, main > aside");
const sections=await nodes.evaluateAll(es=>es.map((e,i)=>({i,heading:e.querySelector("h1,h2,h3")?.innerText?.trim().replace(/\s+/g," ")||"Réassurance"})));
for(const width of [1440,390]){
 await page.setViewportSize({width,height:width===1440?1000:844});
 for(const s of sections){
  const png=await nodes.nth(s.i).screenshot({animations:"disabled",type:"png",timeout:20000});
  const file=resolve(out,"no-preferences/section-"+String(s.i+1).padStart(2,"0")+"-"+width+".webp");
  await sharp(png).webp({quality:76,effort:5}).toFile(file);
 }
}
await writeFile(resolve(out,"consent-states.json"),JSON.stringify({url:"https://www.okado.app/",capturedAt:new Date().toISOString(),preferencesVisibleBefore:before,preferencesVisibleAfterRefusal:after,choice:"Refuser",cookieValueNotRecorded:true,viewportScreenshots:["consent-open-1440-viewport.webp","consent-open-390-viewport.webp"],fullPageNoPreferences:shots,sectionsNoPreferences:sections},null,2));
await browser.close();
console.log(JSON.stringify({preferencesVisibleBefore:before,preferencesVisibleAfterRefusal:after,fullPageWidths:shots.map(s=>s.width),sections:sections.length}));
