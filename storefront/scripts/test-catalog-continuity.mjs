// With a local production build running, run node scripts/test-catalog-continuity.mjs.
// Uses the repository's @playwright/test dependency. No real product, media or order API calls.
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { useSyntheticCatalog } from './synthetic-catalog.mjs';

const server = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188';
assert.match(server, /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?\/?$/, 'Loopback origin required');
const origin = new URL(server).origin;
const productsPath = '/api/catalog/v1/products';
const contentPath = '/api/catalog/v1/content';
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
// This public model key selects the actual U8000H size-picker component.
const samsung = 'a419c680-0c05-4612-a57b-6ee250e27e81';
const tvPath = '/producto/qa-u8000h?variante=' + id(55);
const content = {
  managedPrincipal: true,
  banners: [{ id: id(900), title: 'Samsung U8000H', subtitle: 'Televisores',
    slot: 'Principal', target: 'qa-u8000h', asset: null }],
  promos: [],
};
function product(n, productId, slug, brand, cat, model, variantName, price) {
  const img = '/api/catalog/v1/media/' + id(1000 + n);
  return {
    id: id(n), variantId: id(n), productId, slug, brand, cat, model, variantName,
    source: 'commercial', name: model + ' · ' + variantName, spec: 'Producto de prueba',
    img, images: [img], warrantyMonths: 12, currency: 'DOP', price, priceMinor: price * 100,
    available: true, maxQuantity: 2, featured: false, offer: false, tag: '',
  };
}
function inventory() {
  return [
    ...[[50, 24900], [55, 29500], [65, 38900]].map(([size, price]) =>
      product(size, samsung, 'qa-u8000h', 'Samsung', 'Televisores', 'U8000H', size + '″ · Nuevo', price)),
    product(14, id(114), 'qa-iphone-14', 'Apple', 'Celulares', 'iPhone 14', '128 GB', 20000),
    product(15, id(115), 'qa-iphone-15', 'Apple', 'Celulares', 'iPhone 15', '256 GB', 30000),
    product(16, id(116), 'qa-nevera', 'LG', 'Neveras', 'Nevera', '26 pies', 57990),
  ];
}

async function setup(ctx, initialContent) {
  const feed = { products: inventory(), productStatus: 200, contentStatus: initialContent, campaigns: [] };
  const errors = [];
  await ctx.routeWebSocket('**/*', ws => ws.close());
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }));
  await ctx.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url()), path = url.pathname;
    if (url.origin === origin && req.method() === 'GET') {
      if (path === productsPath) {
        return route.fulfill({ status: feed.productStatus, json: feed.productStatus === 200
          ? { mode: 'commercial', products: feed.products } : { error: 'Catálogo no disponible' } });
      }
      if (path === contentPath) {
        feed.campaigns.push(feed.contentStatus);
        // Keep this request intercepted until the context closes. Never forward it.
        if (feed.contentStatus === 'pending') return;
        return route.fulfill({ status: feed.contentStatus, json: feed.contentStatus === 200
          ? content : { error: 'Campañas no disponibles' } });
      }
      if (path.startsWith('/api/catalog/description/')) {
        return route.fulfill({ contentType: 'application/json', body: 'null' });
      }
      if (req.resourceType() === 'image' || path.startsWith('/icons/') || path === '/apple-touch-icon.png') {
        return route.fulfill({ contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"/>' });
      }
      if (req.resourceType() === 'media') return route.abort();
      if (path === '/' || path === '/catalogo' || path.startsWith('/_next/static/') || path.startsWith('/fonts/') ||
          path === '/catalog-visuals/home.json' || path === '/catalog-visuals/shop.json') {
        const response = await route.fetch({ maxRedirects: 0 });
        if (response.ok()) return route.fulfill({ response });
      }
    }
    errors.push('Blocked ' + req.method() + ' ' + path);
    return route.abort();
  });
  await useSyntheticCatalog(ctx, origin);
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => errors.push(e.message));
  const cards = page.locator('#frames[data-ready="true"] #shop [data-card-product]:visible');
  const card = n => page.locator('#frames[data-ready="true"] #shop [data-card-product="' + id(n) + '"]:visible');
  const selected = page.locator('#shop [data-variant][aria-pressed="true"]:visible');
  const add = page.locator('#shop [data-pdp-add]:visible');
  const retry = page.getByRole('button', { name: 'Reintentar', exact: true });
  const refresh = async () => {
    const response = page.waitForResponse(r => r.url() === origin + productsPath && r.status() === feed.productStatus);
    await Promise.all([response, page.evaluate(() => window.dispatchEvent(new Event('focus')))]);
  };
  await page.goto(origin + '/catalogo', { waitUntil: 'domcontentloaded', timeout: 30000 });
  // A hung optional response must not hold the UI until the 15 s client fetch timeout.
  await expect(cards).toHaveCount(feed.products.length, { timeout: 10000 });
  await expect.poll(() => feed.campaigns.includes(initialContent)).toBe(true);
  await expect(retry).toHaveCount(0);
  return { feed, errors, page, cards, card, selected, add, retry, refresh };
}

async function continuity(ui, status) {
  const { page, card, cards, feed, refresh } = ui;
  const field = page.locator('#shop [data-search]:visible');
  if (!await field.count()) await page.locator('#shop [data-mobile-search-toggle]:visible').click();
  await field.fill('iphone');
  await field.press('Enter');
  await expect(cards).toHaveCount(2);
  await expect(page).toHaveURL(origin + '/catalogo?q=iphone');
  await card(14).focus();
  await expect(card(14)).toBeFocused();
  // The second match is a different product. Its new price proves the refresh was applied.
  const before = feed.campaigns.length;
  feed.contentStatus = status;
  Object.assign(feed.products.find(p => p.id === id(15)), { price: 30100, priceMinor: 3010000 });
  await refresh();
  await expect(card(15).locator('.price')).toContainText('30,100', { timeout: 8000 });
  await expect.poll(() => feed.campaigns.slice(before).includes(status)).toBe(true);
  await expect(cards).toHaveCount(2);
  await expect(page).toHaveURL(origin + '/catalogo?q=iphone');
  await expect(card(14)).toBeFocused();
  // Next renders an empty, one-pixel route announcer even on a healthy page.
  await expect(page.locator('aside[role="status"]:visible, [role="alert"]:visible:not(#__next-route-announcer__:empty)')).toHaveCount(0);
}

async function activeSearch({ page, card, cards, feed, refresh }, query = 'iphone') {
  const field = page.locator('#shop [data-search]:visible');
  if (!await field.count()) await page.locator('#shop [data-mobile-search-toggle]:visible').click();
  await field.fill(query);
  await field.evaluate(input => input.setSelectionRange(2, 4));
  await expect(cards).toHaveCount(2);
  await expect(field).toHaveAttribute('aria-expanded', 'true');
  Object.assign(feed.products.find(p => p.id === id(15)), { price: 30200, priceMinor: 3020000 });
  await refresh();
  await expect(card(15).locator('.price')).toContainText('30,200');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(query);
  await expect(field).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(() => field.evaluate(input => [input.selectionStart, input.selectionEnd])).toEqual([2, 4]);
}

async function keyboardSuggestions({ page }) {
  // Reproduce the reduced viewport available with a phone keyboard open.
  await page.setViewportSize({ width: page.viewportSize().width, height: 340 });
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  const home = page.locator('#frames[data-ready="true"] #home');
  const field = home.locator('[data-search]:visible');
  await field.fill('producto');
  const list = home.getByRole('listbox');
  const options = list.getByRole('option');
  await expect(options).toHaveCount(5);
  assert.ok(await list.evaluate(el => el.scrollHeight > el.clientHeight));
  const scroll = () => field.evaluate(el => [window.scrollY, el.closest('.home-viewport').scrollTop]);
  const before = await scroll();
  for (const [key, index] of [['ArrowUp', 4], ['ArrowDown', 0], ['ArrowUp', 4]]) {
    await field.press(key);
    const active = options.nth(index);
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('aria-activedescendant', await active.getAttribute('id'));
    await expect(active).toHaveAttribute('aria-selected', 'true');
    await expect(active).toBeInViewport({ ratio: 0.99 });
    assert.deepEqual(await scroll(), before);
  }
  const href = await options.last().getAttribute('href');
  await field.press('Enter');
  await expect(page).toHaveURL(origin + href);
}

async function homeFallback({page}) {
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  const browse = page.locator('#home .hero-actions a:visible');
  await expect(browse).toHaveAttribute('href', '/catalogo');
  await browse.click();
  await expect(page.locator('#frames[data-ready="true"] #shop [data-card-product]:visible')).toHaveCount(6);
}

async function selectTV({ page, card, selected, add }) {
  // Open from the catalog to exercise real history navigation without a server-side product fetch.
  await card(55).press('Enter');
  await expect(page).toHaveURL(origin + tvPath);
  await expect(page.locator('#shop [data-variant]:visible')).toHaveCount(3);
  await expect(selected).toHaveAttribute('data-variant', id(55));
  await expect(selected).toContainText('29,500');
  await expect(add.first()).toBeEnabled();
}

async function withdrawn(ui) {
  await selectTV(ui);
  const { feed, refresh, page, card, selected, add } = ui;
  feed.products = feed.products.filter(p => p.id !== id(55));
  await refresh();
  await expect(page).toHaveURL(origin + '/catalogo');
  await expect(card(55)).toHaveCount(0);
  await expect(card(50)).toBeVisible();
  await expect(card(65)).toBeVisible();
  await expect(selected).toHaveCount(0);
  await expect(add).toHaveCount(0);
}

async function stockFailure(ui) {
  await selectTV(ui);
  const { feed, refresh, page, selected, retry, add } = ui;
  feed.productStatus = 503;
  await refresh();
  await expect(retry).toBeVisible();
  await expect(page.locator('#shop .card-add:visible:enabled, #shop [data-pdp-add]:visible:enabled')).toHaveCount(0);
  feed.productStatus = 200;
  Object.assign(feed.products.find(p => p.id === id(55)), {
    available: false, maxQuantity: 0, price: 29600, priceMinor: 2960000,
  });
  await retry.click();
  await expect(selected).toHaveAttribute('data-variant', id(55));
  await expect(selected).toContainText('29,600');
  await expect(selected).toContainText('Agotado');
  await expect(page).toHaveURL(origin + tvPath);
  await expect(add.first()).toBeDisabled();
  await expect(page.locator('#shop [data-pdp-add]:visible:enabled')).toHaveCount(0);
  await expect(retry).toHaveCount(0);
}

async function publishedNavigation({ page, feed, cards, card }) {
  feed.products = [
    product(70, id(170), 'qa-dryer', 'HIsense', 'Otros', 'D1', 'Secadora de 7 pies³', 30000),
    product(71, id(171), 'qa-dish', 'Hisense', 'Otros', 'DW1', 'Lavavajillas', 29000),
    product(72, id(172), 'qa-kit', 'LG', 'Otros', 'K1', 'Kit para secadora', 1500),
  ];
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  const home = page.locator('#frames[data-ready="true"] div#home');
  const brands = home.locator('[data-brand-route]:visible:not([aria-hidden="true"])');
  const mobile = page.viewportSize().width < 831;
  const nav = home.locator(mobile ? '.mobile-category:visible' : '.desktop-nav:visible');
  await expect(brands).toHaveCount(2);
  await expect(home.locator('[data-brand-route="Whirlpool"], .home-shop-shortcuts a')).toHaveCount(0);
  await expect(nav).not.toContainText('Estufa');
  await expect(nav).toContainText('Secadoras');
  await expect(nav).toContainText('Lavavajillas');
  if (mobile) {
    // A partially exposed tile can be focused but still clipped after a swipe.
    await brands.nth(1).focus();
    await brands.first().evaluate(tile => { tile.parentElement.scrollLeft = tile.clientWidth / 2; });
    await page.keyboard.press('Shift+Tab');
    await expect(brands.first()).toBeFocused();
    await expect.poll(() => brands.first().evaluate(tile =>
      tile.getBoundingClientRect().left >= tile.parentElement.getBoundingClientRect().left - 1,
    )).toBe(true);
  }
  await home.getByRole('button', { name: 'Explorar marca Hisense', exact: true }).click();
  await expect(page).toHaveURL(origin + '/catalogo?marca=Hisense');
  await expect(cards).toHaveCount(2);
  await expect(card(70)).toBeVisible();
  await expect(card(71)).toBeVisible();
  await expect(card(72)).toHaveCount(0);
  if (!mobile) {
    await expect(page.locator('#shop [data-brand-filter="Hisense"]:visible')).toBeChecked();
    await expect(page.locator('#shop [data-brand-filter="HIsense"]')).toHaveCount(0);
  }
  await page.goto(origin + '/catalogo?categoria=Secadoras', { waitUntil: 'domcontentloaded' });
  await expect(cards).toHaveCount(1);
  await expect(card(70)).toBeVisible();
  await page.locator('#shop [data-cat="Lavavajillas"]:visible').first().click();
  await expect(page).toHaveURL(origin + '/catalogo?categoria=Lavavajillas');
  await expect(cards).toHaveCount(1);
  await expect(card(71)).toBeVisible();
}

async function detailLayout({ page, card, selected, add }) {
  const mobile = page.viewportSize().width < 831;
  if (mobile) await page.setViewportSize({ width: 320, height: 640 });
  await card(16).press('Enter');
  const grid = page.locator('.pdp-grid:visible');
  await expect(grid).toContainText('26 pies');
  await expect(grid).toContainText('12 meses de garantía');
  await expect(grid).toContainText('Entrega gratis en Santo Domingo');
  await expect(add).toHaveCount(1);
  await page.locator('[data-pdp-back]:visible').press('Enter');
  await expect(card(16)).toBeFocused();
  await card(55).press('Enter');
  await expect(selected).toHaveAttribute('data-variant', id(55));
  await expect(add).toHaveCount(1);
  await expect.poll(() => selected.evaluate(el => {
    const box = el.getBoundingClientRect(), root = el.getRootNode();
    return [box.top + 2, box.bottom - 2].every(y =>
      el.contains(root.elementFromPoint(box.left + box.width / 2, y)));
  })).toBe(true);
  await page.locator('[data-variant="' + id(65) + '"]:visible').click();
  await expect(selected).toContainText('RD$ 38,900.00');
  await expect(page.locator('#mobileDetailPrice:visible, .pdp-grid:visible .pdp-price:visible')).toHaveText('RD$ 38,900.00');
  await expect(page).toHaveURL(origin + '/producto/qa-u8000h?variante=' + id(65));
}

async function returnFromDifferentSize({ page, card, selected }) {
  await page.goto(origin + '/catalogo?q=TV+55', { waitUntil: 'domcontentloaded' });
  await expect(card(55)).toBeVisible();
  await expect(card(65)).toHaveCount(0);
  await card(55).press('Enter');
  await page.locator('[data-variant="' + id(65) + '"]:visible').click();
  await expect(selected).toHaveAttribute('data-variant', id(65));
  await page.locator('[data-pdp-back]:visible').press('Enter');
  await expect(page).toHaveURL(origin + '/catalogo?q=TV+55');
  await expect(card(55)).toBeFocused();
  await expect(card(65)).toHaveCount(0);
}

async function filtersAndSaved({ page, feed, card, cards }) {
  const shop = page.locator('#shop');
  const mobile = page.viewportSize().width < 831;
  const panel = shop.locator('.filters:visible');
  const min = panel.getByLabel('Desde'), max = panel.getByLabel('Hasta');
  const apply = panel.getByRole('button', {name: mobile ? /^Ver \d+ producto/ : 'Aplicar precio'});
  Object.assign(feed.products.find(p => p.id === id(16)), {price: 115000, priceMinor: 11500000});
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(cards).toHaveCount(6);
  await expect(shop.locator('[data-view="list"]')).toHaveAttribute('aria-pressed','true');
  await shop.locator('[data-view="grid"]').click();
  await expect(shop.locator('.astra-grid [data-card-product]')).toHaveCount(6);
  await shop.locator('[data-sort]:visible').selectOption('priceDesc');
  await expect(cards.first()).toHaveAttribute('data-card-product', id(16));
  if (mobile) {
    await shop.locator('#openMobileFilters').click();
    await expect(shop.locator('#closeMobileFilters')).toBeFocused();
    await panel.locator('[data-brand-filter="LG"]').check();
    await expect(apply).toContainText('Ver 1 producto');
    await page.keyboard.press('Escape');
    await expect(shop.locator('#openMobileFilters')).toBeFocused();
    await expect(cards).toHaveCount(6);
    await shop.locator('#openMobileFilters').click();
    await expect(panel.locator('[data-brand-filter="LG"]')).not.toBeChecked();
  }
  await min.fill('50000');
  await max.fill('40000');
  await expect(apply).toBeDisabled();
  await expect(panel.getByRole('alert')).toBeVisible();
  await min.fill('29499.99');
  await max.fill('100000');
  await apply.click();
  await expect(cards).toHaveCount(3);
  const path = origin + '/catalogo?precio-min=29499.99&precio-max=100000&orden=precio-desc&vista=cuadricula';
  await expect(page).toHaveURL(path);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(cards).toHaveCount(3);
  await expect(shop.locator('[data-view="grid"]')).toHaveAttribute('aria-pressed','true');
  await expect(cards.first()).toHaveAttribute('data-card-product', id(65));
  await card(55).locator('[data-favorite]').click();
  const open = shop.locator('.head-fav');
  await open.press('Enter');
  const saved = shop.locator('#conceptDialog');
  await expect(saved).toContainText('29,500.00');
  await expect(shop.locator('#closeConcept')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await open.click();
  await saved.getByRole('button', {name:/Quitar de favoritos/}).click();
  await expect(saved).toContainText('Aún no has guardado');
  await shop.locator('#closeConcept').click();
  await expect(page).toHaveURL(path);
  await shop.locator('.chips [data-reset]').click();
  await expect(cards).toHaveCount(6);
  await shop.locator('[data-menu-trigger]').click();
  await shop.locator('#store-menu [data-cat="Televisores"]').click();
  await expect(cards).toHaveCount(3);
  if (mobile) await shop.locator('#openMobileFilters').click();
  await panel.locator('.sml-facet-values button').filter({hasText:'65'}).click();
  if (mobile) await apply.click();
  await expect(cards).toHaveCount(1);
  await expect(card(65)).toBeVisible();
}

const cases = [
  ['restore the original filtered card after switching TV sizes', 200, returnFromDifferentSize],
  ['keyboard suggestions stay visible without scrolling the page', 200, keyboardSuggestions],
  ['price bounds, views, filter drafts, favorites and keyboard navigation', 200, filtersAndSaved],
  ['product and selectable TV sizes stay clear of the order controls', 200, detailLayout],
  ['navigation follows published categories and canonical brands', 200, publishedNavigation],
  ['home provides a catalog link without campaigns', 503, homeFallback],
  ['active search input retains text, selection and suggestions', 200, activeSearch],
  ['active search retains space before the next word', 200, ui => activeSearch(ui, 'iphone ')],
  ['campaign 503 on startup', 503, async ui => expect(ui.card(14)).toBeVisible()],
  ['campaign pending on startup', 'pending', async ui => expect(ui.card(14)).toBeVisible()],
  ['campaign 503 on refresh', 200, ui => continuity(ui, 503)],
  ['campaign pending on refresh', 200, ui => continuity(ui, 'pending')],
  ['unrelated price preserves search and focus', 200, ui => continuity(ui, 200)],
  ['withdrawn size is never replaced', 200, withdrawn],
  ['catalog outage and fresh retry', 200, stockFailure],
];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const width of [390, 1440]) {
    for (const [label, initialContent, run] of cases) {
      const ctx = await browser.newContext({
        viewport: { width, height: 900 }, isMobile: width < 831, hasTouch: width < 831,
        locale: 'es-DO', reducedMotion: 'reduce', serviceWorkers: 'block',
      });
      try {
        const ui = await setup(ctx, initialContent);
        await run(ui);
        assert.deepEqual(ui.errors, []);
        console.log('PASS', width, label);
      } catch (error) {
        console.error('FAIL', width, label, error.message);
        process.exitCode = 1;
      } finally {
        await ctx.close();
      }
    }
  }
} finally {
  await browser.close();
}
