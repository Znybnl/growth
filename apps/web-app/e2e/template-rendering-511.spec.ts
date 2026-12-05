import { expect, test, type Page } from "@playwright/test";
import { selectWizardStep } from "./helpers/wizard-step";
import { BEAUTY_SCRATCH_TEMPLATES, IMMERSIVE_SCRATCH_TEMPLATE_IDS } from "../src/lib/beauty-scratch-templates";
import { TRAVEL_SCRATCH_THEMES } from "../src/lib/travel-scratch-themes";
import { TRAVEL_WHEEL_THEMES } from "../src/lib/travel-wheel-themes";
import { resolveScratchTemplateTextColor } from "../src/lib/campaign-defaults";

async function isolate(page: Page) {
  await page.route("**/api/**", route => route.fulfill({ json: { campaign: { actions: [] }, suggestions: [], items: [], assets: {} } }));
}

function url(mode: string, template: string, extra: Record<string, string> = {}) {
  return `/dev/template-rendering-proof?${new URLSearchParams({ mode, template, ...extra })}`;
}

test("Cadeau lilas corrige le bleu hérité sans modifier une couleur propre ni les autres templates", () => {
  expect(resolveScratchTemplateTextColor("#003cb4", "scratch-lilac")).toBe("#210b32");
  expect(resolveScratchTemplateTextColor("#123456", "scratch-lilac")).toBe("#123456");
  expect(resolveScratchTemplateTextColor("#003cb4", "scratch-coral")).toBe("#003cb4");
});

test("tickets Voyage : la taille choisie pour le texte principal est respectée", async ({ page }) => {
  await isolate(page);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 850 });
    for (const theme of TRAVEL_SCRATCH_THEMES) {
      const sizes: number[] = [];
      for (const headingSize of [34, 52]) {
        await page.goto(url("public", theme.id, { business: "travel", headingSize: String(headingSize) }));
        const heading = page.locator("h2").filter({ hasText: "Une surprise" }).first();
        await expect(heading).toBeVisible();
        sizes.push(await heading.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize)));
        const bounds = await heading.boundingBox();
        expect(bounds!.x).toBeGreaterThanOrEqual(0);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
        expect(await heading.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
      }
      expect(sizes[1] - sizes[0], `${theme.name} doit répercuter la taille choisie à ${width}px`).toBeGreaterThan(10);
      await page.goto(url("public", theme.id, { business: "travel" }));
      const pageSize = await page.evaluate(() => ({ document: document.documentElement.scrollHeight, viewport: window.innerHeight }));
      expect(pageSize.document, `${theme.name} ne doit pas ajouter de barre de défilement à ${width}px`).toBeLessThanOrEqual(pageSize.viewport + 1);
      await expect(page.getByText("Découvrez votre cadeau", { exact: true })).toHaveCSS("font-family", /DM Sans/);
      const ticketBounds = await page.getByTestId("scratch-ticket-surface").boundingBox();
      expect(ticketBounds!.y + ticketBounds!.height, `${theme.name} doit garder le ticket visible à ${width}px`).toBeLessThanOrEqual(pageSize.viewport + 1);
    }
  }
});

test("tickets Voyage : le sous-titre reprend la typographie et le halo des roues", async ({ page }, info) => {
  await isolate(page);
  await page.setViewportSize({ width: 390, height: 850 });
  for (const [wheel, scratch] of TRAVEL_WHEEL_THEMES.filter(wheel => wheel.id !== "travel-sunset-drive").map((wheel) => [wheel, TRAVEL_SCRATCH_THEMES.find((theme) => theme.id === `travel-scratch-${wheel.id.replace("travel-", "")}`)!] as const)) {
    await page.goto(url("public", wheel.id, { business: "travel", secondary: "Un sous-titre de démonstration" }));
    const wheelSubtitle = page.getByTestId("christmas-wheel-subtitle");
    await expect(wheelSubtitle).toBeVisible();
    if (wheel.id === "travel-roadtrip") await page.screenshot({ path: info.outputPath("roadtrip-wheel-subtitle.png"), fullPage: true });
    const wheelTypography = await wheelSubtitle.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.fontFamily, style.fontSize, style.fontWeight, style.lineHeight, style.letterSpacing, style.textTransform, style.whiteSpace];
    });

    await page.goto(url("public", scratch.id, { business: "travel" }));
    const scratchSubtitle = page.getByTestId("travel-scratch-subtitle");
    await expect(scratchSubtitle).toBeVisible();
    await page.screenshot({ path: info.outputPath(`${scratch.id}-subtitle.png`), fullPage: true });
    const scratchTypography = await scratchSubtitle.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.fontFamily, style.fontSize, style.fontWeight, style.lineHeight, style.letterSpacing, style.textTransform, style.whiteSpace];
    });
    expect(scratchTypography, `${scratch.name} doit reprendre la typographie de la roue`).toEqual(wheelTypography);
    const halo = await scratchSubtitle.evaluate((element) => getComputedStyle(element, "::before").backgroundImage);
    if (wheel.id === "travel-elegant") expect(halo).toBe("none");
    else expect(halo).toContain("radial-gradient");
    if (wheel.id === "travel-roadtrip") expect(halo).toContain("0.68");
    if (wheel.id === "travel-tropical") expect(halo).toContain("0.56");
  }
});

test("halos Tropical et Road trip restent derrière les textes sans changer de forme sur roue et ticket", async ({ page }, info) => {
  test.setTimeout(90_000);
  await isolate(page);
  for (const mode of ["public", "preview"]) {
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const wheel of TRAVEL_WHEEL_THEMES.filter(theme => theme.id !== "travel-elegant" && theme.id !== "travel-sunset-drive")) {
        const scratch = TRAVEL_SCRATCH_THEMES.find(theme => theme.id === `travel-scratch-${wheel.id.replace("travel-", "")}`)!;
        for (const longCopy of [false, true]) {
          const headline = longCopy ? "Votre prochaine aventure commence demain\nau bout de la route" : "Cap sur l’aventure";
          const secondary = longCopy ? "Des souvenirs inoubliables\nau soleil et sur la route" : "Une surprise vous attend";
          for (const template of [wheel.id, scratch.id]) {
            const wheelTemplate = !template.includes("scratch");
            const selector = `[data-travel-template="${wheel.id}"] ${wheelTemplate ? "h1" : "h2"}`;
            await page.goto(url(mode, template, { business: "travel", headline, secondary }), { waitUntil: "domcontentloaded" });
            const heading = page.locator(selector).first();
            const subtitle = page.getByTestId(wheelTemplate ? "christmas-wheel-subtitle" : "travel-scratch-subtitle").first();
            await expect(heading).toBeVisible();
            await expect(subtitle).toBeVisible();
            const geometry = await subtitle.evaluate(element => {
              const subtitleBounds = element.getBoundingClientRect();
              const header = element.parentElement!;
              const heading = header.querySelector("h1, h2")!;
              const headingStyle = getComputedStyle(heading);
              const halo = getComputedStyle(element, "::before");
              return {
                headerIsolation: getComputedStyle(header).isolation,
                subtitleIsolation: getComputedStyle(element).isolation,
                haloPosition: halo.position,
                haloZIndex: halo.zIndex,
                haloTop: Number.parseFloat(halo.top),
                haloHeight: Number.parseFloat(halo.height),
                subtitleHeight: subtitleBounds.height,
                subtitleTop: subtitleBounds.top,
                headingStacking: headingStyle.zIndex,
              };
            });
            expect(geometry.headerIsolation, `${template} ${mode} ${width}px`).toBe("isolate");
            expect(geometry.subtitleIsolation, `${template} ${mode} ${width}px`).toBe("auto");
            expect(geometry.haloPosition, `${template} ${mode} ${width}px`).toBe("absolute");
            expect(geometry.haloZIndex, `${template} ${mode} ${width}px`).toBe("-1");
            expect(geometry.haloTop, `${template} ${mode} ${width}px`).toBeCloseTo(geometry.subtitleHeight / 2, 1);
            expect(geometry.haloHeight / geometry.subtitleHeight, `${template} ${mode} ${width}px`).toBeCloseTo(2.6, 1);
            expect(geometry.headingStacking, `${template} ${mode} ${width}px`).toBe("auto");
            if (mode === "public" && longCopy) {
              await page.screenshot({ path: info.outputPath(`${template}-${width}-long-copy.png`), fullPage: true, animations: "disabled" });
            }
          }
        }
      }
    }
  }
});

test("Road trip applique le bleu foncé et le halo beige derrière le titre, le sous-titre et le logo", async ({ page }) => {
  await isolate(page);
  await page.setViewportSize({ width: 390, height: 850 });
  const roadtrip = TRAVEL_WHEEL_THEMES.find(theme => theme.id === "travel-roadtrip")!;
  const toRgb = (hex: string) => hex.slice(1).match(/.{2}/g)!.map(value => Number.parseInt(value, 16)).join(", ");
  for (const template of [roadtrip.id, "travel-scratch-roadtrip"]) {
    const scratch = template.includes("scratch");
    await page.goto(url("public", template, { business: "travel", secondary: "Un sous-titre de démonstration" }));
    const heading = page.locator(`[data-travel-template="travel-roadtrip"] ${scratch ? "h2" : "h1"}`).first();
    const logo = page.locator("[data-travel-template='travel-roadtrip'] header p").first();
    const subtitle = page.getByTestId(scratch ? "travel-scratch-subtitle" : "christmas-wheel-subtitle").first();
    await expect(heading).toHaveCSS("color", `rgb(${toRgb(roadtrip.text)})`);
    await expect(logo).toHaveCSS("color", `rgb(${toRgb(roadtrip.logo)})`);
    await expect(subtitle).toHaveCSS("color", `rgb(${toRgb(roadtrip.logo)})`);
    const titleHalo = await heading.evaluate(element => {
      const halo = getComputedStyle(element, "::before");
      return { position: halo.position, zIndex: halo.zIndex, height: Number.parseFloat(halo.height), headingHeight: element.getBoundingClientRect().height, background: halo.backgroundImage, clipPath: halo.clipPath };
    });
    expect(titleHalo.position).toBe("absolute");
    expect(titleHalo.zIndex).toBe("-1");
    expect(titleHalo.height / titleHalo.headingHeight).toBeCloseTo(2.6, 1);
    expect(titleHalo.background).toContain("radial-gradient");
    expect(titleHalo.background).toContain("0.68");
    expect(titleHalo.clipPath).toBe("none");
  }
});

for (const width of [320, 390, 1280]) {
  for (const mode of ["preview", "public", "game-preview"]) {
    test(`${mode} ${width}px : les sauts de ligne de Dynamique et Signature sont conservés`, async ({ page }, info) => {
      await isolate(page);
      await page.setViewportSize({ width, height: 900 });
      for (const template of ["classic", "restaurant-pop"]) {
        await page.goto(url(mode, template));
        const heading = page.locator(".okado-cocorico-promo-line");
        await expect(heading).toHaveCSS("white-space", "pre-line");
        const lineTops = await heading.evaluate(element => {
          const text = element.firstChild!;
          const value = text.textContent!;
          return [0, value.indexOf("\n") + 1].map(index => {
            const range = document.createRange();
            range.setStart(text, index); range.setEnd(text, index + 1);
            return range.getBoundingClientRect().top;
          });
        });
        expect(lineTops[1]).toBeGreaterThan(lineTops[0] + 10);
        if (width === 390) await page.screenshot({ path: info.outputPath(`${mode}-${template}.png`), fullPage: true });
      }
    });
  }
}

for (const mode of ["preview", "public", "game-preview"]) {
  test(`${mode} : Bicolore suit la couleur principale, les fonds manuels restent prioritaires`, async ({ page }, info) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 850 });
    const surface = page.locator(mode === "preview" ? ".okado-preview-surface > div" : ".okado-public-experience");
    await page.goto(url(mode, "cocorico-duo-wheel", { background: "#f2c94c" }));
    await expect(surface).toHaveCSS("background-color", "rgb(120, 180, 223)");
    await expect(surface).toHaveCSS("background-image", /120, 180, 223/);
    await expect(surface.getByRole("img", { name: "Roue de la fortune", exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath(`bicolore-${mode}.png`), fullPage: true });
    await page.goto(url(mode, "cocorico-duo-wheel", { background: "#e8dccc" }));
    await expect(surface).toHaveCSS("background-color", "rgb(232, 220, 204)");
    await page.goto(url(mode, "cocorico-duo-wheel", { background: "image" }));
    await expect(surface).toHaveCSS("background-image", /aurora-retail/);
  });

  test(`${mode} : un fond choisi manuellement reste prioritaire sur les tickets Voyage`, async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 850 });
    const surface = page.locator(mode === "preview" ? ".okado-preview-surface > div" : ".okado-public-experience");
    await page.goto(url(mode, "travel-scratch-tropical", { background: "image" }));
    await expect(surface).toHaveCSS("background-image", /aurora-retail/);
    await expect(page.getByTestId("scratch-ticket-surface")).toBeVisible();
  });

  test(`${mode} : les onze tickets n'affichent plus les phrases sous le grattage`, async ({ page }, info) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 850 });
    for (const template of IMMERSIVE_SCRATCH_TEMPLATE_IDS) {
      await page.goto(url(mode, template, { ink: "#003cb4" }));
      await expect(page.locator("canvas").first()).toBeVisible();
      const ticket = page.getByTestId("scratch-ticket-surface");
      await expect(ticket).toBeVisible();
      const ticketWidth = await ticket.evaluate((node) => Number.parseFloat(getComputedStyle(node).width));
      expect(ticketWidth).toBeLessThanOrEqual(template.startsWith("travel-scratch-") || template.startsWith("scratch-christmas-") ? 310 : 216);
      await expect(page.getByText(/Le résultat s'affiche automatiquement|Le résultat apparaît dès|Le gain sera disponible selon|Votre gain sera confirmé après/)).toHaveCount(0);
      if (template === "scratch-lilac") {
        await expect(page.getByText("Établissement de test", { exact: true }).first()).toHaveCSS("color", "rgb(33, 11, 50)");
        await expect(page.getByText("Découvrez votre cadeau", { exact: true })).toHaveCSS("color", "rgba(33, 11, 50, 0.85)");
        await page.screenshot({ path: info.outputPath(`cadeau-lilas-${mode}.png`), fullPage: true });
      }
    }
  });
}

test("game-preview : les textures d’origine des tickets sont réellement peintes dans la couche à gratter", async ({ page }, info) => {
  await isolate(page);
  await page.setViewportSize({ width: 390, height: 850 });

  for (const template of IMMERSIVE_SCRATCH_TEMPLATE_IDS) {
    await page.goto(url("game-preview", template));
    const canvas = page.locator("canvas").first();
    await expect(canvas).toBeVisible();
    if (BEAUTY_SCRATCH_TEMPLATES.some((theme) => theme.id === template)) {
      await expect(canvas).toHaveAttribute("data-foil-loaded", "true");
    }
    const cover = await canvas.evaluate((element) => {
      const context = (element as HTMLCanvasElement).getContext("2d");
      if (!context) throw new Error("Canvas 2D indisponible");
      const { width, height } = element as HTMLCanvasElement;
      const pixels = context.getImageData(0, 0, width, height).data;
      let maxAdjacentPixelDelta = 0;
      for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width - 1; x += 2) {
          const index = (y * width + x) * 4;
          const right = index + 4;
          maxAdjacentPixelDelta = Math.max(
            maxAdjacentPixelDelta,
            Math.abs(pixels[index] - pixels[right]),
            Math.abs(pixels[index + 1] - pixels[right + 1]),
            Math.abs(pixels[index + 2] - pixels[right + 2]),
          );
        }
      }
      return {
        opaque: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]].every(([x, y]) =>
          context.getImageData(Math.round(width * x), Math.round(height * y), 1, 1).data[3] === 255,
        ),
        maxAdjacentPixelDelta,
      };
    });
    expect(cover.opaque, `${template}: le revêtement d’origine doit rester opaque`).toBe(true);
    expect(cover.maxAdjacentPixelDelta, `${template}: le motif du revêtement doit être peint dans le canvas`).toBeGreaterThan(8);
    if (template === "beauty-scratch-noir-or") {
      await page.screenshot({ path: info.outputPath("scratch-noir-or-original-texture.png"), fullPage: true });
    }
  }
});

test("Wizard : le ruban du cadeau reste dans le paquet sur les largeurs prises en charge", async ({ page }, info) => {
  await isolate(page);
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto(url("game-preview", "scratch-lilac"));
    const illustration = page.getByTestId("gift-illustration");
    await expect(illustration).toBeVisible();
    const bounds = await illustration.evaluate((svg) => {
      const strokedBox = (selector: string) => {
        const element = svg.querySelector<SVGGraphicsElement>(`[data-testid="${selector}"]`);
        if (!element) throw new Error(`Illustration cadeau incomplète : ${selector}`);
        const box = element.getBBox();
        const stroke = Number.parseFloat(element.getAttribute("stroke-width") ?? "0") / 2;
        return { left: box.x - stroke, top: box.y - stroke, right: box.x + box.width + stroke, bottom: box.y + box.height + stroke };
      };
      const body = strokedBox("gift-package-body");
      const horizontal = strokedBox("gift-ribbon-horizontal");
      const vertical = strokedBox("gift-ribbon-vertical");
      const lid = horizontal;
      const packageBounds = {
        left: Math.min(body.left, lid.left),
        top: Math.min(body.top, lid.top),
        right: Math.max(body.right, lid.right),
        bottom: body.bottom,
      };
      return {
        horizontalInsideBody: horizontal.left >= body.left && horizontal.right <= body.right,
        verticalInsidePackage: vertical.left >= packageBounds.left && vertical.right <= packageBounds.right
          && vertical.top >= packageBounds.top && vertical.bottom <= packageBounds.bottom,
        verticalCentered: Math.abs((vertical.left + vertical.right) / 2 - (body.left + body.right) / 2) < 0.01,
      };
    });
    expect(bounds.horizontalInsideBody, `ruban horizontal à ${width}px`).toBe(true);
    expect(bounds.verticalInsidePackage, `ruban vertical à ${width}px`).toBe(true);
    expect(bounds.verticalCentered, `ruban centré à ${width}px`).toBe(true);
    if (width === 320 || width === 1280) {
      await page.getByTestId("scratch-ticket-surface").screenshot({ path: info.outputPath(`issue-926-gift-${width}.png`) });
    }
  }
});

for (const mode of ["wizard", "editor"]) {
  test(`${mode} : modifier la couleur principale de Bicolore met à jour son fond`, async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(url(mode, "cocorico-duo-wheel", { background: "#f2c94c" }));
    if (mode === "wizard") await selectWizardStep(page, 2);
    else await page.getByLabel("Activer le mode expert", { exact: true }).check();
    const primary = page.getByLabel(mode === "wizard" ? "Couleur principale de la roue" : "Couleur principale", { exact: true }).first();
    await primary.fill("#125634");
    await expect(primary).toHaveValue("#125634");
    const surface = page.locator('.okado-preview-surface[data-template-id="cocorico-duo-wheel"] > div').first();
    await expect(surface).toHaveCSS("background-color", "rgb(18, 86, 52)");
    await primary.fill("#456789");
    await expect(surface).toHaveCSS("background-color", "rgb(69, 103, 137)");
  });

  test(`${mode} : les couleurs propres à Cadeau lilas survivent au changement de template`, async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(url(mode, "scratch-lilac", { ink: "#003cb4" }));
    if (mode === "wizard") await selectWizardStep(page, 2);
    if (mode === "wizard") await page.getByText("Paramètres avancés", { exact: false }).first().click();
    else await page.getByLabel("Activer le mode expert", { exact: true }).check();
    const logoColor = page.getByLabel("Couleur du logo et sous-titre", { exact: true }).first();
    await expect(logoColor).toHaveValue("#210b32");
    await logoColor.fill("#123456");
    await page.getByRole("button", { name: /Corail joyeux/ }).first().click();
    await page.getByRole("button", { name: /Cadeau lilas/ }).first().click();
    await expect(logoColor).toHaveValue("#123456");
  });
}
