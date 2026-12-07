import { expect, test, type FileChooser, type Locator, type Page } from "@playwright/test";
import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import { selectWizardStep } from "./helpers/wizard-step";

const imageFile = {
  name: "fond-test.png",
  mimeType: "image/png",
  buffer: Buffer.from("synthetic png for upload interaction"),
};
let uploadedImages = 0;

test.beforeEach(async ({ page, context, baseURL }) => {
  uploadedImages = 0;
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  await page.route("**/api/**", (route) => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
  await page.route("**/api/merchant/images", (route) => {
    uploadedImages += 1;
    return route.fulfill({ json: {
      image: { url: `https://fixture.example.test/merchant-images/fixture/00000000-0000-0000-0000-000000000000_${uploadedImages}x1.webp`, bytes: 42, width: uploadedImages, height: 1 },
    } });
  });
});

async function openAppearance(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit");
  await selectWizardStep(page, 2);
  return page.locator(".okado-workspace-shell main").first();
}

async function dismissChooserWithoutFile(page: Page, button: Locator, keyboard = false) {
  const chooserPromise = page.waitForEvent("filechooser");
  if (keyboard) await page.keyboard.press("Enter");
  else await button.click();
  const chooser: FileChooser = await chooserPromise;
  await expect(button).toBeFocused();
  await chooser.setFiles([]);
  await expect(button).toBeFocused();
}

async function chooseImage(page: Page, button: Locator) {
  const chooserPromise = page.waitForEvent("filechooser");
  await button.click();
  const chooser: FileChooser = await chooserPromise;
  await expect(button).toBeFocused();
  await chooser.setFiles(imageFile);
  await expect(button).toBeFocused();
}

test("@visual-1280 Wizard : ouvrir, annuler, sélectionner et remplacer le fond sans déplacer le défilement", async ({ page }, info) => {
  for (const [width, height] of [[1280, 720], [1280, 600], [390, 844]]) {
    const uploadsBefore = uploadedImages;
    const main = await openAppearance(page, width, height);

    await page.getByRole("button", { name: "Image", exact: true }).last().click();
    const backgroundButton = page.getByRole("button", { name: "Importer une image de fond" });
    await backgroundButton.scrollIntoViewIfNeeded();
    await expect(backgroundButton).toBeInViewport({ ratio: 1 });
    await backgroundButton.focus();
    const backgroundScrollBefore = await main.evaluate((element) => element.scrollTop);
    await dismissChooserWithoutFile(page, backgroundButton, true);
    expect(await main.evaluate((element) => element.scrollTop)).toBe(backgroundScrollBefore);
    await expect(page.getByText("Image de fond sélectionnée")).toHaveCount(0);

    await chooseImage(page, backgroundButton);
    await expect(page.getByText("Image de fond sélectionnée")).toBeVisible();
    await expect(backgroundButton).toBeEnabled();
    expect(uploadedImages).toBe(uploadsBefore + 1);
    expect(await main.evaluate((element) => element.scrollTop)).toBe(backgroundScrollBefore);

    await dismissChooserWithoutFile(page, backgroundButton);
    await expect(page.getByText("Image de fond sélectionnée")).toBeVisible();
    expect(uploadedImages).toBe(uploadsBefore + 1);
    await chooseImage(page, backgroundButton);
    await expect(page.getByText("Image de fond sélectionnée")).toBeVisible();
    expect(uploadedImages).toBe(uploadsBefore + 2);
    expect(await main.evaluate((element) => element.scrollTop)).toBe(backgroundScrollBefore);

    const logoSection = page.locator("#wizard-appearance-logo");
    await logoSection.scrollIntoViewIfNeeded();
    await logoSection.getByRole("button", { name: "Image", exact: true }).click();
    const logoButton = page.getByRole("button", { name: "Importer votre logo" });
    await logoButton.scrollIntoViewIfNeeded();
    await expect(logoButton).toBeInViewport({ ratio: 1 });
    const logoScrollBefore = await main.evaluate((element) => element.scrollTop);
    await chooseImage(page, logoButton);
    await expect(logoButton).toBeEnabled();
    expect(uploadedImages).toBe(uploadsBefore + 3);
    expect(await main.evaluate((element) => element.scrollTop)).toBe(logoScrollBefore);

    if (width === 1280) {
      await captureVisualAt1280(page, info, `issue-961-upload-restored-${height}`, height);
    } else {
      await assertNoPageOverflow(page);
      await page.screenshot({ path: info.outputPath("issue-961-upload-restored-mobile.png"), fullPage: false });
    }
  }
});
