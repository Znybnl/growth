import {expect, test} from "@playwright/test";
import {captureVisualAt1280, rejectAnalyticsForVisualTests, assertNoPageOverflow} from "./helpers/visual-1280";

for (const width of [390,1280]) test(`${width===1280 ? "@visual-1280 " : ""}Réexamen Stripe en Supervision à ${width}px`,async({page,context,baseURL},info)=>{
  await rejectAnalyticsForVisualTests(context,baseURL!);
  await page.route(/https:\/\//,route=>route.abort());
  let requests=0;
  await page.route("**/api/admin/stripe-billing/review/evt_fixture",async route=>{
    expect(route.request().method()).toBe("POST");requests++;
    await route.fulfill({status:202,json:{queued:true}});
  });
  await page.setViewportSize({width,height:720});
  await page.goto("/dev/support-monitoring?shell=1&stripeReview=1");
  await expect(page.getByText("Paiement à rapprocher")).toBeVisible();
  const button=page.getByRole("button",{name:"Relancer le calcul"});
  await button.scrollIntoViewIfNeeded();
  if(width===1280) for(const height of [720,600]) await captureVisualAt1280(page,info,"stripe-reexamen",height);
  await assertNoPageOverflow(page);
  await button.click();
  await expect.poll(()=>requests).toBe(1);
});
