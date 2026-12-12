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
      image: { url: `https://fixture.example.test/merchant-images/fixture/00000000-0000-0000-0000-000000000000_480x270.webp?fixture=${uploadedImages}`, bytes: 42, width: 480, height: 270 },
    } });
  });
  await page.route("**/merchant-images/**", (route) => route.fulfill({
    contentType: "image/svg+xml",
    body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#b9e8f4"/><stop offset="1" stop-color="#fff5de"/></linearGradient></defs><rect width="480" height="270" fill="url(#sky)"/><circle cx="375" cy="56" r="29" fill="#ffd174"/><path d="M0 170 112 86l70 74 75-94 95 104 63-53 65 45v108H0Z" fill="#6c9e8a"/><path d="m0 208 95-58 81 45 97-76 95 74 58-38 54 37v78H0Z" fill="#32766d"/><path d="M0 218c102-22 159 14 245-2s150-2 235 10v44H0Z" fill="#d5b77b"/><path d="M0 242c110-18 169 6 258-8s152-4 222 4v32H0Z" fill="#f4dfb8"/></svg>`,
  }));
});

async function openAppearance(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit");
  await selectWizardStep(page, 2);
  return page.locator(".okado-workspace-shell main").first();
}

async function dismissChooserWithoutFile(page: Page, button: Locator, keyboard = false) {
  const chooserPromise = page.waitForEvent("filechooser");
  if (keyboard) await button.press("Enter");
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
    const backgroundButton = page.getByRole("button", { name: "Importer une image", exact: true });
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
    await expect(logoSection.getByRole("button", { name: "Aucun", exact: true })).toHaveCount(0);
    await expect(logoSection.getByText("Logo chargé")).toBeVisible();
    await expect(logoSection.getByText("fond-test.png")).toBeVisible();
    await expect(logoSection.getByRole("button", { name: "Supprimer" })).toBeVisible();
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

test("@visual-1280 Wizard : régler l’assombrissement du fond sans perdre la valeur en changeant de mode", async ({ page }, info) => {
  await openAppearance(page, 1280, 720);
  await page.getByRole("button", { name: "Image", exact: true }).last().click();
  await chooseImage(page, page.getByRole("button", { name: "Importer une image" }));

  const darkenSlider = page.getByRole("slider", { name: "Assombrissement du fond" });
  await expect(darkenSlider).toHaveValue("0");
  await darkenSlider.fill("45");
  await expect(darkenSlider).toHaveValue("45");
  const gamePreviewSurfaces = page.frameLocator("iframe[data-replay-preview]").locator(".okado-preview-surface > div");
  await expect.poll(() => gamePreviewSurfaces.evaluateAll((elements) => elements.some((element) => getComputedStyle(element).backgroundImage.includes("0.45")))).toBe(true);
  await darkenSlider.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("issue-994-assombrissement-45.png"), fullPage: false });

  await page.getByRole("button", { name: "Couleur", exact: true }).click();
  await expect(darkenSlider).toHaveCount(0);
  await page.getByRole("button", { name: "Image", exact: true }).last().click();
  await expect(darkenSlider).toHaveValue("45");

  await page.getByRole("button", { name: "Réinitialiser à 0 %" }).click();
  await expect(darkenSlider).toHaveValue("0");
});
