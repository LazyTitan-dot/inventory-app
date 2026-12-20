// Run against a local production build. Catalog reads and order submissions are intercepted.
import assert from 'node:assert/strict';
import { chromium, webkit, expect } from '@playwright/test';
import { useSyntheticCatalog } from './synthetic-catalog.mjs';

const host = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188';
assert.match(host, /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/?$/, 'Loopback origin required');
const origin = new URL(host).origin;
const uuid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const products = [1, 2].map(n => {
  const img = '/api/catalog/v1/media/' + uuid(n + 100);
  return {
    id: uuid(n), variantId: uuid(n), productId: uuid(n + 10), slug: 'qa-nevera-' + n,
    source: 'commercial', name: 'Nevera ' + n, model: 'QA' + n, brand: 'LG', cat: 'Neveras',
    variantName: '26 pies', spec: 'Producto de prueba', img, images: [img], currency: 'DOP',
    warrantyMonths: 12, price: 25000, priceMinor: 2500000, maxQuantity: 2, available: true,
    featured: false, offer: false, tag: '',
  };
});

async function check(browser, width) {
  const mobile = width < 831;
  const ctx = await browser.newContext({
    viewport: { width, height: 800 }, locale: 'es-DO', serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  const errors = [], requests = [];
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }));
  await ctx.routeWebSocket('**/*', socket => socket.close());
  await ctx.route('**/*', route => {
    const req = route.request(), url = new URL(req.url()), path = url.pathname;
    if (url.origin === origin && req.method() === 'GET') {
      if (path === '/api/catalog/v1/products') return route.fulfill({ json: { mode: 'commercial', products } });
      if (path === '/api/catalog/v1/content') return route.fulfill({ json: { banners: [], promos: [] } });
      if (path.startsWith('/api/catalog/description/')) return route.fulfill({ body: 'null', contentType: 'application/json' });
      if (req.resourceType() === 'image' || path.startsWith('/icons/')) return route.fulfill({ contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"/>' });
      if (path === '/catalogo' || path.startsWith('/_next/static/') || path.startsWith('/fonts/')) return route.continue();
    }
    if (url.origin === origin && req.method() === 'POST' && path === '/api/orders/v1') {
      const { id } = req.postDataJSON();
      requests.push(id);
      return route.fulfill({ status: 202, json: { status: 'received', id } });
    }
    errors.push('Blocked ' + req.method() + ' ' + path);
    return route.abort();
  });
  await useSyntheticCatalog(ctx, origin);
  try {
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(origin + '/catalogo', { waitUntil: 'domcontentloaded' });
    const shop = page.locator('#frames[data-ready=true]:not([inert]) #shop');
    const cards = shop.locator('[data-card-product]');
    const card = cards.first();
    const button = name => shop.getByRole('button', { name, exact: true });
    const heading = async label => {
      const h1 = shop.locator('main h1');
      if (label) await expect(h1).toContainText(label);
      await expect(h1).toBeFocused();
      await expect(h1).toBeInViewport();
    };
    const cart = shop.locator(mobile ? '.dock [data-mobiletab=carrito]' : '.head-cart');
    const field = shop.locator('[data-search]:visible');
    const logo = shop.locator('.logo-link:visible');
    await logo.focus();
    await expect(logo).toBeFocused();
    await page.keyboard.press('Enter');
    const home = page.locator('#frames[data-ready=true] #home');
    await home.locator('[data-menu-trigger]:visible').press('Enter');
    await home.getByRole('button', { name: 'Todo el catálogo' }).press('Enter');
    await heading('Catálogo');
    await page.keyboard.press('Tab');
    await expect(button('Saltar a productos')).toBeFocused();
    await expect(button('Saltar a productos')).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(card.locator('a')).toBeFocused();
    await expect(card.locator('a')).toBeInViewport();
    await field.fill('Nevera');
    await field.press('Enter');
    await heading('Resultados');
    await field.press('ArrowDown');
    await field.press('Enter');
    await heading('26 pies');
    await shop.locator('[data-pdp-back]:visible').press('Enter');
    await expect(card).toBeFocused();
    await shop.locator('[data-remove=search]').press('Enter');
    await heading('Catálogo');
    if (mobile) {
      const filters = shop.locator('#openMobileFilters');
      await filters.press('Enter');
      await expect(shop.locator('#closeMobileFilters')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(filters).toBeFocused();
    }
    await card.locator('a').press('Enter');
    await heading('26 pies');
    await shop.locator('[data-pdp-add]:visible').press('Enter');
    await shop.locator('[data-pdp-back]:visible').press('Enter');
    await expect(card).toBeFocused();
    await card.locator('[data-favorite]').press('Enter');
    await cards.nth(1).locator('[data-favorite]').press('Enter');
    const saved = shop.locator('.head-fav');
    await saved.press('Enter');
    const close = shop.locator('#closeConcept');
    await expect(close).toBeFocused();
    await shop.locator('.saved-item button:last-child').first().press('Enter');
    await expect(shop.locator('.saved-item button:first-child')).toBeFocused();
    await shop.locator('.saved-item button:last-child').press('Enter');
    await expect(close).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(saved).toBeFocused();
    await cards.nth(1).locator('.card-add').press('Enter');
    await cart.press('Enter');
    await heading('Mi carrito');
    await page.keyboard.press('Tab');
    await expect(shop.locator('.basket-pic').first()).toBeFocused();
    await shop.locator('[data-commerce-remove]').first().press('Enter');
    await expect(shop.locator('.basket-pic')).toBeFocused();
    await shop.locator('[data-commerce-remove]').press('Enter');
    await heading('Tu carrito está vacío');
    await button('Ver catálogo').press('Enter');
    await heading('Catálogo');
    await card.locator('.card-add').press('Enter');
    await cart.press('Enter');
    await button('Continuar con el pedido').press('Enter');
    await heading('Completa tu pedido');
    await shop.locator('[name=name]').fill('Cliente de prueba');
    await shop.locator('[name=phone]').fill('8095550111');
    await button('Pasar a retirar').press('Enter');
    await button('Continuar al pago').press('Enter');
    await heading('Formas de pago');
    await shop.locator('input[value=cash]').press('Space');
    await button('Revisar pedido').press('Enter');
    await heading('Revisa tu pedido');
    await button('Enviar solicitud sin pagar').press('Enter');
    await heading('Pedido recibido');
    await expect(shop.locator('.checkout-reference')).toHaveText(requests[0]);
    if (width === 390 || !mobile) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(shop.locator('main h1')).toHaveText('Referencia de tu pedido');
      await expect(shop.locator('.checkout-reference')).toHaveText(requests[0]);
    }
    await button('Cerrar confirmación').press('Enter');
    await heading('Tu carrito está vacío');
    assert.equal(requests.length, 1);
    assert.deepEqual(errors, []);
    console.log('PASS', browser.browserType().name(), width, 'keyboard search, filters, detail, favorites, cart, checkout and receipt dismissal');
  } finally { await ctx.close(); }
}

const engine = process.env.TEST_BROWSER === 'webkit' ? webkit : chromium;
const browser = await engine.launch({ executablePath: engine === chromium ? process.env.CHROMIUM_PATH : undefined });
try {
  for (const width of [320, 390, 430, 1440]) await check(browser, width);
} finally { await browser.close(); }
