import { analyticsConsentScenarios } from "../../../tests/analytics-consent-scenarios";
import { expect, test } from "@playwright/test";

analyticsConsentScenarios("/", "/tarifs");

test("le CTA ne transmet au SaaS que les trois UTM validés", async ({ page }) => {
  await page.goto("/?utm_source=ChatGPT.com&utm_medium=referral&utm_campaign=issue_862&email=private%40example.test&token=secret#private");
  const cta = page.locator('a[href*="/inscription"]').first();
  const initialHref = await cta.getAttribute("href");
  expect(initialHref).toBeTruthy();
  const target = new URL(initialHref!, page.url());
  await page.route((url) => url.origin === target.origin && url.pathname === "/inscription", (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>Inscription test</title><h1>Inscription</h1>" }),
  );

  const navigation = page.waitForURL((url) => url.origin === target.origin && url.pathname === "/inscription");
  await cta.click();
  await navigation;

  const destination = new URL(page.url());
  expect(destination.searchParams.get("utm_source")).toBe("chatgpt.com");
  expect(destination.searchParams.get("utm_medium")).toBe("referral");
  expect(destination.searchParams.get("utm_campaign")).toBe("issue_862");
  expect(destination.search).not.toContain("email");
  expect(destination.search).not.toContain("token");
  expect(destination.hash).toBe("");
});

test("page de règlement exclue du bandeau et du gestionnaire de cookies", async ({ page }) => {
  await page.route(/https:\/\/[^/]*posthog\.com\//, route => route.abort());
  await page.goto("/campaign/reglement");
  await expect(page.locator("#okado-cookie-preferences")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Gérer les cookies" })).toHaveCount(0);
});
