// Run against a production build with the same 390 × 844 viewport as the audit.
// Only same-origin GETs are allowed. No fixture or order requests are submitted.
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { catalogWidth } from '../src/integration/catalog-image.ts';

const { origin } = new URL(process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188');
const media = '/api/catalog/v1/media/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const path of ['/', '/catalogo']) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 }, locale: 'es-DO', hasTouch: true,
      isMobile: true, serviceWorkers: 'block',
    });
    try {
      const failures = [];
      const photos = [];
      const page = await ctx.newPage();
      await ctx.route('**/*', route => {
        const request = route.request();
        if (request.method() === 'GET' && new URL(request.url()).origin === origin)
          return route.continue();
        failures.push('Blocked ' + request.method());
        return route.abort();
      });
      page.on('pageerror', error => failures.push(error.message));
      page.on('response', response => {
        const url = new URL(response.url());
        if (response.status() >= 400) failures.push([url.pathname, response.status()]);
        if (url.pathname.startsWith(media)) photos.push({
          size: catalogWidth(url.searchParams), mime: response.headers()['content-type'],
          policy: response.headers()['cache-control'],
        });
      });
      await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.locator('#frames[data-ready=true]').waitFor({ state: 'attached', timeout: 30000 });
      const cards = page.locator(path === '/' ? '#home [data-card]:visible' : '#shop [data-card-product]:visible');
      await expect(cards.first()).toBeVisible({ timeout: 15000 });
      await page.waitForTimeout(4800);
      await page.waitForLoadState('networkidle', { timeout: 30000 });
      const totals = await page.evaluate(() => ({
        resources: performance.getEntriesByType('resource').reduce((sum, entry) => sum + entry.transferSize, 0),
        document: performance.getEntriesByType('navigation')[0].transferSize,
      }));
      const total = totals.resources + totals.document;
      assert.ok(totals.resources > 0 && total < 2_000_000, 'Cold transfer in bytes: ' + total);
      const images = cards.locator('img');
      const last = images.last();
      if (path === '/catalogo') {
        // The end of the full catalog must not be loaded before scrolling.
        const top = await last.evaluate(el => el.getBoundingClientRect().top);
        if (top > 1200) assert.equal(await last.getAttribute('src'), null);
      }
      const initialPhotos = photos.length;
      for (const image of [images.first(), last]) {
        await image.scrollIntoViewIfNeeded();
        await expect(image).toHaveAttribute('src', /\?w=\d+$/, { timeout: 15000 });
        const loaded = await image.evaluate(async element => {
          await element.decode();
          return { width: element.naturalWidth, url: element.currentSrc };
        });
        assert.ok(loaded.width > 0 && catalogWidth(new URL(loaded.url).searchParams));
      }
      assert.ok(photos.length > 0);
      for (const { size, mime, policy } of photos) {
        assert.ok(size, 'Full-size photo was requested on ' + path);
        assert.equal(mime, 'image/webp');
        assert.match(policy, /no-store/);
      }
      assert.deepEqual(failures, []);
      console.log('PASS', path, { ...totals, total, initialPhotos, afterScroll: photos.length });
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
