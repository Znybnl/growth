import { chromium } from 'playwright';

// Test-only fixtures. This isolates immediate browser feedback from destination
// server latency and does not establish an authenticated production baseline.
const origin = process.env.D2_BASE_URL || 'http://127.0.0.1:3133';
const n = Number(process.env.D2_SAMPLES || 20);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await context.route('**/api/**', route => route.request().url().includes('/api/loyalty/statistics')
  ? route.fulfill({ status: 503, json: {} })
  : route.fulfill({ json: { frequencies: [], enabled: false, items: [] } }));
await context.route(url => ['/loyalty', '/loyalty/statistics'].includes(url.pathname), async route => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  await route.abort().catch(() => {});
});
const at = (data, p) => Math.round(data.sort((a,b) => a-b)[Math.ceil(data.length * p)-1]);
for (const test of [
  { from: '/dev/loyalty-statistics', target: '/loyalty', status: 'Chargement de la fidélité', ready: 'error' },
  { from: '/dev/loyalty', target: '/loyalty/statistics', status: 'Chargement des statistiques de fidélité', ready: 'form' },
]) {
  const samples=[];
  for (let i=0; i<n; i++) {
    const page = await context.newPage();
    await page.goto(origin+test.from);
    if (test.ready === 'error') await page.getByRole('alert').filter({ hasText: 'statistiques sont momentanément indisponibles' }).waitFor();
    else await page.getByLabel('Récompense', { exact: true }).fill('Test');
    await page.evaluate(target => {
      window.__d2Start = performance.now();
      document.querySelector(`a[href="${target}"]`).click();
    }, test.target);
    await page.getByRole('status', { name: test.status }).waitFor({ state: 'visible', timeout: 500 });
    samples.push(await page.evaluate(() => performance.now()-window.__d2Start));
    await page.close();
  }
  console.log(JSON.stringify({ from:test.from, target:test.target, metric:'click-to-visible-skeleton-ms', n, median:at(samples,.5), p75:at(samples,.75), p95:at(samples,.95) }));
}
await browser.close();
