import { expect, test } from "@playwright/test";
import catalog from "../src/lib/homepage-template-catalog.json";

test("les aperçus agrandis de tous les modèles utilisent des cadres téléphone uniformes et restent accessibles", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#modeles");
  const gallery = page.locator("#modeles");
  const rail = gallery.getByRole("region", { name: /Galerie des modèles Okado/ });
  await expect(gallery.getByText("Autres inspirations visuelles")).toHaveCount(0);
  await expect(gallery.getByText(`${catalog.length} modèles`, { exact: true })).toBeVisible();
  await expect(rail).toHaveCount(1);
  await expect(rail.locator("article")).toHaveCount(catalog.length);
  const phoneFrames = await rail.getByTestId("home-model-phone").evaluateAll((nodes) => nodes.map((node) => {
    const bounds = node.getBoundingClientRect();
    return { width: bounds.width, height: bounds.height };
  }));
  expect(phoneFrames).toHaveLength(catalog.length);
  expect(phoneFrames.every((frame) => (
    Math.abs(frame.width - phoneFrames[0].width) < 1
    && Math.abs(frame.height - phoneFrames[0].height) < 1
  ))).toBe(true);

  for (const model of catalog) {
    const gameType = model.gameType === "wheel" ? "Roue de la fortune" : "Ticket à gratter";
    const opener = gallery.getByRole("button", { name: `${model.name} ${gameType} Voir le modèle`, exact: true });
    await opener.click();

    const dialog = page.getByRole("dialog", { name: model.name, exact: true });
    const image = dialog.locator("img");
    const phone = image.locator("xpath=..");
    await expect(dialog).toBeVisible();
    if ("kind" in model && model.kind === "marketing") {
      await expect(dialog.getByText(/Aperçu graphique de roue/)).toBeVisible();
    }
    await expect(dialog.getByRole("link", { name: "Créer mon jeu" })).toHaveAttribute("href", "https://app.okado.app/inscription");
    await expect.poll(() => image.evaluate((node) => {
      const img = node as HTMLImageElement;
      return img.complete && img.naturalWidth > 0 && getComputedStyle(img).objectFit === "cover";
    })).toBe(true);
    await expect.poll(() => phone.evaluate((node) => {
      const shell = node as HTMLElement;
      const bounds = shell.getBoundingClientRect();
      return Math.abs(bounds.width / bounds.height - (780 / 1631)) < 0.01;
    })).toBe(true);
    const close = dialog.getByRole("button", { name: "Fermer l’aperçu du modèle" });
    await expect(close).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(opener).toBeFocused();
  }
});

test("la galerie unique conserve son compteur, sa navigation et ses filtres sur mobile", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/#modeles");
    const gallery = page.locator("#modeles");
    const activity = gallery.getByLabel("Votre activité");
    const mechanic = gallery.getByRole("combobox", { name: "Votre jeu" });
    await expect(activity).toBeVisible();
    const a = await activity.boundingBox();
    const b = await mechanic.boundingBox();
    expect(a && b && (width === 390 ? Math.abs(a.y - b.y) < 4 : b.y > a.y + a.height)).toBeTruthy();
    await mechanic.selectOption("wheel");
    const expected = catalog.filter((model) => model.gameType === "wheel");
    await expect(gallery.getByText(`${expected.length} modèles`, { exact: true })).toBeVisible();
    const rail = gallery.getByRole("region", { name: /Galerie des modèles Okado/ });
    await expect(rail.locator("article")).toHaveCount(expected.length);
    await gallery.getByRole("button", { name: "Modèles suivants" }).click();
    await expect.poll(() => rail.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await gallery.getByRole("button", { name: "Modèles précédents" }).click();
    await expect.poll(() => rail.evaluate((el) => el.scrollLeft)).toBe(0);
  }
});

test("les aperçus HD sont téléchargés seulement à l’ouverture du modèle", async ({ page }) => {
  const model = catalog.find((item) => "previewHighRes" in item && item.previewHighRes);
  expect(model).toBeDefined();
  if (!model || !("previewHighRes" in model) || !model.previewHighRes) return;

  let highResRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === model.previewHighRes) highResRequests += 1;
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#modeles");
  const gallery = page.locator("#modeles");
  const rail = gallery.getByRole("region", { name: /Galerie des modèles Okado/ });
  await expect(rail.locator("article")).toHaveCount(catalog.length);
  await expect.poll(() => highResRequests).toBe(0);

  const opener = gallery.getByRole("button", { name: `${model.name} ${model.gameType === "wheel" ? "Roue de la fortune" : "Ticket à gratter"} Voir le modèle`, exact: true });
  const highResRequest = page.waitForRequest((request) => new URL(request.url()).pathname === model.previewHighRes);
  await opener.click();
  await highResRequest;
  const dialog = page.getByRole("dialog", { name: model.name, exact: true });
  const image = dialog.locator("img");
  await expect(image).toHaveAttribute("src", model.previewHighRes);
  await expect.poll(() => image.evaluate((node) => (node as HTMLImageElement).complete && (node as HTMLImageElement).naturalWidth > 0)).toBe(true);
  expect(highResRequests).toBe(1);
});

test("les filtres de la galerie correspondent aux secteurs et mécaniques réels du catalogue", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "les filtres sont contrôlés dans le projet desktop");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#modeles", { waitUntil: "networkidle" });
  const gallery = page.locator("#modeles");
  const rail = gallery.getByRole("region", { name: /Galerie des modèles Okado/ });
  const activityFilter = gallery.getByLabel("Votre activité");
  const mechanicGroup = gallery.getByRole("group", { name: "Votre jeu" });
  const sectors = ["restaurant", "beauty", "retail", "travel"] as const;

  for (const sector of sectors) {
    await activityFilter.selectOption(sector);
    await expect(activityFilter).toHaveValue(sector);
    const expected = catalog.filter((model) => model.sectors.includes(sector)).map((model) => model.id);
    await expect.poll(() => rail.locator("article").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-template-id")))).toEqual(expected);

    for (const gameType of ["wheel", "scratch"] as const) {
      const mechanic = mechanicGroup.getByRole("button", {
        name: gameType === "wheel" ? "Roue de la fortune" : "Ticket à gratter",
        exact: true,
      });
      await mechanic.click();
      await expect(mechanic).toHaveAttribute("aria-pressed", "true");
      const expectedForMechanic = catalog
        .filter((model) => model.sectors.includes(sector) && model.gameType === gameType)
        .map((model) => model.id);
      await expect.poll(() => rail.locator("article").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-template-id")))).toEqual(expectedForMechanic);
    }
    const allMechanics = mechanicGroup.getByRole("button", { name: "Tous", exact: true });
    await allMechanics.click();
    await expect(allMechanics).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => rail.locator("article").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-template-id")))).toEqual(expected);
  }
});
