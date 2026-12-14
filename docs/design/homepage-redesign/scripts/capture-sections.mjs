import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const here=dirname(fileURLToPath(import.meta.url));
const out=resolve(here,"../baseline",process.env.OKADO_CAPTURE_ID||"pr-909");
const url=process.env.OKADO_PREVIEW_URL;
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1,reducedMotion:"reduce"});
await page.context().addCookies([{name:"okado_analytics_consent",value:encodeURIComponent(JSON.stringify({version:"2026-10-15",choice:"rejected",decidedAt:Date.now()})),url}]);
await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
await page.waitForSelector("main section");
await page.evaluate(async()=>{await document.fonts.ready;[...document.images].forEach(i=>i.loading="eager");await Promise.race([Promise.all([...document.images].map(i=>i.decode().catch(()=>undefined))),new Promise(r=>setTimeout(r,10000))])});
await page.addStyleTag({content:"header,[role=banner]{visibility:hidden!important}"});
const locator=page.locator("main > section, main > aside");
const sections=await locator.evaluateAll(nodes=>nodes.map((n,i)=>({index:i+1,heading:n.querySelector("h1,h2,h3")?.innerText?.trim().replace(/\s+/g," ")||"Réassurance"})));
for(const width of [1440,390]){
 await page.setViewportSize({width,height:width===1440?1000:844});
 for(const s of sections){
  const png=await locator.nth(s.index-1).screenshot({animations:"disabled",type:"png",timeout:20000});
  const file=resolve(out,"section-"+String(s.index).padStart(2,"0")+"-"+width+".webp");
  await sharp(png).webp({quality:76,effort:5}).toFile(file);
 }
 console.log("Captured isolated sections "+width);
}
await writeFile(resolve(out,"sections-manifest.json"),JSON.stringify({sections,viewportWidths:[1440,390],stickyHeaderHidden:true},null,2));
await browser.close();

