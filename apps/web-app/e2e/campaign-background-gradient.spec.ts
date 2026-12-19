import { expect, test } from "@playwright/test";
import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";
import { selectWizardStep } from "./helpers/wizard-step";

async function expandWorkspaceForFullPageCapture(page: import("@playwright/test").Page) {
  await page.addStyleTag({ content: `
    html, body { height: auto !important; min-height: 100% !important; overflow: visible !important; }
    .okado-workspace-shell { height: auto !important; min-height: 100vh !important; overflow: visible !important; }
    .okado-workspace-shell > div { height: auto !important; min-height: 100vh !important; overflow: visible !important; }
    .okado-workspace-shell main { height: auto !important; min-height: 0 !important; flex: none !important; overflow: visible !important; }
    .okado-workspace-shell [class~="sticky"] { position: static !important; top: auto !important; bottom: auto !important; }
    nextjs-portal { display: none !important; }
  ` });
}

test.beforeEach(async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
});

test("le Wizard place le fond avant le logo et prévisualise un dégradé modifiable", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/**", (route) => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
  await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic");
  await selectWizardStep(page, 2);

  await page.locator("#wizard-appearance-background-panel summary").click();
  await page.locator("#wizard-appearance-logo-panel summary").click();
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

test("@visual-1280 captures la page complète et chaque section d’apparence aux trois résolutions", async ({ page }, info) => {
  test.setTimeout(180_000);
  await page.route("**/api/**", (route) => route.fulfill({ json: { suggestions: [], items: [], assets: {}, emailCount: 0 } }));
  // The merchant app intentionally scrolls inside its fixed-height workspace.
  // Expand that shell in screenshot-only runs so fullPage captures include the
  // actual appearance controls instead of only the first viewport.
  const viewports = [["desktop", 1440, 960], ["tablette", 768, 1024], ["mobile", 390, 844]] as const;
  const sections = [
    ["arriere-plan", "wizard-appearance-background-panel"],
    ["logo", "wizard-appearance-logo-panel"],
    ["textes", "wizard-appearance-text-panel"],
    ["mecanique", "wizard-appearance-mechanics-panel"],
    ["espacements", "wizard-appearance-spacing-panel"],
  ] as const;

  for (const [viewport, width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=classic");
    await expandWorkspaceForFullPageCapture(page);
    await selectWizardStep(page, 2);
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      const workspace = document.querySelector(".okado-workspace-shell main");
      if (workspace) workspace.scrollTop = 0;
    });
    await page.screenshot({ path: info.outputPath(`appearance-interface-${viewport}.png`) });

    const panels = sections.map(([, id]) => page.locator(`#${id}`));
    for (const panel of panels) await expect(panel).not.toHaveAttribute("open", "");
    await expect(panels[0].locator("summary > span > span:nth-child(2)")).toBeVisible();
    for (const panel of panels) await panel.locator("summary").click();
    for (const panel of panels) await expect(panel).toHaveAttribute("open", "");
    await expect(panels[0].locator("summary > span > span:nth-child(2)")).toBeHidden();
    await expect(panels[1].locator("summary")).toContainText("Texte · 100%");
    const positions = await Promise.all(panels.map((panel) => panel.evaluate((element) => element.getBoundingClientRect().top + window.scrollY)));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));

    const firstSummary = panels[0].locator("summary");
    await firstSummary.focus();
    await page.keyboard.press("Enter");
    await expect(panels[0]).not.toHaveAttribute("open", "");
    await page.keyboard.press("Enter");
    await expect(panels[0]).toHaveAttribute("open", "");
    await page.screenshot({ path: info.outputPath(`appearance-tout-ouvert-${viewport}.png`), fullPage: true });

    for (const panel of panels) await panel.locator("summary").click();
    for (const panel of panels) await expect(panel).not.toHaveAttribute("open", "");
    await expect(panels[0].locator("summary > span > span:nth-child(2)")).toBeVisible();
    await expect(panels[0].locator("summary")).toContainText("Couleur unie");
    await page.screenshot({ path: info.outputPath(`appearance-tout-replie-${viewport}.png`), fullPage: true });

    for (const [name, id] of sections) {
      const current = page.locator(`#${id}`);
      await current.locator("summary").click();
      await expect(current).toHaveAttribute("open", "");
      for (const [, otherId] of sections.filter(([, candidate]) => candidate !== id)) {
        await expect(page.locator(`#${otherId}`)).not.toHaveAttribute("open", "");
      }
      await current.screenshot({ path: info.outputPath(`appearance-${name}-seul-${viewport}.png`) });
      await current.locator("summary").click();
    }

    for (const panel of panels) await panel.locator("summary").click();
    const background = page.locator("#wizard-appearance-background");
    for (const [mode, filename] of [["Couleur", "couleur"], ["Image", "image"], ["Dégradé", "degrade"]] as const) {
      await background.getByRole("button", { name: mode, exact: true }).click();
      const backgroundSummary = page.locator("#wizard-appearance-background-panel summary");
      if (mode === "Couleur") await expect(background.getByLabel("Couleur de fond, code HEX")).toBeVisible();
      if (mode === "Image") await expect(background.getByRole("button", { name: "Importer une image" })).toBeVisible();
      if (mode === "Dégradé") {
        const gradientControls = page.getByTestId("background-gradient-controls");
        await expect(gradientControls).toBeVisible();
        await gradientControls.getByLabel("Couleur principale, code HEX").fill("#2468AC");
        await gradientControls.getByLabel("Couleur principale, code HEX").press("Enter");
        await page.locator("#wizard-appearance-background-panel > summary").click();
        await expect(backgroundSummary).toContainText("Dégradé");
        await expect(backgroundSummary.locator('[role="img"][aria-label^="Dégradé"]')).toBeVisible();
        await page.locator("#wizard-appearance-background-panel > summary").click();
        const hex = gradientControls.getByLabel("Couleur principale, code HEX");
        await hex.fill("pas-une-couleur");
        await hex.press("Enter");
        await expect(hex).toHaveAttribute("aria-invalid", "true");
        await page.screenshot({ path: info.outputPath(`appearance-hex-invalide-${viewport}.png`) });
        await hex.fill("#2468AC");
        await hex.press("Enter");
        await expect(hex).toHaveAttribute("aria-invalid", "false");
      }
      await background.screenshot({ path: info.outputPath(`appearance-fond-${filename}-${viewport}.png`) });
    }

    const logo = page.locator("#wizard-appearance-logo");
    await logo.getByRole("button", { name: "Texte", exact: true }).click();
    await expect(logo.getByLabel("Texte du logo")).toBeVisible();
    await logo.screenshot({ path: info.outputPath(`appearance-logo-texte-${viewport}.png`) });
    await logo.getByRole("button", { name: "Image", exact: true }).click();
    await expect(logo.getByRole("button", { name: "Importer votre logo" })).toBeVisible();
    await logo.screenshot({ path: info.outputPath(`appearance-logo-image-${viewport}.png`) });

    const text = page.locator("#wizard-appearance-text-panel");
    const headingSize = text.getByRole("slider", { name: "Taille de la police" });
    await expect(headingSize).toBeVisible();
    const headingNumber = text.getByRole("spinbutton", { name: "Taille de la police en px" });
    await headingNumber.fill("90");
    await expect(headingNumber).toHaveValue("72");
    await expect(headingSize).toHaveValue("72");
    await expect(text.locator("summary")).toContainText("72 px");
    await text.getByRole("button", { name: "Réinitialiser taille de la police à 44 px" }).click();
    await expect(headingNumber).toHaveValue("44");
    await expect(text.getByLabel("Couleur du texte principal", { exact: true })).toBeVisible();
    const logoSize = logo.getByRole("slider", { name: "Taille du logo" });
    await expect(logoSize).toBeVisible();
    const logoNumber = logo.getByRole("spinbutton", { name: "Taille du logo en pourcentage" });
    await logoNumber.fill("240");
    await expect(logoNumber).toHaveValue("200");
    await expect(logoSize).toHaveValue("200");
    await logo.getByRole("button", { name: "Réinitialiser taille du logo à 100 %" }).click();
    await expect(logoNumber).toHaveValue("100");
    await expect(page.locator("#wizard-appearance-spacing-panel").getByRole("slider").first()).toBeVisible();
    await page.screenshot({ path: info.outputPath(`appearance-couleurs-et-reglages-${viewport}.png`), fullPage: true });

    await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=scratch-nude-classic");
    await expandWorkspaceForFullPageCapture(page);
    await selectWizardStep(page, 2);
    await expect(page.locator("#wizard-appearance-mechanics-panel")).toContainText("Ticket à gratter");
    await page.screenshot({ path: info.outputPath(`appearance-ticket-a-gratter-${viewport}.png`), fullPage: true });

    await page.goto("/dev/template-rendering-proof?mode=wizard-responsive-edit&template=halloween-gold");
    await expandWorkspaceForFullPageCapture(page);
    await selectWizardStep(page, 2);
    await expect(page.locator("#wizard-appearance-background")).toContainText("palette fixes");
    await expect(page.locator("#wizard-mechanics-primary-color-picker")).toBeDisabled();
    await page.screenshot({ path: info.outputPath(`appearance-template-palette-fixe-${viewport}.png`), fullPage: true });
  }
});
