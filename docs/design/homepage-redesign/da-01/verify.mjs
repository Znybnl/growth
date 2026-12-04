import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { createServer } from "node:http";
const root = new URL("../../../../",import.meta.url);
const mime = {html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript",svg:"image/svg+xml",webp:"image/webp",woff2:"font/woff2",ttf:"font/ttf"};
const server = createServer(async (req,res) => {
  const relative = new URL(req.url,"http://localhost").pathname.slice(1);
  if (!relative.startsWith("docs/design/homepage-redesign/") && relative !== "apps/landing-page/src/app/dplus-foundations.css") return res.writeHead(404).end();
  try {
    const file = await readFile(new URL(relative,root));
    res.writeHead(200,{"content-type":mime[relative.split(".").pop()] ?? "application/octet-stream"}).end(file);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
const base = "http://127.0.0.1:"+server.address().port+"/docs/design/homepage-redesign/";

const output = new URL("./captures/", import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ reducedMotion: "reduce" });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("requestfailed", request => errors.push(request.url()));
const measurements = [];
try {
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base+"da-01/index.html");
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.addScriptTag({ path: fileURLToPath(new URL("../../../../node_modules/axe-core/axe.min.js", import.meta.url)) });
    const board = await page.evaluate(async () => ({
      overflow: document.documentElement.scrollWidth > innerWidth,
      palette: getComputedStyle(document.body).getPropertyValue("--dplus-violet").trim(),
      fonts: [...document.fonts].map(font => [font.family, font.status]),
      violations: (await window.axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}})).violations.map(item=>item.id),
    }));
    assert.equal(board.overflow, false);
    assert.equal(board.palette, "#6c00f6");
    assert.deepEqual(board.violations, []);
    assert.ok(board.fonts.every(([,status])=>status==="loaded"));
    await page.getByRole("button",{name:"Ticket"}).press("Enter");
    assert.equal(await page.getByRole("button",{name:"Ticket"}).getAttribute("aria-pressed"), "true");
    if (width === 1440 || width === 390) await page.screenshot({path:fileURLToPath(new URL(`planche-${width}.png`,output)),fullPage:true});
    await page.goto(base+"d-plus/mockup-complete/index.html");
    const frames = await page.locator(".phone-frame").evaluateAll(async elements => {
      await Promise.all(elements.map(item=>{const img=item.querySelector("img");img.loading="eager";return img.decode();}));
      return elements.map(item => {
        const {width,height}=item.getBoundingClientRect();
        const img=item.querySelector("img");
        return {width,height,ratio:width/height,fit:getComputedStyle(img).objectFit};
      });
    });
    assert.equal(frames.length,2);
    for(const frame of frames){
      assert.ok(Math.abs(frame.ratio - 9/19.5)<.004, JSON.stringify(frame));
      assert.equal(frame.fit,"contain");
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow,false);
    if(width===1440 || width===390){
      for(const [name,selector] of [["hero","#hero"],["personnalisation",".merchant-editor"]]){
        await page.locator(selector).screenshot({path:fileURLToPath(new URL(`${name}-${width}.png`,output))});
      }
    }
    measurements.push({width,board,frames,overflow});
  }
  assert.deepEqual(errors,[]);
  await writeFile(new URL("recette.json",output), JSON.stringify({measurements,errors},null,2)+"\n");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
