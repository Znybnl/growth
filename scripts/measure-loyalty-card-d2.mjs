import { chromium } from 'playwright';

// Requires the existing loyalty-visual-supabase.cjs localhost-only fixture.
// No real identity request, email, card or provider call is made.
const origin=process.env.D2_BASE_URL || 'http://127.0.0.1:3133';
const n=Number(process.env.D2_SAMPLES || 20);
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844}});
await context.addInitScript(() => {
 const observer = new MutationObserver(() => {
  if ([...document.querySelectorAll('p')].some(node => node.textContent?.trim() === '1 / 3 tampons' && node.getClientRects().length)) {
   window.__cardVisibleAt = performance.now(); observer.disconnect();
  }
 });
 observer.observe(document, { childList: true, subtree: true, characterData: true });
});
await context.route('**/api/loyalty/identity**', route=>route.fulfill({json:{authenticated:true}}));
await context.route('**/api/loyalty/card**', async route=>{
  await new Promise(resolve=>setTimeout(resolve,100));
  await route.fulfill({json:{reconnect:false,commerce:'Commerce fictif',programs:[{active:true,threshold:3,stamps:1,reward:'Récompense fictive',conditions:'',locations:['Commerce fictif'],rewards:[]}]}});
});
const page=await context.newPage();
const url=origin+'/fidelite/00000000-0000-4000-8000-000000000001';
await page.goto(url); await page.getByText('1 / 3 tampons').waitFor();
const first=[], visible=[], observed=[];
for(let i=0;i<n;i++) {
 const t=Date.now(); const response=await page.goto(url,{waitUntil:'domcontentloaded'});
 if(!response?.ok()) throw Error(`card HTTP ${response?.status()}`);
 await page.getByText('1 / 3 tampons').waitFor(); visible.push(Date.now()-t);
 observed.push(await page.evaluate(()=>window.__cardVisibleAt));
 first.push(await page.evaluate(()=>performance.getEntriesByType('navigation')[0].responseStart));
}
const summarize=a=>{a.sort((x,y)=>x-y);return {median:Math.round(a[Math.ceil(n*.5)-1]),p75:Math.round(a[Math.ceil(n*.75)-1]),p95:Math.round(a[Math.ceil(n*.95)-1])};};
console.log(JSON.stringify({fixture:'customer-card-100ms-mock',n,ttfb:summarize(first),visible:summarize(visible),domVisible:summarize(observed)}));
await browser.close();
