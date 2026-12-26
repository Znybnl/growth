import { expect, test } from "@playwright/test";

test("les entrées au défilement suivent la maquette sur ordinateur et mobile", async ({ page, context, baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "les deux formats sont contrôlés dans ce test");
  await context.addCookies([{ name: "okado_analytics_consent", value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "rejected", decidedAt: Date.now() })), url: baseURL! }]);
  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const target = page.locator("#suivi header[data-scroll-reveal]");
    await expect(target).toHaveAttribute("data-scroll-reveal-state", "pending");
    await expect(target).toHaveCSS("opacity", "0");
    expect(await target.evaluate(el => getComputedStyle(el).transform)).toBe("matrix(1, 0, 0, 1, 0, 34)");
    expect(await target.evaluate(el => getComputedStyle(el).transitionDuration)).toBe("0.8s, 0.9s");
    await target.scrollIntoViewIfNeeded();
    await expect(target).toHaveAttribute("data-scroll-reveal-state", "visible");
    await expect(target).toHaveCSS("opacity", "1");
    await page.screenshot({ path: info.outputPath(`reveal-${viewport.width}.png`) });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(target).toHaveAttribute("data-scroll-reveal-state", "visible");
  }
});

test("la réduction des animations et l’absence de JavaScript laissent le contenu visible", async ({ page, browser, baseURL }, info) => {
  test.skip(info.project.name !== "desktop", "comportement indépendant du format");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const target = page.locator("#suivi header[data-scroll-reveal]");
  await expect(target).not.toHaveAttribute("data-scroll-reveal-state", "pending");
  await expect(target).toHaveCSS("opacity", "1");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await expect(target).toHaveAttribute("data-scroll-reveal-state", "pending");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(target).toHaveAttribute("data-scroll-reveal-state", "visible");
  await expect(target).toHaveCSS("opacity", "1");
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const noJsPage = await context.newPage();
  await noJsPage.goto("/");
  await expect(noJsPage.locator("#suivi header[data-scroll-reveal]")).toHaveCSS("opacity", "1");
  await context.close();
});
