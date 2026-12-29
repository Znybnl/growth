import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { betaReplayPolicy } from "./beta-replay-policy.ts";
import { BETA_REPLAY_LEASE_MS, BETA_REPLAY_VERSION, betaReplayPage, validBetaReplayLease } from "./beta-replay-contract.ts";
import { betaReplayUrl, maskBetaReplayInput, maskBetaReplayText, maskBetaReplayAttribute } from "./beta-replay-privacy.ts";

const now = Date.parse("2026-11-10T12:00:00Z");
const user = { id: "user-fixture", merchantId: "merchant-fixture", createdAt: "2026-10-30T22:59:59.999Z" };

test("all authenticated beta accounts are eligible, including those created after 30 October", () => {
  for (const createdAt of ["2026-10-01T00:00:00Z", "2026-10-30T23:00:00.000Z", "2026-11-01T12:00:00Z"]) {
    assert.equal(betaReplayPolicy({ ...user, createdAt }, "closed_beta", "212872", now).enabled, true);
  }
});

test("public/default phase, unrelated project and anonymous access fail closed", () => {
  for (const phase of [undefined, "", "public", "true", "CLOSED_BETA"]) assert.equal(betaReplayPolicy(user, phase, "212872", now).enabled, false);
  for (const project of [undefined, "272039"]) assert.equal(betaReplayPolicy(user, "closed_beta", project, now).enabled, false);
  assert.equal(betaReplayPolicy(null, "closed_beta", "212872", now).enabled, false);
  assert.equal(betaReplayPolicy({ id: undefined, merchantId: user.merchantId }, "closed_beta", "212872", now).enabled, false);
});

test("server lease expires without polling or trusting client-side dates", () => {
  const policy = betaReplayPolicy(user, "closed_beta", "212872", now);
  assert.equal(policy.subject, "merchant-fixture:user-fixture");
  assert.equal(validBetaReplayLease(policy, now), true);
  assert.equal(validBetaReplayLease(policy, now + BETA_REPLAY_LEASE_MS), false);
  for (const change of [{ expiresAt: now + BETA_REPLAY_LEASE_MS + 1 }, { issuedAt: now + 1 }, { subject: "person@example.test" }, { version: "other" }, { enabled: false }]) {
    assert.equal(validBetaReplayLease({ ...policy, ...change }, now), false);
  }
});

test("public games, authentication, personal data and admin are excluded; URLs remove IDs/query/hash", () => {
  for (const path of ["/campaign/private", "/campaign/private/preview-embed", "/redeem/private", "/connexion", "/inscription", "/account", "/data", "/caisse", "/caisse/fidelite", "/admin", "/locations", "/unknown", "/dev/beta-replay"]) assert.equal(betaReplayPage(path), null, path);
  assert.equal(betaReplayPage("/campaigns/private-id/edit/guided"), "/campaigns/[id]/edit/guided");
  assert.equal(betaReplayPage("/campaigns/private-id/visuals"), "/campaigns/[id]/visuals");
  assert.equal(betaReplayUrl("https://app.okado.app/campaigns/private-id/poster?token=secret#private"), "https://app.okado.app/campaigns/[id]/poster");
  assert.equal(betaReplayUrl("https://app.okado.app/redeem/private"), "https://app.okado.app/redacted");
});

test("ordinary text is visible while explicitly marked participant data stays masked", () => {
  assert.equal(maskBetaReplayText("Continuer"), "Continuer");
  for (const description of ["Le type de jeu.", "Le texte affiché à vos clients.", "Donnez à la campagne votre signature.", "Configurez vos récompenses et leurs probabilités.", "Composez les actions proposées avant le jeu.", "person@example.test", "Appelez le 06 12 34 56 78", "https://example.test/promo"]) assert.equal(maskBetaReplayText(description), description);
  const inFrame = approved => ({ ownerDocument: { defaultView: { frameElement: { hasAttribute: () => approved } } }, closest: () => null });
  assert.equal(maskBetaReplayText("Continuer", inFrame(false)), "*********");
  assert.equal(maskBetaReplayText("Continuer", inFrame(true)), "Continuer");
  for (const name of ["href", "src", "id", "data-private", "value"]) assert.equal(maskBetaReplayAttribute(name, "secret@example.test"), "");
  for (const name of ["title", "aria-label", "placeholder"]) assert.equal(maskBetaReplayAttribute(name, "Titre visible"), "Titre visible");
  const privateAttr = { closest: selector => selector === "[data-replay-private], .ph-no-capture" ? {} : null };
  assert.equal(maskBetaReplayText("Nom participant", privateAttr), "*** ***********");
  assert.equal(maskBetaReplayAttribute("aria-label", "Nom participant", privateAttr), "Nom participant");
  assert.equal(maskBetaReplayAttribute("placeholder", "E-mail", privateAttr), "E-mail");
  const input = (tagName, type, privateField = false) => ({ tagName, getAttribute: name => name === "type" ? type : null, closest: selector => privateField && selector === "[data-replay-private], .ph-no-capture" ? {} : null });
  assert.equal(maskBetaReplayInput("non-secret value", input("INPUT", "text")), "non-secret value");
  assert.equal(maskBetaReplayInput("participant@example.test", input("INPUT", "email", true)), "************************");
  assert.equal(maskBetaReplayInput("password-secret", input("INPUT", "password")), "***************");
  assert.equal(maskBetaReplayAttribute("style", "background: url(secret)"), "");
  assert.equal(maskBetaReplayAttribute("style", "padding: 12px"), "padding: 12px");
  assert.equal(maskBetaReplayAttribute("style", "background-image: url('/images/templates/travel/elegant.webp')"), 'background-image: url("https://app.okado.app/images/templates/travel/elegant.webp")');
  assert.equal(maskBetaReplayAttribute("style", "background-image: url('/uploads/private-campaign.png')"), "");
  assert.equal(maskBetaReplayAttribute("style", "background: linear-gradient(135deg, #c49a43, #f1d98f 48%, #c49a43)"), "background: linear-gradient(135deg, #c49a43, #f1d98f 48%, #c49a43)");
  assert.equal(maskBetaReplayAttribute("style", "background: linear-gradient(135deg, #c49a43, #f1d98f), url('/images/templates/travel/roadtrip.webp')"), 'background: linear-gradient(135deg, #c49a43, #f1d98f), url("https://app.okado.app/images/templates/travel/roadtrip.webp")');
  assert.equal(maskBetaReplayAttribute("style", "color:#abcdef; background-color:rgba(1, 2, 3, 0.5);text-align:center;font-weight:700;transform:scale(0.5);background-image:url(private)"), "color:#abcdef; background-color:rgba(1, 2, 3, 0.5);text-align:center;font-weight:700;transform:scale(0.5)");
  assert.equal(maskBetaReplayAttribute("style", "color:var(--private);transform:scale(var(--private));background-color:url(private)"), "");
  assert.equal(maskBetaReplayAttribute("style", "--private-name: private-css-secret;content:'private-css-secret';width:10px"), "width:10px");
  const css = { tagName: "LINK", getAttribute: name => name === "rel" ? "stylesheet" : "/_next/static/chunks/%5Broot-of-the-server%5D__0ry6g9mr6y4s7._.css?cache=1" };
  assert.equal(maskBetaReplayAttribute("_cssText", ".p-8 {padding: 2rem}", css), ".p-8 {padding: 2rem}");
  const externalCss = { tagName: "LINK", getAttribute: name => name === "rel" ? "stylesheet" : "https://private.example/_next/static/css/private.css" };
  assert.equal(maskBetaReplayAttribute("_cssText", "private-css-secret", externalCss), "");
  assert.equal(maskBetaReplayAttribute("_cssText", "private-css-secret"), "");
  assert.equal(maskBetaReplayAttribute("href", "https://private.example/_next/static/private.css"), "");
  const image = { tagName: "IMG" };
  assert.equal(maskBetaReplayAttribute("src", "/images/scratch-templates/beauty-noir-or.webp", image), "https://app.okado.app/images/scratch-templates/beauty-noir-or.webp");
  assert.equal(maskBetaReplayAttribute("src", "/_next/image?url=%2Fimages%2Fscratch-templates%2Fbeauty-noir-or.webp&w=640&q=75", image), "https://app.okado.app/images/scratch-templates/beauty-noir-or.webp");
  assert.equal(maskBetaReplayAttribute("src", "/_next/image?url=%2Fimages%2Ftemplates%2Ftravel%2Felegant.webp&w=640&q=75", image), "https://app.okado.app/images/templates/travel/elegant.webp");
  for (const url of ["/_next/image?url=%2Fuploads%2Fclient.png", "/_next/image?url=https%3A%2F%2Fevil.test%2Fimages%2Fscratch-templates%2Fx.webp", "/_next/image?url=%2Fimages%2F..%2Fuploads%2Fclient.png", "https://evil.test/_next/image?url=%2Fimages%2Fscratch-templates%2Fx.webp"]) assert.equal(maskBetaReplayAttribute("src", url, image), "");
  for (const url of ["https://evil.test/images/scratch-templates/beauty-noir-or.webp", "/uploads/customer.png", "/images/scratch-templates/../../uploads/customer.png"]) assert.equal(maskBetaReplayAttribute("src", url, image), "");
});

test("Tailwind layout tokens survive independently of rejected private tokens", () => {
  const layout = "fixed inset-y-0 w-[248px] shadow-[8px_0_32px_rgba(72,26,84,0.12)] lg:translate-x-0 [&>*]:shrink-0 lg:ml-[248px] bg-[#16ca2e]/10";
  assert.equal(maskBetaReplayAttribute("class", layout), layout);
  assert.equal(maskBetaReplayAttribute("class", `${layout} bg-[url(https://private.test/logo)] content-['secret'] person@example.test`), layout);
  assert.equal(maskBetaReplayAttribute("data-state", "open"), "open");
  assert.equal(maskBetaReplayAttribute("data-state", "private-state"), "");
  assert.equal(maskBetaReplayAttribute("data-orientation", "vertical"), "vertical");
  for (const [name, value] of [["data-layout", "wide"], ["data-layout", "compact"], ["data-inline-preview", "true"], ["data-inline-preview", "false"], ["data-step-index", "4"], ["data-promo-variant", "inspired"], ["data-slot", "button"], ["data-align", "right"], ["data-added", "true"], ["data-recommended", "false"], ["data-travel-template", "travel-roadtrip"]]) assert.equal(maskBetaReplayAttribute(name, value), value);
  for (const [name, value] of [["data-layout", "wide@example.test"], ["data-inline-preview", "secret"], ["data-step-index", "secret"], ["data-travel-template", "private@example.test"]]) assert.equal(maskBetaReplayAttribute(name, value), "");
  assert.equal(maskBetaReplayAttribute("data-replay-preview", ""), "true");
  assert.equal(maskBetaReplayAttribute("data-replay-visible", ""), "true");
  const icon = { closest: () => ({}) };
  assert.equal(maskBetaReplayAttribute("d", "M 2 4 L 8 12", icon), "M 2 4 L 8 12");
  assert.equal(maskBetaReplayAttribute("stroke", "currentColor", icon), "currentColor");
  assert.equal(maskBetaReplayAttribute("d", "private-vector-secret", icon), "");
  assert.equal(maskBetaReplayAttribute("d", "M 2 4 L 8 12"), "");
  const previewSvgPath = { closest: selector => selector === "svg" || selector === "[data-replay-visible]" ? {} : null };
  assert.equal(maskBetaReplayAttribute("d", "M 2 4 L 8 12", previewSvgPath), "M 2 4 L 8 12");
  assert.equal(maskBetaReplayAttribute("stroke", "#123456", previewSvgPath), "#123456");
});

// Real route handler, with auth as the only test double; no database or customer data.
let session = { user };
let authCalls = 0;
registerHooks({ resolve(specifier, context, next) {
  if (specifier === "@/lib/auth") return { url: "data:text/javascript,export const getAuthenticatedReplayIdentity=()=>globalThis.__betaReplayAuth()", shortCircuit: true };
  return next(specifier, context);
} });
globalThis.__betaReplayAuth = async () => { authCalls++; if (session instanceof Error) throw session; return session?.user ?? null; };
const { GET } = await import("../app/api/analytics/beta-replay-policy/route.ts");

test("private policy authenticates the actual user and ignores client claims; kill switch survives auth outage", async () => {
  process.env.OKADO_REPLAY_PHASE = "closed_beta";
  process.env.POSTHOG_PROJECT_ID = "212872";
  let response = await GET(new Request("https://app.okado.app/api/analytics/beta-replay-policy?createdAt=2020-01-01"));
  assert.equal(response.headers.get("cache-control"), "private, no-store, max-age=0");
  assert.equal(response.headers.get("vary"), "Cookie");
  assert.equal((await response.json()).version, BETA_REPLAY_VERSION);
  session = { user: { ...user, createdAt: "2026-11-01T00:00:00Z" } };
  assert.equal((await (await GET()).json()).enabled, true);
  session = null;
  assert.equal((await GET()).status, 401);
  session = new Error("Auth unavailable");
  assert.equal((await GET()).status, 503);
  const calls = authCalls;
  process.env.OKADO_REPLAY_PHASE = "public";
  response = await GET();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).enabled, false);
  assert.equal(authCalls, calls);
});

test("missing client key or disabled client tracking creates no SDK, timer, listener or request", async () => {
  const { startBetaReplayBoundary } = await import("./beta-replay-client.ts");
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const enabled = process.env.NEXT_PUBLIC_POSTHOG_ENABLED;
  try {
    // No browser globals are provided: even registering a listener would fail this test.
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    startBetaReplayBoundary()();
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_fixture";
    process.env.NEXT_PUBLIC_POSTHOG_ENABLED = "false";
    startBetaReplayBoundary()();
  } finally {
    if (key === undefined) delete process.env.NEXT_PUBLIC_POSTHOG_KEY; else process.env.NEXT_PUBLIC_POSTHOG_KEY = key;
    if (enabled === undefined) delete process.env.NEXT_PUBLIC_POSTHOG_ENABLED; else process.env.NEXT_PUBLIC_POSTHOG_ENABLED = enabled;
  }
});
