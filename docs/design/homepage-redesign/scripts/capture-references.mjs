import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir, writeFile, stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const out=resolve(dirname(fileURLToPath(import.meta.url)),"../baseline/references");
await mkdir(out,{recursive:true});
const sites=[
 {id:"typeform",url:"https://www.typeform.com/"},
 {id:"shopify",url:"https://www.shopify.com/"},
 {id:"canva",url:"https://www.canva.com/"},
 {id:"square",url:"https://squareup.com/us/en"}
];
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({deviceScaleFactor:1,reducedMotion:"reduce"});
const results=[];
for(const site of sites){
 const page=await context.newPage();
 const errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 let finalUrl=site.url,title="",failure=null;
 try{
  await page.goto(site.url,{waitUntil:"domcontentloaded",timeout:45000});
  await page.waitForTimeout(1000);
  await page.evaluate(async()=>{await document.fonts.ready;});
  finalUrl=page.url(); title=await page.title();
  for(const [width,height] of [[1440,1000],[390,844]]){
   await page.setViewportSize({width,height});
   await page.waitForTimeout(250);
   const png=await page.screenshot({fullPage:false,animations:"disabled",type:"png"});
   const file=resolve(out,site.id+"-"+width+".webp");
   await sharp(png).webp({quality:72,effort:5}).toFile(file);
   results.push({site:site.id,url:finalUrl,title,width,file:file.split(/[\\/]/).pop(),bytes:(await stat(file)).size,errors});
   console.log("Captured "+site.id+" "+width);
  }
 }catch(e){failure=e.message;results.push({site:site.id,url:finalUrl,title,failure,errors});console.log("Capture failed "+site.id+": "+failure);}
 await page.close();
}
await writeFile(resolve(out,"manifest.json"),JSON.stringify(results,null,2));
await browser.close();
console.log(JSON.stringify(results.map(r=>({site:r.site,width:r.width||null,failed:!!r.failure,title:r.title})),null,2));
