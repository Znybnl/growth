import { expect, test } from "@playwright/test";
import { blogPosts, publicBlogPosts } from "../src/lib/blog";
import { publicContent } from "../src/lib/public-content";

test("production excludes drafts from routes, listing, sitemap and public links", async ({ request }) => {
  const drafts = blogPosts.filter((post) => post.draft);
  const easterGuide = blogPosts.find((post) => post.path === "/blog/animation-commerciale-paques");
  expect(easterGuide?.draft).toBeFalsy();
  expect(easterGuide?.requiresApproval).toBe(true);
  expect(easterGuide?.publicationApproval).toEqual({ approver: "Pierre-Henri BRUNELLE", date: "2026-12-05" });
  expect(drafts.map((post) => post.path)).not.toContain("/blog/animation-salon-coiffure");
  expect(drafts).toHaveLength(1);
  expect(drafts.map((post) => post.path)).toEqual(["/blog/jeu-qr-code-file-attente-commerce"]);
  expect(blogPosts.some((post) => post.path === "/blog/jeu-qr-code-salon-coiffure")).toBe(false);
  expect((await request.get("/blog/jeu-qr-code-salon-coiffure")).status()).toBe(404);
  expect(drafts.length).toBeGreaterThan(0);
  const index = await (await request.get("/blog")).text();
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const post of drafts) {
    expect((await request.get(post.path)).status(), post.path).toBe(404);
    expect(index).not.toContain(post.path);
    expect(sitemap).not.toContain(post.path);
  }
  const paths = ["/", "/blog", "/guides", "/restaurants", "/instituts-beaute", "/tarifs", ...publicContent.map((p) => p.path), ...publicBlogPosts.map((p) => p.path)];
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    for (const draft of drafts) expect(html, path).not.toContain(`href="${draft.path}`);
  }
});

test("approved Easter 2027 guide is public with real publication metadata", async ({ page, request }) => {
  const slug = "/blog/animation-commerciale-paques";
  expect((await page.goto(slug))?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Animation de Pâques en magasin : 5 idées à organiser" })).toBeVisible();
  await expect(page).toHaveTitle(/Animation commerciale à Pâques : 5 idées pour votre magasin/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", "Chasse aux indices, atelier, découverte produit ou jeu QR : comparez cinq idées d’animation de Pâques selon le budget et les contraintes de votre commerce.");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://www.okado.app${slug}`);
  await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute("content", "2026-12-05");
  await expect(page.locator('meta[property="article:modified_time"]')).toHaveAttribute("content", "2026-12-05");
  await expect(page.getByRole("link", { name: "Découvrir le fonctionnement d’Okado", exact: true })).toHaveAttribute("href", "/comment-ca-marche");
  await expect(page.getByRole("link", { name: "fonctionnement d’Okado", exact: true })).toHaveAttribute("href", "/comment-ca-marche");
  for (const related of ["/blog/cout-animation-commerciale-commerce", "/blog/choisir-lots-jeu-qr-code-commerce"]) {
    expect(await page.locator(`a[href="${related}"]`).count()).toBeGreaterThan(0);
  }
  await expect(page.getByRole("img", { name: "Illustration d’une commerçante préparant une vitrine de printemps avec des décorations de Pâques" })).toBeVisible();
  expect((await request.get("/images/blog/animation-commerciale-paques.webp")).status()).toBe(200);
  const graph = (await page.locator('script[type="application/ld+json"]').allTextContents()).flatMap((value) => JSON.parse(value)["@graph"] ?? []);
  expect(graph.find((item) => item["@type"] === "BlogPosting")).toMatchObject({
    datePublished: "2026-12-05",
    dateModified: "2026-12-05",
    headline: "Animation de Pâques en magasin : 5 idées à organiser",
  });
  expect(await (await request.get("/sitemap.xml")).text()).toContain(`https://www.okado.app${slug}`);
});

test("approved pilot is visible with valid metadata and incoming links", async ({ page, request }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const slug = "/blog/choisir-lots-jeu-qr-code-commerce";
  const response = await page.goto(slug);
  expect(response?.status()).toBe(200);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://www.okado.app${slug}`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", "Trouvez des idées de lots pour votre jeu en magasin : exemples par métier, budget fictif, stocks et conseils pour préparer la remise.");
  await expect(page).toHaveTitle(/Quels lots pour un jeu QR code en magasin/);
  await expect(page.getByText("Guide préparé avec une assistance IA et publié par Okado", { exact: false })).toBeVisible();
  await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute("content", "2026-11-11");
  await expect(page.getByRole("link", { name: "Essayer Okado gratuitement" })).toHaveAttribute("href", "https://app.okado.app/inscription");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const table = page.getByRole("region", { name: "Budget fictif maximal des lots" });
  await table.focus();
  await expect(table).toBeFocused();
  expect(await table.evaluate((element) => element.scrollWidth)).toBeGreaterThan(await table.evaluate((element) => element.clientWidth));
  await page.screenshot({ path: testInfo.outputPath("pilote-mobile.png"), fullPage: true });
  const graph = (await page.locator('script[type="application/ld+json"]').allTextContents()).flatMap((v) => JSON.parse(v)["@graph"] ?? []);
  expect(graph.find((item) => item["@type"] === "BlogPosting")).toMatchObject({ datePublished: "2026-11-11", headline: "Comment choisir les lots d’un jeu QR code pour son commerce ?" });
  expect(await (await request.get("/sitemap.xml")).text()).toContain(`https://www.okado.app${slug}`);
  for (const path of ["/blog/animer-point-de-vente-qr-code", "/blog/roue-ou-ticket-a-gratter-commerce", "/blog/cout-animation-commerciale-commerce"]) {
    await page.goto(path);
    await expect(page.locator(`a[href="${slug}"]`)).toHaveCount(1);
  }
});


test("approved hair salon guide has public metadata, incoming link and mobile table", async ({ page, request }) => {
  const slug = "/blog/animation-salon-coiffure";
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await page.goto(slug))?.status()).toBe(200);
  await expect(page).toHaveTitle("Animation salon de coiffure : idées et organisation");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", "Choisissez une animation pour votre salon de coiffure : idées concrètes, temps d’équipe, exemples de lots et organisation d’un jeu QR code.");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://www.okado.app${slug}`);
  await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute("content", "2026-11-11");
  await expect(page.getByRole("link", { name: "Essayer Okado gratuitement" })).toHaveAttribute("href", "https://app.okado.app/inscription");
  const graph = (await page.locator('script[type="application/ld+json"]').allTextContents()).flatMap((v) => JSON.parse(v)["@graph"] ?? []);
  expect(graph.find((item) => item["@type"] === "BlogPosting")).toMatchObject({ datePublished: "2026-11-11", dateModified: "2026-11-11", headline: "Animation en salon de coiffure : idées et conseils pour se lancer" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const table = page.getByRole("region", { name: "Comparer quatre animations pour un salon de coiffure" });
  await table.focus();
  await expect(table).toBeFocused();
  expect(await table.evaluate((el) => el.scrollWidth)).toBeGreaterThan(await table.evaluate((el) => el.clientWidth));
  expect(await (await request.get("/sitemap.xml")).text()).toContain(`https://www.okado.app${slug}`);
  await page.goto("/blog/idees-animations-commerciales-boutique");
  await expect(page.locator(`a[href="${slug}"]`)).toHaveCount(1);
});


test("two approved guides are public with metadata and sitemap entries", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const slug of ["/blog/cahier-des-charges-animation-commerciale", "/blog/organiser-remise-lots-jeu-magasin"]) {
    expect((await page.goto(slug))?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://www.okado.app${slug}`);
    await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute("content", "2026-11-28");
    expect(sitemap).toContain(`https://www.okado.app${slug}`);
    const graph = (await page.locator('script[type="application/ld+json"]').allTextContents()).flatMap((v) => JSON.parse(v)["@graph"] ?? []);
    expect(graph.find((item) => item["@type"] === "BlogPosting")).toMatchObject({ datePublished: "2026-11-28" });
  }
});
