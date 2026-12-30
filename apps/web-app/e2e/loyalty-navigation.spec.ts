import { mkdir, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { rejectAnalyticsForVisualTests } from "./helpers/visual-1280";

for (const { source, href, link, title } of [
  { source: "/dev/loyalty-activation?active=1", href: "/loyalty/statistics", link: "Statistiques fidélité", title: "Statistiques de fidélité" },
  { source: "/dev/loyalty-statistics", href: "/loyalty", link: "Fidélité", title: "Fidélité" },
]) {
  test(`navigation vers ${title} avant la réponse serveur`, async ({ context, baseURL }, info) => {
    test.setTimeout(90_000);
    await rejectAnalyticsForVisualTests(context, baseURL!);
    const samples: Array<number | null> = [];
    for (let run = 0; run < 6; run++) {
      const page = await context.newPage();
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.route("**/api/**", route => route.fulfill({ status: 503, json: {} }));
      await page.route(url => url.pathname === href, async route => {
        await new Promise(resolve => setTimeout(resolve, 750));
        await route.fulfill({ status: 503, body: "Réponse synthétique retardée." });
      });
      await page.goto(source);
      await expect(source.startsWith("/dev/loyalty-statistics")
        ? page.getByRole("alert").filter({ hasText: "indisponibles" })
        : page.getByLabel("Lien d’inscription")).toBeVisible({ timeout: 15_000 });
      await page.locator("main").evaluate(node => { node.scrollTop = node.scrollHeight; });
      const elapsed = await page.getByRole("navigation", { name: "Navigation marchand" }).getByRole("link", { name: link, exact: true })
        .evaluate((node, nextTitle) => new Promise<number | null>(resolve => {
          node.addEventListener("click", () => {
            const start = performance.now();
            const check = () => {
              const titles = document.querySelectorAll("main .okado-loyalty-loading h1");
              const visibleTitle = [...titles].some(heading => {
                const { top, bottom } = heading.getBoundingClientRect();
                return heading.textContent === nextTitle && top >= 0 && bottom > top && bottom <= window.innerHeight;
              });
              if (visibleTitle && document.querySelector("main .okado-loyalty-loading [role=status]")) {
                resolve(Math.round(performance.now() - start));
              } else if (performance.now() - start >= 500) {
                resolve(null);
              } else {
                requestAnimationFrame(check);
              }
            };
            requestAnimationFrame(check);
          }, { once: true });
          (node as HTMLAnchorElement).click();
        }), title);
      samples.push(elapsed);
      await page.unrouteAll({ behavior: "ignoreErrors" });
      await page.close();
    }
    const ordered = [...samples].sort((a, b) => (a ?? Infinity) - (b ?? Infinity));
    const quantile = (p: number) => ordered[Math.ceil(ordered.length * p) - 1];
    const measurement = { samples, median: quantile(0.5), p75: quantile(0.75), p95: quantile(0.95), cutoffMs: 500, serverDelayMs: 750 };
    console.log(`${title} ${JSON.stringify(measurement)}`);
    await mkdir(info.outputDir, { recursive: true });
    const report = info.outputPath("navigation-fidelite.json");
    await writeFile(report, JSON.stringify(measurement, null, 2));
    await info.attach("navigation-fidelite", { path: report, contentType: "application/json" });
    expect(measurement.p75 ?? Infinity).toBeLessThan(200);
  });
}
