import { expect, test } from "@playwright/test";
import { contrastRatio } from "../src/lib/color-contrast";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import { selectWizardStep } from "./helpers/wizard-step";
import { openWizardPreviewFrame } from "./helpers/wizard-preview";

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, route => route.abort());
  await page.route("**/api/**", route => route.fulfill({ json: { campaign: { actions: [] }, suggestions: [], items: [], assets: {}, emailCount: 0 } }));
});

test("@visual-1280 Signature Glossy V2 adapte ses effets aux couleurs et reste cohérente en aperçu et en public", async ({ page }, info) => {
  const wheel = new URLSearchParams({
    template: "signature-glossy",
    background: "#f7f4ef",
    button: "#17634b",
    wheelPrimary: "#35106f",
    wheelSecondary: "#f72db6",
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const mode of ["public", "game-preview"]) {
    await page.goto(`/dev/template-rendering-proof?mode=${mode}&${wheel}`);
    const frame = page.getByTestId("game-wheel-frame");
    const svg = frame.locator('svg[viewBox="0 0 640 640"]');
    await expect(svg).toBeVisible();
    await expect(svg.getByTestId("signature-wheel-rim")).toHaveCount(1);
    await expect(svg.getByTestId("signature-wheel-rim")).toHaveAttribute("r", "309");
    await expect(svg.getByTestId("signature-wheel-rim")).toHaveAttribute("fill", "#F3EFF6");
    await expect(svg.locator(':scope > path[stroke="#F3EFF6"][stroke-width="6"]')).toHaveCount(8);
    const sectors = await svg.locator('g > path[fill]:not([fill="none"])').evaluateAll(paths =>
      paths.map(path => path.getAttribute("d")!.split(" ")),
    );
    sectors.forEach((sector, i) => {
      const next = sectors[(i + 1) % sectors.length];
      expect(sector.slice(12, 14).map(Number)).toEqual(next.slice(4, 6).map(Number));
    });
    await expect(svg.getByTestId("signature-wheel-gloss")).toHaveAttribute("clip-path", /signature-finish/);
    await expect(svg.locator('path[fill]:not([fill="none"])')).toHaveCount(8);
    await expect(frame.getByTestId("signature-wheel-halo")).toBeVisible();
    await expect(frame.getByTestId("signature-wheel-pointer")).toBeVisible();
    await expect(frame.getByTestId("signature-wheel-pointer").locator("path")).toHaveCount(1);
    await expect(frame.getByTestId("signature-wheel-rotor")).toHaveCSS("filter", /drop-shadow/);
    const center = frame.getByTestId("signature-wheel-center");
    await expect(center).toBeEnabled();
    await expect(center).toHaveCSS("border-top-width", "3px");
    await center.focus();
    await expect(center).toBeFocused();
    await expect(center).toHaveCSS("background-image", /linear-gradient/);
    const centerColor = await center.evaluate(element => getComputedStyle(element).backgroundImage);
    expect(centerColor).toContain("23, 99, 75");
    expect(centerColor).not.toContain("53, 16, 111");
    const centerTextColor = await center.evaluate(element => getComputedStyle(element).color);
    const textHex = `#${centerTextColor.match(/[\d.]+/g)!.slice(0, 3).map(channel => Number(channel).toString(16).padStart(2, "0")).join("")}`;
    expect(contrastRatio("#17634b", textHex)).toBeGreaterThanOrEqual(4.5);
    const ids = await svg.locator("[id]").evaluateAll(nodes => nodes.map(node => node.id));
    expect(new Set(ids).size).toBe(ids.length);
    if (mode === "public") {
      const bounds = await frame.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(720);
      await captureVisualAt1280(page, info, "signature-glossy-public");
      await captureVisualAt1280(page, info, "signature-glossy-public", 600);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/dev/template-rendering-proof?mode=public&${wheel}`);
  await expect(page.getByTestId("signature-wheel-center")).toBeVisible();
  await assertNoPageOverflow(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByTestId("signature-wheel-rotor")).toHaveCSS("transition-duration", "0.15s");

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/dev/template-rendering-proof?mode=wizard-responsive-edit&${wheel}`);
  await selectWizardStep(page, 2);
  const preview = await openWizardPreviewFrame(page);
  const previewSvg = preview.locator('[data-testid="game-wheel-frame"] svg[viewBox="0 0 640 640"]');
  await expect(previewSvg.getByTestId("signature-wheel-gloss")).toBeVisible();
  await expect(previewSvg.getByTestId("signature-wheel-rim")).toHaveCount(1);
  const previewCenter = preview.getByTestId("signature-wheel-center");
  await expect(previewCenter).toHaveCSS("background-image", /23, 99, 75/);
  await captureVisualAt1280(page, info, "signature-glossy-wizard-preview");

  const flatWheel = new URLSearchParams({ ...Object.fromEntries(wheel), template: "restaurant-pop" });
  await page.goto(`/dev/template-rendering-proof?mode=public&${flatWheel}`);
  const flatFrame = page.getByTestId("game-wheel-frame");
  const flatSvg = flatFrame.locator('svg[viewBox="0 0 640 640"]');
  await expect(flatSvg.getByTestId("signature-wheel-rim")).toHaveAttribute("r", "314");
  await expect(flatSvg.getByTestId("signature-wheel-rim")).toHaveAttribute("fill", "#fffdfa");
  await expect(flatSvg.getByTestId("signature-wheel-rim")).toHaveAttribute("stroke-width", "12");
  await expect(flatSvg.getByTestId("signature-wheel-rim-accent")).toHaveAttribute("stroke-width", "2");
  await expect(flatSvg.locator('g > path[stroke="rgba(255,255,255,0.9)"][stroke-width="5"]')).toHaveCount(8);
  await expect(flatSvg.getByTestId("signature-wheel-gloss")).toHaveCount(0);
  await expect(flatFrame.getByTestId("signature-wheel-halo")).toHaveCount(0);
  const flatCenter = flatFrame.getByTestId("signature-wheel-center");
  await expect(flatCenter).toHaveCSS("border-top-width", "5px");
  await expect(flatCenter).toHaveCSS("background-image", "none");
  await captureVisualAt1280(page, info, "signature-flat-public");
});

test("Signature Glossy : centre et halo suivent les palettes claires et très saturées", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [primary, secondary, button] of [["#f1d8b8", "#4d315f", "#17634b"], ["#ef159f", "#162950", "#a3265b"]]) {
    const query = new URLSearchParams({ mode: "public", template: "signature-glossy", background: "#171126", wheelPrimary: primary, wheelSecondary: secondary, button });
    await page.goto(`/dev/template-rendering-proof?${query}`);
    const frame = page.getByTestId("game-wheel-frame");
    const center = frame.getByTestId("signature-wheel-center");
    const expectedButtonRgb = button.match(/[a-f\d]{2}/gi)!.map(channel => Number.parseInt(channel, 16)).join(", ");
    const expectedPrimaryRgb = primary.match(/[a-f\d]{2}/gi)!.map(channel => Number.parseInt(channel, 16)).join(", ");
    const centerBackground = await center.evaluate(element => getComputedStyle(element).backgroundImage);
    expect(centerBackground).toContain(expectedButtonRgb);
    expect(centerBackground).not.toContain(expectedPrimaryRgb);
    await expect(frame.getByTestId("signature-wheel-halo")).toHaveAttribute("style", /radial-gradient/);
    const svg = frame.locator('svg[viewBox="0 0 640 640"]');
    const fills = await svg.locator('path[fill]:not([fill="none"])').evaluateAll(nodes => nodes.map(node => node.getAttribute("fill")!));
    const labels = await svg.locator("[data-wheel-label]").evaluateAll(nodes => nodes.map(node => node.getAttribute("fill")!));
    expect(fills).toHaveLength(8);
    expect(labels).toHaveLength(8);
    fills.forEach((fill, index) => expect(contrastRatio(fill, labels[index]), `${fill} / ${labels[index]}`).toBeGreaterThanOrEqual(4.5));
    const centerTextColor = await center.evaluate(element => getComputedStyle(element).color);
    const textHex = `#${centerTextColor.match(/[\d.]+/g)!.slice(0, 3).map(channel => Number(channel).toString(16).padStart(2, "0")).join("")}`;
    expect(contrastRatio(button, textHex)).toBeGreaterThanOrEqual(4.5);
    await assertNoPageOverflow(page);
  }

  const defaultQuery = new URLSearchParams({ mode: "public", template: "signature-glossy", wheelPrimary: "#35106f" });
  await page.goto(`/dev/template-rendering-proof?${defaultQuery}`);
  const defaultCenter = page.getByTestId("signature-wheel-center");
  const defaultBackground = await defaultCenter.evaluate(element => getComputedStyle(element).backgroundImage);
  expect(defaultBackground).toContain("47, 109, 246");
  expect(defaultBackground).not.toContain("53, 16, 111");
});

test("Signature Glossy : la couleur du bouton enregistrée est conservée au rechargement et sur le jeu public", async ({ page }) => {
  const button = "#ffffff";
  const initialQuery = new URLSearchParams({ mode: "wizard-responsive-edit", template: "signature-glossy", button: "#375129" });
  const writes: Array<{ presentation: { button: { backgroundColor: string } } }> = [];
  await page.route("**/api/campaigns/setup", route => {
    writes.push(route.request().postDataJSON());
    return route.fulfill({ json: { campaign: { id: "template-proof-campaign" } } });
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/dev/template-rendering-proof?${initialQuery}`);
  await selectWizardStep(page, 2);
  const buttonColorInput = page.getByLabel("Couleur du bouton JOUER");
  await expect(buttonColorInput).toHaveValue("#375129");
  await buttonColorInput.evaluate((element, nextColor) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(element, nextColor);
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }, button);
  await expect(buttonColorInput).toHaveValue(button);
  const preview = await openWizardPreviewFrame(page);
  const previewCenter = preview.getByTestId("signature-wheel-center");
  const assertWhiteGlossyButton = async (center: typeof previewCenter) => {
    const backgroundImage = await center.evaluate(element => getComputedStyle(element).backgroundImage);
    expect(backgroundImage).toMatch(/linear-gradient\(155deg, rgb\(255, 255, 255\) 0%, rgb\(255, 255, 255\) 56%/);
    const textColor = await center.evaluate(element => getComputedStyle(element).color);
    const textHex = `#${textColor.match(/[\d.]+/g)!.slice(0, 3).map(channel => Number(channel).toString(16).padStart(2, "0")).join("")}`;
    expect(contrastRatio("#ffffff", textHex)).toBeGreaterThanOrEqual(4.5);
  };
  await assertWhiteGlossyButton(previewCenter);
  await page.getByTestId("wizard-save-toolbar").getByRole("button", { name: "Enregistrer le brouillon", exact: true }).click();
  await page.getByRole("dialog", { name: "Votre jeu est enregistré.", exact: true }).getByRole("button", { name: "Fermer la confirmation d’enregistrement" }).click();
  expect(writes).toHaveLength(1);
  expect(writes[0].presentation.button.backgroundColor).toBe(button);

  const reloadedQuery = new URLSearchParams({ mode: "public", template: "signature-glossy", button: writes[0].presentation.button.backgroundColor });
  await page.goto(`/dev/template-rendering-proof?${reloadedQuery}`);
  await assertWhiteGlossyButton(page.getByTestId("signature-wheel-center"));
});
