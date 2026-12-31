import { expect, test } from "@playwright/test";

import { assertNoPageOverflow, captureVisualAt1280, rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

const campaignQrImage = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40"/></svg>';

test("@visual-1280 : raccourci QR de la liste, dialogue existant et rendu responsive", async ({ page, context, baseURL }, info) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  await page.route(/\/api\/campaigns\/[^/]+\/qr(?:\?inline=1)?$/, (route) => route.fulfill({
    contentType: "image/svg+xml",
    body: campaignQrImage,
  }));

  const qrRequests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (/^\/api\/campaigns\/[^/]+\/qr$/.test(url.pathname)) qrRequests.push(url.pathname + url.search);
  });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dev/campaign-list-proof");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });

  const table = page.getByRole("table", { name: "Jeux et indicateurs" });
  const rows = table.getByRole("row").filter({ has: page.getByRole("rowheader") });
  await expect(rows).toHaveCount(10);
  await expect(table.getByRole("button", { name: /^Ouvrir le QR code de diffusion pour / })).toHaveCount(10);
  expect(qrRequests).toEqual([]);
  await captureVisualAt1280(page, info, "campaign-list-qr-shortcut", 720);

  for (const [width, height] of [[320, 844], [390, 844], [768, 900], [1024, 900], [1100, 900], [1200, 900], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await assertNoPageOverflow(page);
    await expect(rows).toHaveCount(10);
    await expect(rows.first().getByRole("button", { name: "Ouvrir le QR code de diffusion pour Roue de bienvenue" })).toBeVisible();
    const action = await rows.first().getByRole("button", { name: "Ouvrir le QR code de diffusion pour Roue de bienvenue" }).boundingBox();
    expect(action?.height).toBeGreaterThanOrEqual(36);
    if (width === 320 || width === 390) {
      const screenshotPath = info.outputPath(`campaign-list-${width}.png`);
      await page.screenshot({ path: screenshotPath, animations: "disabled" });
      await info.attach(`Liste Campagnes — ${width}px`, { path: screenshotPath, contentType: "image/png" });
    }
  }

  await page.setViewportSize({ width: 1280, height: 720 });
  const firstRow = rows.first();
  const directQrButton = firstRow.getByRole("button", { name: "Ouvrir le QR code de diffusion pour Roue de bienvenue" });
  const editLink = firstRow.getByRole("link", { name: "Modifier", exact: true });
  const menuButton = firstRow.getByRole("button", { name: "Ouvrir les actions du jeu" });
  const qrBox = await directQrButton.boundingBox();
  const editBox = await editLink.boundingBox();
  const menuBox = await menuButton.boundingBox();
  if (!qrBox || !editBox || !menuBox) throw new Error("Les trois actions de la campagne doivent être visibles.");
  expect(qrBox.x).toBeLessThan(editBox.x);
  expect(editBox.x).toBeLessThan(menuBox.x);

  await directQrButton.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("QR code de diffusion");
  await expect(page.getByRole("img", { name: "QR code de diffusion du jeu" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Télécharger le QR code" })).toBeEnabled();
  await expect.poll(() => qrRequests).toEqual(["/api/campaigns/wheel/qr?inline=1"]);
  const desktopDialogPath = info.outputPath("qr-dialog-direct-1280x720.png");
  await page.screenshot({ path: desktopDialogPath, animations: "disabled" });
  await info.attach("QR code ouvert directement — 1280×720", { path: desktopDialogPath, contentType: "image/png" });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Télécharger le QR code" }).click();
  const qrDownload = await downloadPromise;
  expect(qrDownload.suggestedFilename()).toBe("wheel-qr.svg");
  await expect.poll(() => qrRequests).toHaveLength(2);
  expect(qrRequests[1]).toBe("/api/campaigns/wheel/qr");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(directQrButton).toBeFocused();

  await menuButton.click();
  const menuQrItem = page.getByRole("menuitem", { name: "QR Code", exact: true });
  await expect(menuQrItem).toBeVisible();
  const visualSupports = page.getByRole("menuitem", { name: "Supports visuels" });
  await expect(visualSupports).toBeInViewport();
  await expect(visualSupports).toHaveAttribute("href", "/campaigns/wheel/visuals");
  await expect(page.getByRole("menuitem", { name: /Télécharger l.affiche/ })).toHaveCount(0);
  const copyLinkItem = page.getByRole("menuitem", { name: "Copier le lien", exact: true });
  await expect(copyLinkItem).toBeVisible();
  await expect(menuQrItem.locator("xpath=following-sibling::*[@role='menuitem'][1]")).toHaveText("Copier le lien");
  const menuPath = info.outputPath("campaign-menu-open-1280x720.png");
  await page.screenshot({ path: menuPath, animations: "disabled" });
  await info.attach("Menu contextuel préservé — 1280×720", { path: menuPath, contentType: "image/png" });
  await menuQrItem.click();
  await expect(page.getByRole("img", { name: "QR code de diffusion du jeu" })).toBeVisible();
  await expect.poll(() => qrRequests).toHaveLength(3);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.setViewportSize({ width: 1280, height: 600 });
  await menuButton.click();
  await expect(visualSupports).toBeInViewport();
  await captureVisualAt1280(page, info, "campaign-menu-open", 600);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1280, height: 720 });

  await page.goto("/dev/campaign-list-proof?q=samedi&status=paused");
  const filteredRow = page.getByRole("table", { name: "Jeux et indicateurs" }).getByRole("row").filter({ has: page.getByText("Ticket du samedi au nom volontairement très long", { exact: true }) });
  const filteredQrButton = filteredRow.getByRole("button", { name: "Ouvrir le QR code de diffusion pour Ticket du samedi au nom volontairement très long" });
  await filteredQrButton.click();
  await expect(page.getByRole("img", { name: "QR code de diffusion du jeu" })).toBeVisible();
  await expect.poll(() => qrRequests).toHaveLength(4);
  expect(qrRequests[3]).toBe("/api/campaigns/scratch/qr?inline=1");
  await page.keyboard.press("Escape");

  await page.goto("/dev/campaign-list-proof?page=2");
  const secondPageRows = page.getByRole("table", { name: "Jeux et indicateurs" }).getByRole("row").filter({ has: page.getByRole("rowheader") });
  const secondPageQrButton = secondPageRows.first().getByRole("button", { name: /^Ouvrir le QR code de diffusion pour / });
  await secondPageQrButton.click();
  await expect(page.getByRole("img", { name: "QR code de diffusion du jeu" })).toBeVisible();
  await expect.poll(() => qrRequests).toHaveLength(5);
  expect(qrRequests[4]).toBe("/api/campaigns/campaign-11/qr?inline=1");
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dev/campaign-list-proof");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const mobileTable = page.getByRole("table", { name: "Jeux et indicateurs" });
  const mobileRows = mobileTable.getByRole("row").filter({ has: page.getByRole("rowheader") });
  const mobileQrButton = mobileRows.first().getByRole("button", { name: "Ouvrir le QR code de diffusion pour Roue de bienvenue" });
  await mobileQrButton.click();
  await expect(page.getByRole("img", { name: "QR code de diffusion du jeu" })).toBeVisible();
  await expect.poll(() => qrRequests).toHaveLength(6);
  const mobileDialogPath = info.outputPath("qr-dialog-direct-390.png");
  await page.screenshot({ path: mobileDialogPath, animations: "disabled" });
  await info.attach("QR code ouvert directement — 390px", { path: mobileDialogPath, contentType: "image/png" });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(mobileQrButton).toBeFocused();
  await mobileRows.first().getByRole("button", { name: "Ouvrir les actions du jeu" }).click();
  await expect(visualSupports).toBeInViewport();
  await assertNoPageOverflow(page);
  const mobileMenuPath = info.outputPath("campaign-menu-open-390.png");
  await page.screenshot({ path: mobileMenuPath, animations: "disabled" });
  await info.attach("Menu des jeux — 390 px", { path: mobileMenuPath, contentType: "image/png" });
});
