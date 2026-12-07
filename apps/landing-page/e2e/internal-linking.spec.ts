import { expect, test } from "@playwright/test";

const editorialLinkMatrix = [
  ["/blog/idees-animations-commerciales-boutique", ["/roue-de-la-fortune", "/ticket-a-gratter", "/guides/cout-jeu-marketing"]],
  ["/blog/idees-jeux-concours-restaurant", ["/restaurants", "/guides/lots-restaurant"]],
  ["/blog/animation-commerciale-institut-beaute", ["/instituts-beaute", "/guides/lots-institut-beaute"]],
  ["/blog/roue-fortune-institut-beaute", ["/instituts-beaute", "/roue-de-la-fortune"]],
  ["/blog/attirer-nouvelles-clientes-institut-beaute", ["/instituts-beaute", "/blog/animation-commerciale-institut-beaute"]],
  ["/blog/remplir-heures-creuses-institut-beaute", ["/instituts-beaute", "/guides/lots-institut-beaute"]],
  ["/blog/fideliser-clients-agence-voyage", ["/agences-voyages", "/ticket-a-gratter"]],
  ["/blog/jeu-concours-evenement-local", ["/roue-de-la-fortune", "/affiches-qr-code", "/guides/collecte-email-jeu"]],
  ["/blog/jeu-concours-ou-promotion", ["/roue-de-la-fortune", "/guides/cout-jeu-marketing"]],
  ["/blog/collecter-contacts-magasin-consentement", ["/guides/collecte-email-jeu", "/comment-ca-marche"]],
  ["/blog/animation-marketing-multi-sites", ["/tarifs"]],
] as const;

const reciprocalLinkMatrix = [
  ["/instituts-beaute", ["/blog/animation-commerciale-institut-beaute", "/blog/roue-fortune-institut-beaute", "/blog/faire-revenir-cliente-apres-premiere-visite-institut-beaute", "/guides/lots-institut-beaute"]],
  ["/restaurants", ["/blog/idees-jeux-concours-restaurant", "/guides/lots-restaurant"]],
  ["/agences-voyages", ["/blog/fideliser-clients-agence-voyage"]],
  ["/roue-de-la-fortune", ["/instituts-beaute", "/restaurants", "/agences-voyages"]],
  ["/ticket-a-gratter", ["/instituts-beaute", "/restaurants", "/agences-voyages"]],
] as const;

const linkMatrices = [...editorialLinkMatrix, ...reciprocalLinkMatrix];

test("les pages éditoriales et commerciales se relient avec des URL canoniques", async ({ page, request }) => {
  test.setTimeout(90_000);

  for (const [source, targets] of linkMatrices) {
    const response = await page.goto(source);
    expect(response?.status(), `Page source directe : ${source}`).toBe(200);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `Pas de débordement : ${source}`,
    ).toBeLessThanOrEqual(page.viewportSize()!.width);

    const links = await page.locator("main a[href]").evaluateAll((anchors) =>
      anchors.map((anchor) => ({
        href: (anchor as HTMLAnchorElement).href,
        text: anchor.textContent?.trim() ?? "",
        rel: anchor.getAttribute("rel")?.split(/\s+/) ?? [],
      })),
    );

    for (const target of targets) {
      const link = links.find((candidate) => new URL(candidate.href).pathname === target);
      expect(link, `${source} → ${target} dans le contenu principal`).toBeDefined();
      expect(link!.text.length, `Ancre descriptive : ${source} → ${target}`).toBeGreaterThan(4);
      expect(link!.rel, `Pas de nofollow : ${source} → ${target}`).not.toContain("nofollow");
      expect(new URL(link!.href).search, `Pas de paramètres de campagne : ${source} → ${target}`).not.toMatch(/[?&]utm_/i);
    }
  }

  const destinations = [...new Set(linkMatrices.flatMap(([, targets]) => targets))];
  for (const target of destinations) {
    const response = await request.get(target, { maxRedirects: 0 });
    expect(response.status(), `Destination directe : ${target}`).toBe(200);
    expect(response.headers()["content-type"], target).toContain("text/html");
    const html = await response.text();
    expect(html, `Canonical : ${target}`).toContain(
      `<link rel="canonical" href="https://www.okado.app${target}`,
    );
  }
});
