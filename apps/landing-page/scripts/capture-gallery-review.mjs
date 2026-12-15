import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const mode = 'after';
const root = process.cwd();
const evidence = resolve(root, 'docs/design/homepage-redesign/da-08-09/galerie/pr-1006');
const scratch = resolve(root, `work/pr-1006-gallery/${mode}`);
await mkdir(evidence, { recursive: true });
await mkdir(scratch, { recursive: true });
const catalog = JSON.parse(await readFile(resolve(root, 'apps/landing-page/src/lib/homepage-template-catalog.json'), 'utf8'));
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const page = await context.newPage();
// Le badge de développement Next ne fait pas partie de la page livrée.
await page.addInitScript(() => {
  const observer = new MutationObserver(() => {
    const portal = document.querySelector('nextjs-portal');
    if (portal instanceof HTMLElement) portal.style.display = 'none';
  });
  observer.observe(document, { childList: true, subtree: true });
});
await page.goto(process.env.GALLERY_BASE_URL || 'http://localhost:3200/', { waitUntil: 'domcontentloaded', timeout: 120000 });
const cookies = page.getByRole('button', { name: 'Gérer les cookies' });
if (await cookies.isVisible()) {
  await cookies.click();
  await page.getByRole('button', { name: 'Continuer sans accepter' }).click();
}
const gallery = page.locator('#modeles');
const rail = gallery.getByRole('region', { name: /Galerie des modèles Okado/ });
await rail.waitFor({ state: 'visible', timeout: 120000 });
if (process.argv.includes('--overviews')) {
  for (const [width, height] of [[1440, 900], [390, 844], [320, 844]]) {
    await page.setViewportSize({ width, height });
    await gallery.evaluate(el => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: 'instant' }));
    await page.screenshot({ path: resolve(evidence, `filtres-${width}x${height}.png`), animations: 'disabled' });
  }
  await browser.close();
  process.exit(0);
}
const shots = [];
async function capturePhone(model, phone) {
  await phone.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }));
  await phone.locator('img').evaluate(img => img.decode());
  const file = resolve(scratch, `${model.id}.png`);
  await phone.screenshot({ path: file, animations: 'disabled' });
  shots.push({ id: model.id, name: model.name, file });
}
for (const model of catalog) {
  await capturePhone(model, rail.locator(`[data-template-id="${model.id}"]`).getByTestId('home-model-phone'));
}
const esc = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
async function sheet(items, path, title) {
  const columns = 6, cellW = 220, cellH = 446, top = 60;
  const layers = [];
  for (const [i, shot] of items.entries()) {
    const x = (i % columns) * cellW + 20, y = Math.floor(i / columns) * cellH + top;
    const phone = await sharp(shot.file).resize({ width: 180, height: 380, fit: 'contain', background: '#211326' }).png().toBuffer();
    const label = Buffer.from(`<svg width="200" height="46" xmlns="http://www.w3.org/2000/svg"><text x="0" y="16" font-family="Arial,sans-serif" font-size="13" font-weight="bold" fill="#faf7f2">${esc(`${i + 1}. ${shot.name}`)}</text><text x="0" y="34" font-family="Arial,sans-serif" font-size="10" fill="#cbb5fa">${esc(shot.id)}</text></svg>`);
    layers.push({ input: phone, left: x, top: y }, { input: label, left: x, top: y + 384 });
  }
  const width = columns * cellW, height = top + Math.ceil(items.length / columns) * cellH;
  const heading = Buffer.from(`<svg width="${width}" height="60" xmlns="http://www.w3.org/2000/svg"><text x="20" y="38" font-family="Arial,sans-serif" font-size="24" font-weight="bold" fill="#faf7f2">${esc(title)}</text></svg>`);
  await sharp({ create: { width, height, channels: 4, background: '#211326' } }).composite([{ input: heading, left: 0, top: 0 }, ...layers]).png().toFile(path);
}
await sheet(shots, resolve(mode === 'after' ? evidence : scratch, `contact-${mode}.png`), `${shots.length} entrées · cadres affichés par le navigateur`);
for (let start = 0; start < shots.length; start += 12) {
  await sheet(shots.slice(start, start + 12), resolve(scratch, `review-${start + 1}.png`), `Inspection ${start + 1}–${Math.min(start + 12, shots.length)}`);
}
const ivory = rail.locator('[data-template-id="scratch-christmas-champagne"]');
await ivory.scrollIntoViewIfNeeded();
await ivory.locator('button').click();
const dialog = page.getByRole('dialog', { name: 'Ivoire & champagne' });
await dialog.locator('img').evaluate(img => img.decode());
await dialog.screenshot({ path: resolve(mode === 'after' ? evidence : scratch, `ivoire-agrandi-${mode}.png`), animations: 'disabled' });
await page.keyboard.press('Escape');
if (mode === 'after') {
  const before = resolve(evidence, 'ivoire-avant.png');
  const after = resolve(scratch, 'scratch-christmas-champagne.png');
  const pair = await Promise.all([before, after].map(file => sharp(file).resize(280, 590, { fit: 'contain', background: '#211326' }).png().toBuffer()));
  const labels = Buffer.from('<svg width="600" height="42"><g fill="#faf7f2" font-family="Arial,sans-serif" font-size="18" font-weight="bold"><text x="20" y="28">Avant</text><text x="320" y="28">Après</text></g></svg>');
  await sharp({ create: { width: 600, height: 642, channels: 4, background: '#211326' } }).composite([{ input: labels, left: 0, top: 0 }, { input: pair[0], left: 10, top: 42 }, { input: pair[1], left: 310, top: 42 }]).png().toFile(resolve(evidence, 'ivoire-avant-apres.png'));
  for (const [width, height] of [[1440, 900], [390, 844], [320, 844]]) {
    await page.setViewportSize({ width, height });
    await rail.evaluate(el => el.scrollTo({ left: 0, behavior: 'instant' }));
    await gallery.evaluate(el => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: 'instant' }));
    await page.screenshot({ path: resolve(evidence, `filtres-${width}x${height}.png`), animations: 'disabled' });
    await gallery.getByTestId('home-model-stage').evaluate(el => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 160, behavior: 'instant' }));
    await page.screenshot({ path: resolve(evidence, `galerie-${width}x${height}.png`), animations: 'disabled' });
  }
}
await writeFile(resolve(scratch, 'manifest.json'), JSON.stringify(shots.map(({ id, name }) => ({ id, name })), null, 2));
console.log(`Capturé ${shots.length} cadres (${mode}).`);
await browser.close();
