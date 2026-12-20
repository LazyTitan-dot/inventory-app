// Run against the isolated local build. All orders are intercepted, even on failure.
import assert from 'node:assert/strict';
import { chromium, webkit, expect as baseExpect } from '@playwright/test';
import { useSyntheticCatalog } from './synthetic-catalog.mjs';

const target = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188';
assert.ok(/^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?\/?$/.test(target), 'Loopback origin required');
// Next normalizes loopback IPs to localhost before comparing request origins.
const local = new URL(target);
local.hostname = 'localhost';
const { origin } = local;
const engine = process.env.TEST_BROWSER || 'chromium';
assert.ok(['chromium', 'webkit'].includes(engine));
const widths = (process.env.TEST_WIDTHS || '390,1440').split(',').map(Number);
const expect = baseExpect.configure({ timeout: 12_000 });
const uuid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const img = '/api/catalog/v1/media/' + uuid(3);
const product = {
  source: 'commercial', id: uuid(2), variantId: uuid(2), productId: uuid(1), slug: 'televisor-qa',
  name: 'Televisor QA', variantName: '65 pulgadas · Azul', brand: 'QA', model: 'QA65',
  cat: 'Televisores', spec: 'Producto de prueba', warrantyMonths: 12, currency: 'DOP',
  maxQuantity: 5, available: true, featured: true, offer: false, tag: '', img, images: [img],
  priceMinor: 3890025, price: 38900.25,
};
const path = '/api/metrics/v1';
async function test(browser, width) {
  const mobile = width <= 830;
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 900 }, hasTouch: mobile, isMobile: mobile,
    locale: 'es-DO', serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  const events = [], statuses = [], orders = [], errors = [];
  await context.addCookies([{ name: 'secret', value: 'fixture', url: origin }]);
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === path) {
      const h = await req.allHeaders();
      if (req.method() !== 'POST' || url.href !== origin + path || req.postData() || h.cookie ||
          h.referer || h.authorization || h['content-type']) {
        errors.push('Unexpected metric metadata');
        return route.abort();
      }
      events.push(h['x-store-event']);
      return route.continue();
    }
    if (req.method() === 'POST' && url.pathname === '/api/orders/v1') {
      const { id } = req.postDataJSON();
      orders.push(id);
      if (orders.length === 1) return route.fulfill({ status: 429, json: {} });
      return route.fulfill({ status: 202, json: { id, status: 'received' } });
    }
    if (req.method() !== 'GET') {
      errors.push('Unexpected write blocked');
      return route.abort();
    }
    if (url.pathname === '/api/catalog/v1/products') {
      return route.fulfill({ json: { mode: 'commercial', products: [product] } });
    }
    if (url.pathname === '/api/catalog/v1/content') return route.fulfill({ json: { banners: [], promos: [] } });
    if (req.resourceType() === 'image') {
      return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60"/>' });
    }
    if (['/', '/catalogo', '/catalog-visuals/home.json', '/catalog-visuals/shop.json'].includes(url.pathname)
      || url.pathname.startsWith('/_next/static/')) return route.continue();
    return route.abort();
  });
  await useSyntheticCatalog(context, origin);

  try {
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url() === origin + path) statuses.push(response.status());
    });
    const home = page.locator('[data-ready=true] #home:not([hidden])');
    const shop = page.locator('[data-ready=true] #shop:not([hidden])');
    const search = async (frame, term) => {
      await expect(frame).toBeVisible();
      const input = frame.locator('[data-search]:visible');
      await expect(frame.locator('[data-search]:visible, [data-mobile-search-toggle]:visible').first()).toBeVisible();
      if (!(await input.isVisible())) await frame.locator('[data-mobile-search-toggle]:visible').click();
      await input.fill(term);
      return input;
    };
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    const input = await search(home, 'prueba inexistente');
    assert.deepEqual(events, []);
    await input.press('Enter');
    await expect.poll(() => events).toEqual(['zero_results']);
    await (await search(shop, 'otro sin resultados')).press('Enter');
    await expect.poll(() => events).toEqual(['zero_results', 'zero_results']);
    await (await search(shop, 'QA65')).press('Enter');
    await shop.locator('[data-card-product="' + product.id + '"] .card-add:visible').click();
    const expected = ['zero_results', 'zero_results', 'add_to_cart'];
    await expect.poll(() => events).toEqual(expected);
    await shop.locator(mobile ? '[data-mobiletab=carrito]:visible' : '[data-dialog=carrito]:visible').first().click();
    const shell = shop.locator('.checkout-shell:visible');
    const form = shell.locator('.web-order-form');
    await shell.locator('[data-commerce-qty="1"]').click();
    await shell.getByRole('button', { name: 'Continuar con el pedido' }).click();
    await form.locator('[name=name]').fill('Cliente de prueba QA');
    await form.locator('[name=phone]').fill('8095550134');
    await form.getByRole('button', { name: 'Pasar a retirar' }).click();
    await form.getByRole('button', { name: 'Continuar al pago' }).click();
    await form.locator('[name=payment][value=transfer]').check();
    await form.getByRole('button', { name: 'Revisar pedido' }).click();
    const send = form.getByRole('button', { name: 'Enviar solicitud sin pagar' });
    await send.click();
    await expect(form.getByRole('alert')).toContainText('demasiadas solicitudes');
    assert.deepEqual(events, expected);
    await send.click();
    const reference = shell.locator('.checkout-reference');
    await expect(reference).toBeVisible();
    assert.equal(orders.length, 2);
    await expect(reference).toHaveText(orders[1]);
    expected.push('order_received');
    await expect.poll(() => events).toEqual(expected);
    await expect.poll(() => statuses.length).toBe(expected.length);
    assert.deepEqual(statuses, expected.map(() => 204));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(reference).toHaveText(orders[1]);
    assert.deepEqual(events, expected);
    assert.deepEqual(errors, []);
    console.log(engine, width, 'PASS', events.join(' '));
  } finally {
    await context.close();
  }
}

const browser = await (engine === 'webkit' ? webkit : chromium).launch({
  executablePath: engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined,
});
try {
  for (const width of widths) await test(browser, width);
} finally {
  await browser.close();
}
