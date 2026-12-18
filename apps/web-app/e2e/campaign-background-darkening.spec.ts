import { expect, test } from "@playwright/test";
import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
});

test("l’assombrissement suit le fond personnalisé dans les aperçus et les jeux publics, roue et ticket", async ({ page }) => {
  test.setTimeout(60_000);
  for (const [mode, template] of [
    ["preview", "classic"],
    ["public", "classic"],
    ["preview", "scratch-christmas-champagne"],
    ["public", "scratch-christmas-champagne"],
  ]) {
    for (const percent of [0, 35, 100]) {
      await page.goto(`/dev/template-rendering-proof?mode=${mode}&template=${template}&background=image&darken=${percent}`, { waitUntil: "domcontentloaded" });
      const expectedOpacity = String(percent / 100);
      if (mode === "preview" && template.startsWith("scratch-")) {
        const selectedBackground = page.getByTestId("selected-background-layer");
        if (percent === 0) await expect(selectedBackground).toHaveCSS("filter", "none");
        else await expect(selectedBackground).toHaveCSS("filter", `brightness(${1 - percent / 100})`);
        continue;
      }
      const actualBackground = mode === "preview"
        ? page.locator(".okado-preview-surface > div").first()
        : page.locator(".okado-public-experience");
      const readBackground = () => actualBackground.evaluate((element) => getComputedStyle(element).backgroundImage);
      const assertion = expect.poll(readBackground, { message: `${mode} / ${template} / ${percent} %` });
      if (percent === 0) await assertion.not.toContain("linear-gradient");
      else if (percent === 100) await assertion.toContain("rgb(0, 0, 0)");
      else await assertion.toContain(`rgba(0, 0, 0, ${expectedOpacity})`);
    }
  }
});


test("l’aperçu voyage assombrit aussi une image sélectionnée", async ({ page }) => {
  await page.goto("/dev/template-rendering-proof?mode=preview&template=travel-elegant&background=image&darken=35");
  await expect(page.getByTestId("christmas-wheel-scene").locator("img").first()).toHaveCSS("filter", "brightness(0.65)");
});
