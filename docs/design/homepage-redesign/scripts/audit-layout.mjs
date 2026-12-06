import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const out=resolve(dirname(fileURLToPath(import.meta.url)),"../baseline",process.env.OKADO_CAPTURE_ID||"pr-909");
const url=process.env.OKADO_PREVIEW_URL;
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
await page.evaluate(()=>document.fonts.ready);
await page.waitForTimeout(500);
const result=[];
for(const width of [1920,1440,1280,1024,768,390,320]){
 await page.setViewportSize({width,height:width<500?844:1000});
 const metrics=await page.evaluate(()=>({
  viewport:innerWidth,
  documentWidth:document.documentElement.scrollWidth,
  horizontalOverflow:document.documentElement.scrollWidth>innerWidth,
  documentHeight:document.documentElement.scrollHeight,
  titleFont:getComputedStyle(document.querySelector("h1")).fontFamily,
  h1Size:getComputedStyle(document.querySelector("h1")).fontSize,
  contentWidth:Math.round(document.querySelector("main").getBoundingClientRect().width),
  sections:[...document.querySelectorAll("main > section, main > aside")].map((e,i)=>({
   index:i+1,kind:e.tagName.toLowerCase(),id:e.id||null,
   heading:(e.querySelector("h1,h2,h3")?.innerText||"Réassurance").trim().replace(/\\s+/g," "),
   x:Math.round(e.getBoundingClientRect().x),width:Math.round(e.getBoundingClientRect().width),height:Math.round(e.getBoundingClientRect().height),
   background:getComputedStyle(e).backgroundColor
  }))
 }));
 result.push(metrics);
}
await writeFile(resolve(out,"layout-measurements.json"),JSON.stringify(result,null,2));
await browser.close();
console.log(JSON.stringify(result.map(m=>({viewport:m.viewport,documentWidth:m.documentWidth,horizontalOverflow:m.horizontalOverflow,documentHeight:m.documentHeight,contentWidth:m.contentWidth,h1Size:m.h1Size,sections:m.sections.length})),null,2));

