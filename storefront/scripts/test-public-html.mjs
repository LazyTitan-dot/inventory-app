// TEST_STORE_ORIGIN=http://127.0.0.1:4188 node scripts/test-public-html.mjs
// Production build only. No signed-in state, checkout, or third-party traffic.
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { purchaseName } from '../src/data/product-facts.ts';
import { storeOrigin } from '../src/integration/product-links.ts';

const origin = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188';
assert.ok(origin === storeOrigin || /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(origin));
const response = await fetch(origin + '/api/catalog/v1/products', { redirect: 'error', signal: AbortSignal.timeout(30_000) });
assert.equal(response.status, 200);
const { products } = await response.json();
assert.ok(products.length, 'Expected published products');
const paths = new Map();
const amount = p => 'RD$ ' + (p.priceMinor / 100).toLocaleString('en-US', {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const stock = p => p.available ? 'Disponible' : 'Agotado';
for (const p of products) {
  const shared = products.some(sibling => p.slug === sibling.slug && sibling.id !== p.id);
  assert.match(p.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  paths.set(p, '/producto/' + p.slug + (shared ? '?variante=' + encodeURIComponent(p.id) : ''));
}
assert.equal(new Set(paths.values()).size, products.length);
const filtered = products.filter(p => p.cat === 'Televisores' && /\b55\s*(?:["″]|pulgadas)/i.test(p.variantName));
assert.ok(filtered.length && filtered.length < products.length, 'Expected the TV 55 search fixture');

async function open(page, path) {
  const response = await page.goto(origin + path, { waitUntil: 'load', timeout: 45000 });
  assert.equal(response.status(), 200, path);
  assert.equal(page.url(), origin + path);
  assert.match(response.headers()['content-type'], /text\/html/);
  const html = await response.text();
  assert.ok(!/Precio retail RD\$|batería pendientes de verificación|customer_name|payment_method|service_role|sb_secret_/i.test(html),
    'Unexpected private or unpublished fields in ' + path);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Overflow on ' + path);
}

async function catalog(page, path, expected) {
  await open(page, path);
  const list = page.locator('.public-catalog');
  await expect(list).toBeVisible();
  const links = list.locator('a[href*="/producto/"]:visible');
  const cards = await links.evaluateAll(items => items.map(item => [item.href, item.innerText.replace(/\s+/g, ' ')]));
  assert.deepEqual(cards.map(([url]) => url).sort(), expected.map(p => origin + paths.get(p)).sort(), path);
  const byUrl = new Map(cards);
  for (const p of expected) {
    const label = byUrl.get(origin + paths.get(p));
    for (const text of [purchaseName(p.name, p.variantName), amount(p), stock(p)])
      assert.ok(label.includes(text), 'Wrong catalog label for ' + paths.get(p));
  }
  if (!expected.length) {
    await expect(list).toContainText('No encontramos');
    await expect(list.locator('a[href="/catalogo"]')).toBeVisible();
    return;
  }
  await links.first().focus();
  await page.keyboard.press('End');
  await expect(links.last()).toBeInViewport();
}

async function product(page, p) {
  const path = paths.get(p);
  const publicUrl = storeOrigin + path;
  await open(page, path);
  const detail = page.locator('.public-product');
  await expect(detail).toBeVisible();
  const name = purchaseName(p.name, p.variantName);
  const heading = (await detail.locator('h1').innerText()).trim();
  assert.ok(heading.includes(name) && heading.includes(p.model), path);
  await expect(detail.locator('.public-price')).toHaveText(amount(p));
  await expect(detail).toContainText(stock(p) + ' · ITBIS incluido');
  await expect(detail.locator('a[href="/catalogo"]')).toBeVisible();
  const siblings = products.filter(s => s.productId === p.productId && s.id !== p.id);
  const variants = await detail.locator('nav a:visible').evaluateAll(links => links.map(a => a.href));
  assert.deepEqual(variants.sort(), siblings.map(s => origin + paths.get(s)).sort(), path);
  assert.equal(await page.title(), heading + ' | S-Mart Living');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', publicUrl);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', publicUrl);
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  const items = scripts.flatMap(text => JSON.parse(text)).filter(item => item['@type'] === 'Product');
  assert.equal(items.length, 1, path);
  const [schema] = items;
  assert.equal(schema['@context'], 'https://schema.org');
  assert.equal(schema.sku, p.variantId);
  assert.equal(schema.name, heading);
  assert.equal(schema.url, publicUrl);
  assert.equal(schema.image, storeOrigin + p.img);
  assert.equal(schema.offers['@type'], 'Offer');
  assert.equal(schema.offers.url, publicUrl);
  assert.equal(schema.offers.priceCurrency, 'DOP');
  assert.equal(Number(schema.offers.price), p.priceMinor / 100);
  assert.equal(schema.offers.availability, 'https://schema.org/' + (p.available ? 'InStock' : 'OutOfStock'));
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const widths = [320, 390, 430, 1440];
  await Promise.all(widths.map(async (width, index) => {
    const errors = [];
    const context = await browser.newContext({
      javaScriptEnabled: false, serviceWorkers: 'block', locale: 'es-DO', isMobile: width < 831,
      viewport: { width, height: width === 320 ? 568 : 900 },
    });
    try {
      await context.routeWebSocket('**/*', socket => socket.close());
      await context.route('**/*', route => {
        const req = route.request(), url = new URL(req.url());
        if (req.method() === 'GET' && url.origin === origin && !url.pathname.startsWith('/api/orders'))
          return route.continue();
        errors.push('Unexpected ' + req.method());
        return route.abort();
      });
      const page = await context.newPage();
      page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname); });
      await catalog(page, '/catalogo', products);
      await catalog(page, '/catalogo?q=TV+55', filtered);
      await catalog(page, '/catalogo?q=zzzzsinresultados0000', []);
      console.log('PASS', width, 'no-JS catalog, TV 55, empty search and reachable links');
      // Cover every published variant, and the same size-specific detail at every width.
      const subset = new Set([filtered[0], ...products.filter((_, i) => i % widths.length === index)]);
      for (const item of subset) await product(page, item);
      assert.deepEqual(errors, []);
      console.log('PASS', width, subset.size, 'no-JS details, metadata and Product offers');
    } finally {
      await context.close();
    }
  }));
  console.log('PASS all', products.length, 'unique variant URLs with JavaScript disabled');
} finally {
  await browser.close();
}
