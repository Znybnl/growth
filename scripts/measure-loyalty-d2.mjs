import { chromium } from 'playwright';

// Local development fixtures and intercepted API only: not a database or production benchmark.
const origin = process.env.D2_BASE_URL || 'http://127.0.0.1:3133';
const n = Number(process.env.D2_SAMPLES || 10);
const noProgram = process.env.D2_NO_PROGRAM === 'true';
const after = process.env.D2_AFTER === 'true';
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const totals = { stamps: 0, activeClients: 0, newClients: 0, completedCycles: 0, ongoingCycles: 0, awardedRewards: 0, stampsPerActiveClient: null, multipleActionClients: 0, restartedCycleClients: 0, recurrentClientShare: null, usedRewards: 0, availableRewards: 0, rewardUsageRate: null };
if (process.env.D2_ACTIVE === 'true') Object.assign(totals, { stamps: 18, activeClients: 7, newClients: 3, completedCycles: 2, ongoingCycles: 4, awardedRewards: 2, stampsPerActiveClient: 2.57, multipleActionClients: 4, restartedCycleClients: 1, recurrentClientShare: 4/7, usedRewards: 2, availableRewards: 3, rewardUsageRate: .4 });
const series = process.env.D2_ACTIVE === 'true' ? Array.from({ length: 10 }, (_, i) => ({ date: `2026-01-${String(i+1).padStart(2,'0')}`, stamps: [1,2,3,1,2,1,3,2,1,2][i], clients: 1, rewards: i === 3 || i === 7 ? 1 : 0, usedRewards: i === 4 || i === 8 ? 1 : 0 })) : [];
await context.route('**/api/**', route => route.request().url().includes('/api/loyalty/statistics')
  ? route.fulfill({ json: { totals, timeZone: 'Europe/Paris', from: '2026-01-01', until: '2026-01-30', bucketDays: 1, series, programs: noProgram ? [] : [{ id: '00000000-0000-0000-0000-000000000001', active: true }], locations: [], sites: [] } })
  : route.fulfill({ json: { frequencies: [], enabled: false, days: 7, canEdit: true, counters: {}, items: [] } }));
const page = await context.newPage();
const summarize = samples => {
  const sorted = [...samples].sort((a, b) => a - b);
  const at = p => Math.round(sorted[Math.ceil(sorted.length * p) - 1]);
  return { n: sorted.length, median: at(.5), p75: at(.75), p95: at(.95) };
};
for (const [label, path, selector] of [
  ['loyalty', '/dev/loyalty', 'input[placeholder="Ex. : un café offert"]'],
  ['statistics', noProgram && after ? '/dev/loyalty-statistics?empty=1' : '/dev/loyalty-statistics', noProgram && after ? 'text=Créez votre programme de fidélité' : 'text=Clients actifs'],
]) {
  // Warm compilation and browser cache; this is not a cold-start measurement.
  await page.goto(origin + path, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const ttfb = [], rendered = [];
  for (let i = 0; i < n; i++) {
    const start = Date.now();
    const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    if (!response?.ok()) throw Error(`${label}: HTTP ${response?.status()}`);
    await page.locator(selector).first().waitFor({ state: 'visible', timeout: 15000 });
    rendered.push(Date.now() - start);
    const timing = await page.evaluate(() => performance.getEntriesByType('navigation')[0].responseStart);
    ttfb.push(timing);
  }
  console.log(JSON.stringify({ label, scenario: noProgram ? 'no-program' : process.env.D2_ACTIVE === 'true' ? 'activity' : 'no-activity', ttfb: summarize(ttfb), visible: summarize(rendered) }));
}
await browser.close();
