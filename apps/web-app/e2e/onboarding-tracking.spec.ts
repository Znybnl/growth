import { expect, test, type BrowserContext, type Page, type Request } from "@playwright/test";
import { gunzipSync } from "node:zlib";
import { captureVisualAt1280, assertNoPageOverflow } from "./helpers/visual-1280";

type Packet = { event: string; distinct_id?: string; properties: Record<string, unknown> };
const accountId = "merchant-onboarding-fixture:user-onboarding-fixture";
const captured = new WeakMap<Page, Packet[]>();
const eventId = (packet: Packet) => packet.distinct_id ?? packet.properties.distinct_id;
const onboarding = (page: Page) => captured.get(page)!.filter(packet => packet.event.startsWith("onboarding_"));
const onboardingCard = (page: Page) => page.getByTestId("auth-card");

async function continueOnboarding(page: Page) {
  await onboardingCard(page).getByRole("button", { name: "Continuer", exact: true }).click();
}

function packetsFrom(request: Request): Packet[] {
  let buffer = request.postDataBuffer();
  if (!buffer?.length) return [];
  if (buffer[0] === 0x1f && buffer[1] === 0x8b) buffer = gunzipSync(buffer);
  let body = buffer.toString("utf8");
  if (body.startsWith("data=")) body = Buffer.from(new URLSearchParams(body).get("data")!, "base64").toString("utf8");
  const value = JSON.parse(body);
  return Array.isArray(value) ? value : value.batch ?? (value.event ? [value] : []);
}

test.use({ viewport: { width: 1280, height: 720 },
  userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36" });

test.beforeEach(async ({ page }) => {
  const packets: Packet[] = [];
  captured.set(page, packets);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
    Object.defineProperty(navigator, "userAgentData", { get: () => undefined });
  });
  await page.route(/https:\/\/[^/]*posthog\.com\//, async route => {
    packets.push(...packetsFrom(route.request()));
    await route.fulfill({ json: { status: 1 } });
  });
  await page.route("**/_vercel/insights/**", route => route.fulfill({ body: "" }));
  await page.route("**/api/**", route => route.fulfill({ json: { items: [], results: [] } }));
});

async function acceptBeforeVisit(context: BrowserContext, baseURL: string) {
  await context.addCookies([{ name: "okado_analytics_consent", url: baseURL,
    value: encodeURIComponent(JSON.stringify({ version: "2026-10-15", choice: "accepted", decidedAt: Date.now() })) }]);
}

async function fillProfile(page: Page) {
  await page.getByLabel("Nom de l’enseigne").fill("PRIVATE_STORE_FIXTURE");
  await page.getByLabel("Secteur d’activité").selectOption("Beauté");
  await page.getByLabel("Ville /").fill("PRIVATE_CITY_FIXTURE");
}

async function reachPin(page: Page) {
  await fillProfile(page);
  await continueOnboarding(page);
  await expect(page.getByRole("heading", { name: "Développez votre visibilité" })).toBeVisible();
  await continueOnboarding(page);
  await expect(page.getByLabel("Votre code PIN marchand")).toBeVisible();
}

function expectPrivateInputsAbsent(page: Page) {
  expect(JSON.stringify(onboarding(page))).not.toMatch(/PRIVATE_|"9462"|onboarding@example\.test/);
  for (const event of onboarding(page)) {
    expect(eventId(event)).toBe(accountId);
    expect(event.properties.merchantUserId).toBe("user-onboarding-fixture");
  }
}

test("onboarding centers its left panel and matches authentication field outlines", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dev/onboarding-tracking");

  await expect(page.getByLabel("Prénom/Nom du référent (facultatif)")).toBeVisible();
  const column = await page.locator(".okado-auth-column").boundingBox();
  const brand = await page.getByTestId("auth-brand").boundingBox();
  const card = await page.getByTestId("auth-card").boundingBox();
  expect(column).not.toBeNull();
  expect(brand).not.toBeNull();
  expect(card).not.toBeNull();
  const contentCenter = (brand!.y + card!.y + card!.height) / 2;
  expect(Math.abs(contentCenter - (column!.y + column!.height / 2))).toBeLessThan(4);
  await expect(page.getByTestId("auth-promo-art")).toBeVisible();
  await expect(page.getByTestId("auth-promo-copy")).toContainText("Votre premier jeu commence ici.");
  await expect(page.getByText("Ajoutez les liens qui vous sont utiles")).toBeVisible();

  const companyName = page.getByLabel("Nom de l’enseigne");
  await expect(companyName).toHaveCSS("border-top-color", "rgb(203, 197, 207)");
  await companyName.focus();
  await expect(companyName).toHaveCSS("border-top-color", "rgb(97, 31, 105)");

  await page.setViewportSize({ width: 1280, height: 560 });
  await expect(page.locator(".okado-auth-column")).toHaveCSS("padding-top", "12px");
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(560);
  await expect(companyName).toBeVisible();
});

test("Google landing screen: anonymous history joined before onboarding steps and successful save @visual-1280", async ({ page, context, baseURL }, info) => {
  await acceptBeforeVisit(context, baseURL!);
  await page.goto("/connexion");
  const packets = captured.get(page)!;
  await expect.poll(() => packets.some(packet => packet.event === "$pageview")).toBe(true);
  const anonymousId = eventId(packets.find(packet => packet.event === "$pageview")!);
  await page.goto("/dev/onboarding-tracking");
  await expect.poll(() => onboarding(page).filter(packet => packet.event === "onboarding_started").length).toBe(1);
  await expect(page.getByRole("group", { name: "Progression de l’onboarding" })).toContainText("Étape 1 sur 3");
  await expect(page.getByRole("button", { name: /Passer/ })).toHaveCount(0);
  const identified = packets.find(packet => packet.event === "$identify")!;
  expect(identified.properties.$anon_distinct_id).toBe(anonymousId);
  const start = onboarding(page).find(packet => packet.event === "onboarding_started")!;
  expect(packets.indexOf(identified)).toBeLessThan(packets.indexOf(start));

  await fillProfile(page);
  await captureVisualAt1280(page, info, "onboarding-profile");
  await continueOnboarding(page);
  await page.getByLabel("Instagram").fill("https://instagram.com/PRIVATE_LINK_FIXTURE");
  await page.getByRole("button", { name: "Ajouter d’autres liens" }).click();
  await page.getByLabel("Facebook").fill("https://facebook.com/PRIVATE_SECONDARY_FIXTURE");
  await captureVisualAt1280(page, info, "onboarding-links");
  await page.getByRole("button", { name: "Masquer les autres liens" }).click();
  await continueOnboarding(page);
  await page.getByLabel("Votre code PIN marchand").fill("9462");
  await captureVisualAt1280(page, info, "onboarding-pin");

  let savedPayload: Record<string, unknown> | undefined;
  await page.route("**/api/onboarding", route => {
    savedPayload = route.request().postDataJSON() as Record<string, unknown>;
    return route.fulfill({ json: { merchant: { onboardingCompleted: true } } });
  });
  await page.getByRole("button", { name: "Terminer la configuration", exact: true }).click();
  await expect.poll(() => onboarding(page).filter(packet => packet.event === "onboarding_step_completed").length).toBe(3);
  expect(savedPayload).toMatchObject({
    redemptionPin: "9462",
    facebookUrl: "https://facebook.com/PRIVATE_SECONDARY_FIXTURE",
    restaurantEmail: "",
    websiteUrl: "",
  });
  expect(onboarding(page).filter(packet => packet.event === "onboarding_step_viewed").map(packet => packet.properties.step)).toEqual(["profil", "reseaux", "pin"]);
  expect(onboarding(page).some(packet => packet.event === "onboarding_completed")).toBe(false);
  expectPrivateInputsAbsent(page);
});

test("progress, optional links, collapse state and mobile widths stay clear", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dev/onboarding-tracking");
  await page.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();

  const progress = page.getByRole("group", { name: "Progression de l’onboarding" });
  await expect(progress).toContainText("Étape 1 sur 3");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Parlons de votre établissement");
  await expect(page.getByLabel("Prénom", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Nom", { exact: true })).toHaveCount(0);
  await expect(page.getByPlaceholder("Ex. : Maison Botanique")).toBeVisible();
  await expect(page.getByPlaceholder("Ex. : Bordeaux")).toBeVisible();

  await fillProfile(page);
  await continueOnboarding(page);
  await expect(progress).toContainText("Étape 2 sur 3");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Développez votre visibilité");
  await expect(page.getByText("Tous les liens sont facultatifs et pourront être renseignés plus tard dans Mon compte.")).toBeVisible();
  await expect(page.getByText("Si votre fiche n’apparaît pas, vous pouvez continuer sans la sélectionner.")).toBeVisible();

  const additionalLinks = page.getByRole("button", { name: "Ajouter d’autres liens" });
  await expect(additionalLinks).toBeVisible();
  await expect(page.getByLabel("Facebook")).toBeHidden();
  await additionalLinks.click();
  const facebook = page.getByLabel("Facebook");
  await expect(facebook).toBeVisible();
  await facebook.fill("https://facebook.com/PRIVATE_SECONDARY_FIXTURE");
  await page.getByRole("button", { name: "Masquer les autres liens" }).click();
  await expect(facebook).toBeHidden();
  await page.getByRole("button", { name: "Afficher les liens déjà renseignés" }).click();
  await expect(facebook).toHaveValue("https://facebook.com/PRIVATE_SECONDARY_FIXTURE");

  for (const width of [320, 360, 390, 414, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 720 });
    await assertNoPageOverflow(page);
  }

  await page.getByRole("button", { name: "Masquer les autres liens" }).click();
  await continueOnboarding(page);
  await expect(progress).toContainText("Étape 3 sur 3");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sécurisez la remise des cadeaux");
  await expect(page.getByLabel("Votre code PIN marchand")).toHaveValue("0000");

  let savedPayload: Record<string, unknown> | undefined;
  await page.route("**/api/onboarding", route => {
    savedPayload = route.request().postDataJSON() as Record<string, unknown>;
    return route.fulfill({ json: { merchant: { onboardingCompleted: true } } });
  });
  await page.getByRole("button", { name: "Terminer la configuration", exact: true }).click();
  await expect.poll(() => savedPayload).toBeDefined();
  expect(savedPayload).toMatchObject({
    facebookUrl: "https://facebook.com/PRIVATE_SECONDARY_FIXTURE",
    redemptionPin: "0000",
  });
});

test("a secondary-link URL validation error shows the expanded link section", async ({ page }) => {
  await page.goto("/dev/onboarding-tracking");
  await page.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();
  await fillProfile(page);
  await continueOnboarding(page);
  await page.getByRole("button", { name: "Ajouter d’autres liens" }).click();

  const facebook = page.getByLabel("Facebook");
  await facebook.fill("https://bad url");
  await expect(facebook).toHaveValue("https://bad url");
  await page.getByRole("button", { name: "Masquer les autres liens" }).click();
  await continueOnboarding(page);

  await page.route("**/api/onboarding", route => route.fulfill({ status: 400, json: { error: "URL invalide." } }));
  await page.getByRole("button", { name: "Terminer la configuration", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Développez votre visibilité" })).toBeVisible();
  await expect(page.getByText("URL invalide.", { exact: true })).toBeVisible();
  await expect(facebook).toBeVisible();
  await expect(facebook).toHaveValue("https://bad url");
});

test("refusal, late consent, withdrawal and focus keep tracking optional and deduplicated", async ({ page }) => {
  await page.goto("/dev/onboarding-tracking");
  await page.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();
  await continueOnboarding(page);
  await expect(page.getByText("Renseignez le nom de l’enseigne pour continuer.")).toBeVisible();
  expect(captured.get(page)).toEqual([]);
  await page.getByRole("button", { name: "Gérer les cookies" }).click();
  await page.getByRole("button", { name: "Accepter les cookies", exact: true }).click();
  await expect.poll(() => onboarding(page).filter(packet => packet.event === "onboarding_started").length).toBe(1);
  await page.evaluate(() => {
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(onboarding(page).filter(packet => packet.event === "onboarding_started")).toHaveLength(1);
  expect(onboarding(page).filter(packet => packet.event === "onboarding_step_viewed")).toHaveLength(1);
  await page.getByRole("button", { name: "Gérer les cookies" }).click();
  await page.getByRole("button", { name: "Continuer sans accepter", exact: true }).click();
  const count = captured.get(page)!.length;
  await fillProfile(page);
  await continueOnboarding(page);
  await expect(page.getByRole("heading", { name: "Développez votre visibilité" })).toBeVisible();
  expect(captured.get(page)).toHaveLength(count);
  await page.getByRole("button", { name: "Gérer les cookies" }).click();
  await page.getByRole("button", { name: "Accepter les cookies", exact: true }).click();
  await expect.poll(() => onboarding(page).filter(packet => packet.event === "onboarding_step_viewed").map(packet => packet.properties.step)).toEqual(["profil", "reseaux"]);
  expect(onboarding(page).filter(packet => packet.event === "onboarding_started")).toHaveLength(1);
  expectPrivateInputsAbsent(page);
});

test("mobile: validation, HTTP, malformed response and network failures have stable codes without input values", async ({ page, context, baseURL }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await acceptBeforeVisit(context, baseURL!);
  await page.goto("/dev/onboarding-tracking");
  await expect.poll(() => onboarding(page).some(packet => packet.event === "onboarding_started")).toBe(true);
  await continueOnboarding(page);
  await reachPin(page);
  await page.getByLabel("Votre code PIN marchand").fill("");
  await page.getByRole("button", { name: "Terminer la configuration", exact: true }).click();
  await expect(page.getByText("Le code PIN doit contenir exactement 4 chiffres.")).toBeVisible();
  await assertNoPageOverflow(page);
  await page.screenshot({ path: info.outputPath("onboarding-mobile-error-390.png"), fullPage: true });
  await page.getByLabel("Votre code PIN marchand").fill("9462");
  for (const failure of ["http_error", "invalid_response", "network_error"] as const) {
    await page.route("**/api/onboarding", route => failure === "network_error" ? route.abort("failed")
      : failure === "http_error" ? route.fulfill({ status: 500, json: { error: "PRIVATE_SERVER_ERROR_FIXTURE" } })
        : route.fulfill({ status: 200, contentType: "application/json", body: "invalid json" }));
    await page.getByRole("button", { name: "Terminer la configuration", exact: true }).click();
    await expect.poll(() => onboarding(page).some(packet => packet.properties.errorType === failure)).toBe(true);
  }
  const failures = onboarding(page).filter(packet => packet.event === "onboarding_failed");
  expect(failures.map(packet => [packet.properties.step, packet.properties.errorType])).toEqual([
    ["profil", "validation"], ["pin", "validation"], ["pin", "http_error"],
    ["pin", "invalid_response"], ["pin", "network_error"],
  ]);
  expect(onboarding(page).filter(packet => packet.event === "onboarding_step_completed").map(packet => packet.properties.step)).toEqual(["profil", "reseaux"]);
  expectPrivateInputsAbsent(page);
});
