// TEST_STORE_ORIGIN=http://127.0.0.1:4188 node scripts/test-reference-recovery.mjs
import assert from 'node:assert/strict';
import { chromium, webkit, expect as baseExpect } from '@playwright/test';
import { useSyntheticCatalog } from './synthetic-catalog.mjs';

const target = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188';
assert.ok(/^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?\/?$/.test(target), 'Loopback origin required');
const { origin } = new URL(target);
const engine = process.env.TEST_BROWSER || 'chromium';
assert.ok(['chromium', 'webkit'].includes(engine), 'TEST_BROWSER must be chromium or webkit');
const widths = (process.env.TEST_WIDTHS || '390,1440').split(',').map(Number);
const expect = baseExpect.configure({ timeout: 15_000 });
const uuid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const pending = 'sml.pendingOrder.v1';
const received = 'sml.receivedOrder.v1';
const contact = { name: 'Cliente de prueba QA', phone: '8095550134', address: 'Calle Ficticia QA 813' };

// After a lost acknowledgement withdraw only the purchased product. The store
// still has stock, but the customer's cart is now empty after reconciliation.
function product(n) {
  const id = uuid(n);
  const img = '/api/catalog/v1/media/' + uuid(n + 1);
  return {
    source: 'commercial', id, variantId: id, productId: uuid(n - 1), slug: 'televisor-prueba-' + n,
    name: 'Televisor QA ' + n, variantName: '65 pulgadas · Azul', brand: 'QA', model: 'QA65-' + n,
    cat: 'Televisores', spec: 'Producto de prueba', warrantyMonths: 12, currency: 'DOP',
    maxQuantity: 5, available: true, featured: true, offer: false, tag: '', img, images: [img],
    priceMinor: 3890025, price: 38900.25,
  };
}

async function test(browser, width, acknowledged) {
  const mobile = width <= 830;
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 900 }, hasTouch: mobile, isMobile: mobile,
    locale: 'es-DO', serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  const requests = [];
  const errors = [];
  let withdrawn = false;
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }));
  await context.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (req.method() === 'POST' && url.pathname === '/api/orders/v1') {
      const { id } = req.postDataJSON();
      requests.push(id);
      if (!acknowledged) return route.abort('timedout');
      return route.fulfill({ status: 202, json: { id, status: 'received' } });
    }
    if (req.method() !== 'GET') {
      errors.push('Unexpected write blocked');
      return route.abort();
    }
    if (url.pathname === '/api/catalog/v1/products') {
      return route.fulfill({ json: { mode: 'commercial', products: [product(withdrawn ? 5 : 2)] } });
    }
    if (url.pathname === '/api/catalog/v1/content') return route.fulfill({ json: { banners: [], promos: [] } });
    if (req.resourceType() === 'image') {
      return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60"/>' });
    }
    if (['/catalogo', '/catalog-visuals/home.json', '/catalog-visuals/shop.json'].includes(url.pathname)
      || url.pathname.startsWith('/_next/static/')) {
      return route.fulfill({ response: await route.fetch({ maxRedirects: 0 }) });
    }
    return route.abort();
  });
  await useSyntheticCatalog(context, origin);

  try {
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.drafts = [];
      window.open = url => { window.drafts.push(url); return null; };
    });
    const shop = page.locator('div#shop');
    const shell = shop.locator('.checkout-shell:visible');
    const form = shell.locator('.web-order-form');
    const reference = shell.locator('.checkout-reference');
    const chat = shell.locator('.checkout-whatsapp');
    const close = shell.getByRole('button', { name: 'Cerrar confirmación', exact: true });
    const storage = key => page.evaluate(k => sessionStorage.getItem(k), key);
    const reload = async () => {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(shell).toBeVisible();
    };

    await page.goto(origin + '/catalogo', { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await shop.locator('[data-card-product="' + uuid(2) + '"] .card-add:visible').click();
    await shop.locator(mobile ? '[data-mobiletab="carrito"]:visible' : '[data-dialog="carrito"]:visible').first().click();
    await shell.getByRole('button', { name: 'Continuar con el pedido' }).click();
    for (const [key, value] of Object.entries(contact)) await form.locator('[name=' + key + ']').fill(value);
    await form.locator('[name=city]').fill('Santiago');
    await form.locator('[name=province]').selectOption('Santiago');
    await form.getByRole('button', { name: 'Continuar al pago' }).click();
    await form.locator('[name=payment][value=transfer]').check();
    await form.getByRole('button', { name: 'Revisar pedido' }).click();
    await form.getByRole('button', { name: 'Enviar solicitud sin pagar' }).click();
    await expect.poll(() => requests.length).toBe(1);
    const [id] = requests;
    assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    if (acknowledged) {
      await expect(reference).toHaveText(id);
      await expect.poll(() => storage('sml.cart.v1')).toBeNull();
    } else {
      await expect(form.getByRole('alert')).toContainText(id);
      assert.equal(await storage('sml.cart.v1'), JSON.stringify([[uuid(2), 1]]));
      withdrawn = true;
    }

    await reload();
    await expect(reference).toBeVisible();
    await expect(reference).toHaveText(id);
    await expect(chat).toBeVisible();
    await expect(form).toHaveCount(0);
    await expect.poll(() => storage('sml.cart.v1')).toBeNull();
    assert.equal(await storage(acknowledged ? received : pending), id);
    assert.equal(await storage(acknowledged ? pending : received), null);

    // Inspect links without following them. For click-generated drafts window.open
    // is stubbed above and every nonlocal request is independently blocked.
    assert.deepEqual(await page.evaluate(() => window.drafts), []);
    let href = await chat.getAttribute('href');
    if (!href) {
      await chat.click();
      const drafts = await page.evaluate(() => window.drafts);
      assert.equal(drafts.length, 1);
      [href] = drafts;
    }
    const url = new URL(href);
    assert.equal(url.origin + url.pathname, 'https://wa.me/18099101481');
    assert.deepEqual([...url.searchParams.keys()], ['text']);
    const text = url.searchParams.get('text');
    assert.equal(text.split(id).length, 2, 'Exactly one copy of the original reference');
    if (acknowledged) {
      assert.ok(text.includes('Número de confirmación: ' + id));
      assert.doesNotMatch(text, /no recibí la confirmación/i);
    } else {
      assert.ok(text.includes('Referencia: ' + id));
      assert.match(text, /verificar si recibieron mi solicitud/);
      assert.doesNotMatch(text, /Número de confirmación/);
      await expect(close).toHaveCount(0);
      await expect(shell.getByRole('heading', { name: 'Pedido recibido' })).toHaveCount(0);
    }

    const persisted = await page.evaluate(() => JSON.stringify([sessionStorage, localStorage, document.cookie, location.href, history.state]));
    const exposed = [await shell.innerText(), text, persisted].join('\n');
    for (const value of Object.values(contact)) {
      assert.ok(!exposed.includes(value) && !exposed.includes(encodeURIComponent(value)), 'Leaked customer details');
    }
    assert.doesNotMatch(exposed, /Televisor QA|65 pulgadas|RD\$|Total de productos|Santiago|Transferencia bancaria|paymentMethod|expectedTotalMinor/i);
    assert.ok(!await page.evaluate(ref => JSON.stringify([localStorage, document.cookie, location.href, history.state]).includes(ref), id));

    if (acknowledged) {
      await close.click();
      await expect(reference).toHaveCount(0);
      assert.equal(await storage(received), null);
      await reload();
      await expect(shell.locator('.basket-empty')).toBeVisible();
      await expect(reference).toHaveCount(0);
    }

    // Neither a malformed receipt nor a damaged pending ID should create a draft.
    await page.evaluate(key => sessionStorage.setItem(key, 'invalid-reference'), acknowledged ? received : pending);
    await reload();
    await expect(shell.locator('.basket-empty')).toBeVisible();
    await expect(reference).toHaveCount(0);
    await expect(chat).toHaveCount(0);
    assert.deepEqual(requests, [id], 'Recovery must never resubmit an order');
    assert.deepEqual(errors, []);
    console.log('PASS', engine, width, acknowledged ? 'received reload' : 'lost response + withdrawn product');
  } finally {
    await context.close();
  }
}

const browser = await (engine === 'webkit' ? webkit : chromium).launch({
  executablePath: engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined,
});
try {
  for (const width of widths) {
    for (const acknowledged of [true, false]) await test(browser, width, acknowledged);
  }
} finally {
  await browser.close();
}
