// Run after "npm run build" with a local storefront server and the root Playwright dependency.
import assert from 'node:assert/strict';
import { chromium, expect, webkit } from '@playwright/test';
import { useSyntheticCatalog } from './synthetic-catalog.mjs';

const origin = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188';
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/, 'Loopback origin required');
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const images = [10,11,12,13].map(n => '/api/catalog/v1/media/' + id(n));
const product = {
  id: id(1), variantId: id(1), productId: id(2), source: 'commercial', slug: 'qa-galeria',
  brand: 'Samsung', cat: 'Televisores', model: 'U8000H', name: 'U8000H', variantName: '55″',
  spec: 'Prueba', img: images[0], images, warrantyMonths: 12, currency: 'DOP', price: 20000,
  priceMinor: 2000000, available: true, maxQuantity: 2, featured: false, offer: false, tag: '',
};

async function exercise(browser, mobile, reduced) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block', reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url()), path = url.pathname;
    if (url.origin === origin && req.method() === 'GET') {
      if (path === '/api/catalog/v1/products') return route.fulfill({ json: { mode: 'commercial', products: [product] } });
      if (path === '/api/catalog/v1/content') return route.fulfill({ json: { banners: [], promos: [] } });
      if (path.startsWith('/api/catalog/description/')) return route.fulfill({ body: 'null', contentType: 'application/json' });
      if (req.resourceType() === 'image') {
        if (path === images[3] && !url.search) return route.fulfill({ status: 404 });
        return route.fulfill({ contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="900"><rect width="100%" height="100%" fill="blue"/></svg>' });
      }
      if (!path.startsWith('/api/')) return route.continue();
    }
    errors.push('Blocked ' + req.method() + ' ' + path);
    return route.abort();
  });
  await useSyntheticCatalog(page, origin);
  await page.goto(origin + '/catalogo', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-card-product]:visible').first().click();
  const open = page.locator('[data-pdp-zoom]:visible');
  const dialog = page.locator('#imageViewer');
  const canvas = dialog.locator('#viewerCanvas');
  const active = canvas.locator('#viewerImage');
  const zoom = dialog.locator('#viewerZoom');
  // Hold the original to simulate a slow connection. The enlarged gallery
  // should show the decoded product rendition immediately, without a blank frame.
  await open.locator('img').evaluate(img => img.decode());
  let resume;
  const held = new Promise(resolve => { resume = resolve; });
  await page.route(origin + images[0], async route => { await held; await route.fallback(); }, { times: 1 });
  await open.click();
  const preview = canvas.locator('.viewer-preview');
  await expect(preview).toBeVisible();
  assert.equal(await preview.evaluate(img => img.currentSrc), await open.locator('img').evaluate(img => img.currentSrc));
  await expect(canvas.locator('.viewer-photo')).toHaveAttribute('aria-busy', 'true');
  resume();
  await expect(active).toHaveAttribute('src', images[0]);
  await expect(active).toHaveCSS('opacity', '1');
  await expect(preview).toHaveCount(0);
  await expect(dialog.locator('#viewerClose')).toBeFocused();

  // Pause the second decode even when the product detail has cached the same source.
  await canvas.evaluate(el => {
    const decode = HTMLImageElement.prototype.decode;
    window.reveals = [];
    el.addEventListener('animationstart', e => window.reveals.push(e.animationName));
    HTMLImageElement.prototype.decode = async function() {
      await decode.call(this);
      if (!window.release && el.contains(this) && this.src.endsWith('0011')) {
        await new Promise(resolve => { window.release = resolve; });
      }
    };
  });
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => typeof window.release === 'function');
  await expect(active).toHaveAttribute('src', images[0]);
  await expect(active).toHaveCSS('opacity', '1');
  await expect(canvas.locator('.viewer-pending')).toHaveCSS('opacity', '0');
  await dialog.locator('#viewerNext').click();
  await expect(active).toHaveAttribute('src', images[2]);
  await page.evaluate(() => window.release());
  await expect(canvas.locator('img')).toHaveCount(1);
  await expect(active).toHaveAttribute('src', images[2]);
  assert.equal(await active.evaluate(img => img.naturalWidth), 1500);
  assert.equal(await page.evaluate(() => window.reveals.includes('viewer-reveal')), !reduced);
  await zoom.click();
  await expect(zoom).toHaveAttribute('aria-pressed', 'true');
  if (mobile) {
    assert.equal(await canvas.evaluate(el => el.style.getPropertyValue('--touch-zoom')), '2');
    await zoom.click();
    const pinched = await canvas.evaluate(el => {
      const gesture = (name, points, changed = []) => {
        const event = new Event(name, { bubbles: true, cancelable: true });
        const touch = clientX => ({ clientX, clientY: 100 });
        Object.defineProperty(event, 'touches', { value: points.map(touch) });
        Object.defineProperty(event, 'changedTouches', { value: changed.map(touch) });
        el.dispatchEvent(event);
      };
      gesture('touchstart', [100,150]);
      gesture('touchmove', [75,175]);
      const photo = el.querySelector('.viewer-photo');
      const scale = new DOMMatrix(getComputedStyle(photo).transform).a;
      gesture('touchmove', [100,150]);
      gesture('touchend', []);
      gesture('touchstart', [40]);
      gesture('touchend', [], [220]);
      return scale;
    });
    assert.equal(pinched, 2);
    await expect(dialog.locator('#viewerCount')).toHaveText('2 / 4');
    await expect(active).toHaveAttribute('src', images[1]);
    await page.keyboard.press('ArrowRight');
  } else {
    assert.ok(await canvas.evaluate(el => el.scrollLeft > 0 && el.scrollTop > 0));
    const box = await canvas.boundingBox();
    const initial = await canvas.evaluate(el => el.scrollLeft);
    await page.mouse.move(box.x + 200, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(box.x + 100, box.y + 200);
    await page.mouse.up();
    assert.ok(await canvas.evaluate(el => el.scrollLeft) > initial);
  }
  await page.keyboard.press('ArrowRight');
  await expect(zoom).toHaveAttribute('aria-pressed', 'false');
  await expect(canvas.getByRole('status')).toHaveText('No se pudo cargar la imagen.');
  await dialog.locator('#viewerPrev').click();
  await expect(active).toHaveAttribute('src', images[2]);
  await expect(active).toHaveCSS('opacity', '1');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await expect(active).toHaveAttribute('src', images[2]);
  await dialog.locator('#viewerClose').click();
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  assert.deepEqual(errors, []);
  await page.close();
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === chromium ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    for (const reduced of [false, true]) {
      await exercise(browser, engine === webkit, reduced);
      console.log('PASS gallery', engine.name(), reduced ? 'reduced' : 'motion');
    }
  } finally {
    await browser.close();
  }
}
