// Exercise real HTML and hydration, including the first online event and price
// refresh. Simulate only later catalog responses. Never allow order requests.
import assert from 'node:assert/strict';
import { chromium, webkit, expect as baseExpect } from '@playwright/test';
import { commercialMoney } from '../src/data/commercial/contract.ts';
import { productPath, storeOrigin } from '../src/integration/product-links.ts';

const origin = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188';
assert.ok(origin === storeOrigin || /^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin));
const productApi = '/api/catalog/v1/products';
const feed = await fetch(origin + productApi, { redirect: 'error', signal: AbortSignal.timeout(30000) });
assert.ok(feed.ok);
const snapshot = await feed.json();
const { products } = snapshot;
const p = products.find(p => p.available && p.model === 'U8000H' && p.variantName.startsWith('55'))
  ?? products.find(p => p.available);
assert.ok(p);
const detail = productPath(p, products);
assert.ok(detail);
const expect = baseExpect.configure({ timeout: 25_000 });
const engine = process.env.TEST_BROWSER === 'webkit' ? webkit : chromium;
const browser = await engine.launch({ executablePath: engine === chromium ? process.env.CHROMIUM_PATH : undefined });
try {
  for (const path of ['/catalogo', detail]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3,
      locale: 'es-DO', reducedMotion: 'reduce', serviceWorkers: 'block',
    });
    try {
      const errors = [], reads = [];
      let mode = 'fresh';
      await context.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }));
      await context.routeWebSocket('**/*', socket => socket.close());
      await context.route('**/*', route => {
        const req = route.request();
        const url = new URL(req.url());
        if (url.origin !== origin || req.method() !== 'GET' || url.pathname.startsWith('/api/orders')) {
          errors.push('Blocked ' + req.method() + ' ' + url.pathname);
          return route.abort();
        }
        if (url.pathname === productApi) {
          reads.push(mode);
          if (mode === 'offline') return route.fulfill({ status: 503, json: { error: 'Prueba' } });
          return route.fulfill({ json: { ...snapshot, products: products.map(item =>
            mode === 'changed' && item.id === p.id ?
              { ...item, priceMinor: item.priceMinor + 100, price: (item.priceMinor + 100) / 100 } : item) } });
        }
        return route.continue();
      });
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(e.message));
      // Freeze intervals so only the explicit refreshes below can read the feed.
      await page.clock.install();
      await page.clock.pauseAt(new Date(Date.now() + 1000));
      await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout: 45000 });
      const ready = page.locator('#frames[data-ready=true]:not([inert]) #shop:visible');
      const product = ready.locator('[data-card-product="' + p.id + '"]');
      const price = ready.locator('#mobileDetailPrice');
      const view = path === detail ? price : product;
      await expect(view).toContainText(commercialMoney(p.priceMinor));
      assert.deepEqual(reads, [], 'A fresh initial document needs no second browser catalog read');
      mode = 'offline';
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
      await expect(page.getByRole('button', { name: 'Reintentar', exact: true })).toBeVisible();
      await expect(ready).toHaveCount(0);
      await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
      mode = 'changed';
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await expect(view).toContainText(commercialMoney(p.priceMinor + 100));
      await expect(page).toHaveURL(origin + path);
      assert.deepEqual(reads, ['offline', 'changed']);
      mode = 'fresh';
      await page.clock.fastForward(30_100);
      await expect(view).toContainText(commercialMoney(p.priceMinor));
      assert.deepEqual(reads, ['offline', 'changed', 'fresh']);
      assert.deepEqual(errors, []);
      console.log('PASS', engine.name(), path, 'fresh HTML, offline, reconnected price, timed revalidation');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
