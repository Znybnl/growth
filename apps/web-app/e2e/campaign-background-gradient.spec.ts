import { expect, test } from "@playwright/test";
import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import { selectWizardStep } from "./helpers/wizard-step";

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
});

test("le Wizard place le fond avant le logo et prévisualise un dégradé modifiable", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/**", (route) => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic");
  await selectWizardStep(page, 2);

  const backgroundSection = page.locator("#wizard-appearance-background");
  const logoSection = page.locator("#wizard-appearance-logo");
  await expect(backgroundSection).toBeVisible();
  const backgroundTop = (await backgroundSection.boundingBox())!.y;
  const logoTop = (await logoSection.boundingBox())!.y;
  expect(backgroundTop).toBeLessThan(logoTop);

  await backgroundSection.getByRole("button", { name: "Dégradé", exact: true }).click();
  const controls = page.getByTestId("background-gradient-controls");
  await expect(controls).toBeVisible();
  const primary = controls.getByLabel("Couleur principale du dégradé");
  const secondary = controls.getByLabel("Couleur secondaire du dégradé");
  const primaryBox = (await primary.boundingBox())!;
  const secondaryBox = (await secondary.boundingBox())!;
  expect(primaryBox.y).toBe(secondaryBox.y);
  expect(primaryBox.x + primaryBox.width).toBeLessThan(secondaryBox.x + secondaryBox.width);

  await primary.evaluate((input: HTMLInputElement) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "#13579b");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await secondary.evaluate((input: HTMLInputElement) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "#fedcba");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await controls.getByLabel("Orientation du dégradé").selectOption("vertical");
  await expect(controls.getByLabel("Orientation du dégradé")).toHaveValue("vertical");
  await expect.poll(() => controls.getByLabel("Aperçu du dégradé").evaluate((element: HTMLElement) => element.style.backgroundImage))
    .toContain("rgb(19, 87, 155)");
  await expect(controls.getByLabel("Couleur principale, code HEX")).toHaveValue("#13579B");
  await expect(controls.getByLabel("Couleur secondaire, code HEX")).toHaveValue("#FEDCBA");
  const primaryHex = controls.getByLabel("Couleur principale, code HEX");
  await primaryHex.fill("#12GG00");
  await primaryHex.blur();
  await expect(primaryHex).toHaveAttribute("aria-invalid", "true");
  await expect(controls.getByRole("alert")).toContainText("code couleur HEX valide");
  await expect(primary).toHaveValue("#13579b");
  await primaryHex.fill("#2468AC");
  await primaryHex.press("Enter");
  await expect(primary).toHaveValue("#2468ac");
});

test("le fond dégradé est rendu sur les pages publiques des roues et tickets", async ({ page }) => {
  for (const template of ["classic", "scratch-christmas-champagne"]) {
    await page.goto(`/dev/template-rendering-proof?mode=public&template=${template}&background=gradient`);
    const surface = page.locator(".okado-public-experience");
    await expect(surface).toBeVisible();
    await expect.poll(() => surface.evaluate((element) => getComputedStyle(element).backgroundImage))
      .toContain("linear-gradient");
    await expect.poll(() => surface.evaluate((element) => getComputedStyle(element).backgroundImage))
      .toContain("rgb(18, 52, 86)");
  }
});

test("captures la page d’apparence complète aux trois résolutions et vérifie les panneaux repliables", async ({ page }, info) => {
  for (const [label, width, height] of [["desktop", 1440, 960], ["tablette", 768, 1024], ["mobile", 390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic");
    await selectWizardStep(page, 2);
    const backgroundPanel = page.locator("#wizard-appearance-background-panel");
    const logoPanel = page.locator("#wizard-appearance-logo-panel");
    await expect(backgroundPanel).toBeVisible();
    await expect(logoPanel).toBeVisible();
    await expect(backgroundPanel).toHaveAttribute("open", "");
    await expect(logoPanel).toHaveAttribute("open", "");
    await page.screenshot({ path: info.outputPath(`appearance-complet-${label}.png`), fullPage: true });
    await backgroundPanel.locator("summary").click();
    await expect(backgroundPanel).not.toHaveAttribute("open", "");
    await expect(logoPanel).toHaveAttribute("open", "");
    await backgroundPanel.locator("summary").click();
    await page.screenshot({ path: info.outputPath(`appearance-sections-ouvertes-${label}.png`), fullPage: true });
  }
});
