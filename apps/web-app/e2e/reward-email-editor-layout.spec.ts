import { expect, test } from "@playwright/test";
import {
  assertNoPageOverflow,
  captureVisualAt1280,
  rejectAnalyticsForVisualTests,
} from "./helpers/visual-1280";

test("l’éditeur d’e-mail affiche le formulaire à gauche et l’aperçu à droite sur desktop @visual-1280", async ({ page, context, baseURL }, testInfo) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/dev/template-rendering-proof?mode=email-tracking");

  const form = page.getByTestId("email-editor-form");
  const preview = page.getByTestId("email-editor-preview");
  await expect(form).toBeVisible();
  await expect(preview).toBeVisible();
  const formBox = await form.boundingBox();
  const previewBox = await preview.boundingBox();
  expect(formBox).not.toBeNull();
  expect(previewBox).not.toBeNull();
  expect(formBox!.x + formBox!.width).toBeLessThanOrEqual(previewBox!.x + 1);
  expect(Math.abs(formBox!.y - previewBox!.y)).toBeLessThanOrEqual(1);
  await assertNoPageOverflow(page);

  await page.getByLabel("Objet", { exact: true }).fill("Objet mis à jour en direct");
  await expect(page.getByTestId("email-preview-subject")).toHaveText("Objet mis à jour en direct");
  await captureVisualAt1280(page, testInfo, "reward-email-editor", 720);
  await captureVisualAt1280(page, testInfo, "reward-email-editor", 600);
});

test("l’éditeur d’e-mail reste empilé et sans débordement sur mobile", async ({ page, context, baseURL }) => {
  await rejectAnalyticsForVisualTests(context, baseURL!);
  await page.route(/https:\/\//, (route) => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dev/template-rendering-proof?mode=email-tracking");

  const form = page.getByTestId("email-editor-form");
  const preview = page.getByTestId("email-editor-preview");
  await expect(form).toBeVisible();
  await expect(preview).toBeVisible();
  const formBox = await form.boundingBox();
  const previewBox = await preview.boundingBox();
  expect(formBox).not.toBeNull();
  expect(previewBox).not.toBeNull();
  expect(formBox!.y + formBox!.height).toBeLessThanOrEqual(previewBox!.y + 1);
  expect(formBox!.width).toBeLessThanOrEqual(390);
  expect(previewBox!.width).toBeLessThanOrEqual(390);
  await assertNoPageOverflow(page);
});
