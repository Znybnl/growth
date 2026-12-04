import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: {width:390,height:844}, hasTouch:true, isMobile:true });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
const outcomes = [];
try {
  await page.goto(new URL("../index.html", import.meta.url).href);
  const demo = page.locator("[data-demo-explorer]");
  for (const sector of ["restaurant","beauty","retail"]) {
    await demo.locator(`a[href="#demo-${sector}"]`).tap();
    await demo.getByRole("button",{name:"Ticket à gratter", exact:true}).tap();
    await demo.getByRole("button",{name:"Jouer", exact:true}).tap();
    await demo.getByRole("button",{name:"Jouer maintenant"}).tap();
    const canvas = demo.getByTestId("demo-scratch");
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent",{
      type, touchPoints:type==="touchEnd" ? [] : [{ x:box.x+box.width*x, y:box.y+box.height*y }],
    });
    await touch("touchStart",.05,.25);
    for (const y of [.25,.58,.82]) {
      for (let x=1;x<=9;x++) {
        if (await canvas.count() === 0) break;
        await touch("touchMove",x/10,y);
      }
    }
    await touch("touchEnd");
    const email = demo.getByRole("textbox",{name:"E-mail de démonstration"});
    await email.waitFor({timeout:5000});
    assert.equal(await email.getAttribute("readonly"), "");
    outcomes.push({sector, gesture:"touch", revealed:true});
  }
} finally {
  await browser.close();
}
await writeFile(new URL("../screenshots-delivery/touch-manifest.json",import.meta.url), JSON.stringify(outcomes,null,2)+"\n");
