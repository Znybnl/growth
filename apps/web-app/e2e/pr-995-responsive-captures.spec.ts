import { expect, test, type FileChooser, type Locator, type Page } from "@playwright/test";
import { assertNoPageOverflow, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import { selectWizardStep } from "./helpers/wizard-step";

const imageFile = {
  name: "visuel-demo-nom-long-pour-verifier-la-coupure.png",
  mimeType: "image/png",
  buffer: Buffer.from("synthetic image for PR 995 screenshots"),
};
let uploadCount = 0;

test.beforeEach(async ({ page, context, baseURL }) => {
  uploadCount = 0;
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  await page.route("**/api/**", (route) => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
  await page.route("**/api/merchant/images", (route) => {
    uploadCount += 1;
    return route.fulfill({ json: {
      image: { url: `https://fixture.example.test/merchant-images/fixture/00000000-0000-0000-0000-000000000000_480x270.webp?fixture=${uploadCount}`, bytes: 18200, width: 480, height: 270 },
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
}

async function upload(page: Page, button: Locator, focusTarget: Locator) {
  const chooserPromise = page.waitForEvent("filechooser");
  await button.click();
  const chooser: FileChooser = await chooserPromise;
  await chooser.setFiles(imageFile);
  await expect(focusTarget).toBeFocused();
}

test("captures PR 995: logo et fond, vides et sélectionnés, sur ordinateur/tablette/mobile", async ({ page }, info) => {
  const viewports = [
    ["desktop", 1440, 960],
    ["tablette", 768, 1024],
    ["mobile", 390, 844],
  ] as const;

  for (const [device, width, height] of viewports) {
    await openAppearance(page, width, height);
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const segmentedControls = page.locator(".okado-segmented-control");
    await expect(segmentedControls).toHaveCount(2);
    const measuredRadii = await segmentedControls.evaluateAll((controls) => controls.map((control) => ({
      outer: getComputedStyle(control).borderTopLeftRadius,
      buttons: Array.from(control.querySelectorAll("button"), (button) => getComputedStyle(button).borderTopLeftRadius),
    })));
    expect(measuredRadii).toEqual([
      { outer: "12px", buttons: ["7px", "7px"] },
      { outer: "12px", buttons: ["7px", "7px"] },
    ]);

    const logoSection = page.locator("#wizard-appearance-logo");
    await logoSection.getByRole("button", { name: "Image", exact: true }).click();
    await logoSection.scrollIntoViewIfNeeded();
    await expect(logoSection.getByRole("button", { name: "Importer votre logo" })).toBeVisible();
    await logoSection.screenshot({ path: info.outputPath(`pr-995-logo-${device}-vide.png`) });
    await upload(page, logoSection.getByRole("button", { name: "Importer votre logo" }), page.getByRole("button", { name: "Remplacer le logo" }));
    await expect(logoSection.getByText(imageFile.name, { exact: true })).toBeVisible();
    await logoSection.screenshot({ path: info.outputPath(`pr-995-logo-${device}-selectionne.png`) });

    const backgroundSection = page.getByRole("group", { name: "Choisir une image de fond" });
    const backgroundCard = backgroundSection.locator("xpath=ancestor::section[1]");
    await page.getByRole("button", { name: "Image", exact: true }).last().click();
    await backgroundSection.scrollIntoViewIfNeeded();
    await expect(backgroundSection.getByRole("button", { name: "Importer une image" })).toBeVisible();
    await backgroundCard.screenshot({ path: info.outputPath(`pr-995-fond-${device}-vide.png`) });
    await upload(page, backgroundSection.getByRole("button", { name: "Importer une image" }), page.getByRole("button", { name: "Remplacer l’image de fond" }));
    await expect(backgroundSection.getByText(imageFile.name, { exact: true })).toBeVisible();
    await expect(backgroundSection.getByRole("slider", { name: "Assombrissement du fond" })).toBeVisible();
    await backgroundCard.screenshot({ path: info.outputPath(`pr-995-fond-${device}-selectionne.png`) });

    await assertNoPageOverflow(page);
  }
});
