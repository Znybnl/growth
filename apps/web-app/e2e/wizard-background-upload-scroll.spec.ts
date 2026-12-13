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
  await page.locator("#wizard-appearance-background-panel > summary").click();
  return page.locator(".okado-workspace-shell main").first();
}

async function dismissChooserWithoutFile(page: Page, button: Locator, keyboard = false) {
  const chooserPromise = page.waitForEvent("filechooser");
  if (keyboard) await button.press("Enter");
  else await button.click();
  const chooser: FileChooser = await chooserPromise;
  await chooser.setFiles([]);
  await expect(button).toBeFocused();
}

async function chooseImage(page: Page, button: Locator, file = imageFile, focusTarget = button) {
  const chooserPromise = page.waitForEvent("filechooser");
  await button.click();
  const chooser: FileChooser = await chooserPromise;
  await chooser.setFiles(file);
  await expect(focusTarget).toBeFocused();
}

async function expectPreviewImageLoaded(page: Page, alt: string) {
  const image = page.getByRole("img", { name: alt });
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
}

async function chooseReplacementImage(page: Page, trigger: Locator, file = imageFile) {
  await trigger.click();
  const chooserPromise = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: "Importer une image" }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(file);
  await expect(trigger).toBeFocused();
}

async function cancelReplacementImage(page: Page, trigger: Locator) {
  await trigger.click();
  const chooserPromise = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: "Importer une image" }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles([]);
  await expect(trigger).toBeFocused();
}

test("@visual-1280 Wizard : ouvrir, annuler, sélectionner et remplacer le fond sans déplacer le défilement", async ({ page }, info) => {
  test.setTimeout(120_000);
  for (const [width, height] of [[1280, 720], [1280, 600], [390, 844]]) {
    const uploadsBefore = uploadedImages;
    const main = await openAppearance(page, width, height);

    const backgroundSection = page.locator("#wizard-appearance-background");
    await backgroundSection.getByRole("button", { name: "Image", exact: true }).click();
    const backgroundButton = backgroundSection.getByRole("button", { name: "Importer une image", exact: true });
    await backgroundButton.scrollIntoViewIfNeeded();
    await expect(backgroundButton).toBeInViewport({ ratio: 1 });
    await backgroundButton.focus();
    const backgroundScrollBefore = await main.evaluate((element) => element.scrollTop);
    await dismissChooserWithoutFile(page, backgroundButton, true);
    expect(await main.evaluate((element) => element.scrollTop)).toBe(backgroundScrollBefore);
    const backgroundStatus = page.getByTestId("campaign-background-image-control").getByRole("status");
    await expect(backgroundStatus).toHaveText("");

    await chooseImage(page, backgroundButton, imageFile, page.getByRole("button", { name: "Remplacer l’image de fond" }));
    await expect(page.getByTestId("campaign-background-image-control").getByText("fond-test.png", { exact: true })).toBeVisible();
    await expectPreviewImageLoaded(page, "Aperçu de l’image de fond sélectionnée");
    await expect(page.getByTestId("campaign-background-image-control").getByRole("status")).toContainText("Image de fond sélectionnée");
    await expect(page.getByRole("button", { name: "Remplacer l’image de fond" })).toBeEnabled();
    expect(uploadedImages).toBe(uploadsBefore + 1);
    expect(await main.evaluate((element) => element.scrollTop)).toBe(backgroundScrollBefore);

    const replaceBackgroundButton = page.getByRole("button", { name: "Remplacer l’image de fond" });
    await cancelReplacementImage(page, replaceBackgroundButton);
    await expect(page.getByTestId("campaign-background-image-control").getByText("fond-test.png", { exact: true })).toBeVisible();
    expect(uploadedImages).toBe(uploadsBefore + 1);
    await chooseReplacementImage(page, replaceBackgroundButton, {
      ...imageFile,
      name: "fond-remplace-nom-long-pour-verifier-la-coupure-du-texte.png",
    });
    await expect(page.getByTestId("campaign-background-image-control").getByText("fond-test.png", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("campaign-background-image-control").getByText("fond-remplace-nom-long-pour-verifier-la-coupure-du-texte.png", { exact: true })).toBeVisible();
    await expectPreviewImageLoaded(page, "Aperçu de l’image de fond sélectionnée");
    expect(uploadedImages).toBe(uploadsBefore + 2);
    expect(await main.evaluate((element) => element.scrollTop)).toBe(backgroundScrollBefore);

    await page.locator("#wizard-appearance-logo-panel > summary").click();
    const logoSection = page.locator("#wizard-appearance-logo");
    await logoSection.scrollIntoViewIfNeeded();
    await logoSection.getByRole("button", { name: "Image", exact: true }).click();
    const logoButton = page.getByRole("button", { name: "Importer votre logo" });
    await logoButton.scrollIntoViewIfNeeded();
    await expect(logoButton).toBeInViewport({ ratio: 1 });
    const logoScrollBefore = await main.evaluate((element) => element.scrollTop);
    await chooseImage(page, logoButton, imageFile, page.getByRole("button", { name: "Remplacer le logo" }));
    await expect(page.getByRole("button", { name: "Remplacer le logo" })).toBeEnabled();
    await expectPreviewImageLoaded(page, "Aperçu du logo sélectionné");
    await expect(logoSection.getByRole("button", { name: "Aucun", exact: true })).toHaveCount(0);
    await expect(logoSection.getByText("Logo chargé")).toHaveCount(0);
    await expect(logoSection.getByText("fond-test.png", { exact: true })).toBeVisible();
    await expect(logoSection.getByRole("status")).toContainText("Logo sélectionné");
    const removeLogoButton = logoSection.getByRole("button", { name: "Supprimer le logo" });
    await expect(removeLogoButton).toBeVisible();
    expect(uploadedImages).toBe(uploadsBefore + 3);
    expect(await main.evaluate((element) => element.scrollTop)).toBe(logoScrollBefore);
    await removeLogoButton.click();
    await expect(logoSection.getByRole("button", { name: "Image", exact: true })).toHaveAttribute("aria-pressed", "true");
    const emptyLogoButton = logoSection.getByRole("button", { name: "Importer votre logo" });
    await expect(emptyLogoButton).toBeFocused();
    await expect(logoSection.getByRole("button", { name: "Aucun", exact: true })).toHaveCount(0);
    await chooseImage(page, logoSection.getByRole("button", { name: "Importer votre logo" }), {
      ...imageFile,
      name: "nouveau-logo.png",
    }, page.getByRole("button", { name: "Remplacer le logo" }));
    await expect(logoSection.getByText("nouveau-logo.png", { exact: true })).toBeVisible();
    await expectPreviewImageLoaded(page, "Aperçu du logo sélectionné");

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
  const backgroundSection = page.locator("#wizard-appearance-background");
  await backgroundSection.getByRole("button", { name: "Image", exact: true }).click();
  await chooseImage(page, backgroundSection.getByRole("button", { name: "Importer une image" }), imageFile, page.getByRole("button", { name: "Remplacer l’image de fond" }));

  const darkenSlider = page.getByRole("slider", { name: "Assombrissement du fond" });
  await expect(darkenSlider).toHaveValue("0");
  const darkenInput = page.getByRole("spinbutton", { name: "Assombrissement du fond en pourcentage" });
  await darkenInput.fill("35");
  await expect(darkenSlider).toHaveValue("35");
  await expect(darkenInput).toHaveValue("35");
  const gamePreviewSurfaces = page.frameLocator("iframe[data-replay-preview]").locator(".okado-preview-surface > div");
  await expect.poll(() => gamePreviewSurfaces.evaluateAll((elements) => elements.some((element) => getComputedStyle(element).backgroundImage.includes("0.35")))).toBe(true);
  await darkenSlider.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("issue-994-assombrissement-35.png"), fullPage: false });

  await page.locator("#wizard-appearance-background").getByRole("button", { name: "Couleur", exact: true }).click();
  await expect(darkenSlider).toHaveCount(0);
  await page.locator("#wizard-appearance-background").getByRole("button", { name: "Image", exact: true }).click();
  await expect(darkenSlider).toHaveValue("35");

  await darkenInput.fill("100");
  await expect(darkenSlider).toHaveValue("100");
  await expect.poll(() => gamePreviewSurfaces.evaluateAll((elements) => elements.some((element) => getComputedStyle(element).backgroundImage.includes("rgb(0, 0, 0)")))).toBe(true);
  const reset = page.getByRole("button", { name: "Réinitialiser assombrissement du fond à 0 %" });
  await expect(reset).toBeEnabled();
  await reset.click();
  await expect(darkenSlider).toHaveValue("0");
  await expect(darkenInput).toHaveValue("0");
  await expect(reset).toBeDisabled();
});
