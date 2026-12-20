// Run against a running built Storefront. Only intercept GETs; never submit an order.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { storeOrigin } from '../src/integration/product-links.ts';

const origin = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4195';
const source = process.env.TEST_CATALOG_ORIGIN || storeOrigin;
const data = async (kind) => {
  const response = await fetch(source + '/api/catalog/v1/' + kind, { signal: AbortSignal.timeout(25000) });
  assert.equal(response.status, 200);
  return response.json();
};
const [products, content] = await Promise.all([data('products'), data('content')]);
const expectedBanners = content.banners.filter(row => row.slot === 'Principal' &&
  (!row.target || products.products.some(p => p.slug === row.target && p.available)));
assert.ok(expectedBanners.length >= 2);
function expectedHref(banner) {
  if (!banner.target) return '/catalogo';
  const variants = products.products.filter(p => p.slug === banner.target);
  const preset = !banner.asset && variants.find(p => p.id === banner.id);
  const selected = preset || variants.find(p => p.available);
  assert.ok(selected?.available, 'Expected a published, in-stock campaign target');
  return '/producto/' + banner.target + (variants.length > 1 ? '?variante=' + encodeURIComponent(selected.id) : '');
}
const productHref = expectedHref(expectedBanners.find(row => row.target));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args:['--no-sandbox'] });
const timeout = { timeout: 15000 };
const defer = () => {
  let resolve;
  return { promise: new Promise((done) => { resolve = done; }), release: () => resolve() };
};
try {
  const staticCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const staticPage = await staticCtx.newPage();
  await staticPage.goto(origin, { waitUntil:'domcontentloaded' });
  assert.ok(await staticPage.locator('[data-store-opening] img[alt="S-Mart Living"]').isVisible());
  // Until the published inventory is known the first HTML can only promise the full catalog.
  const staticNav = staticPage.locator('.opening-mobile-nav');
  assert.ok(await staticNav.getByRole('link', {name:'Catálogo', exact:true}).isVisible());
  assert.equal(await staticNav.getByRole('link').getAttribute('href'), '/catalogo');
  assert.equal(await staticPage.locator('[data-store-opening] a[href*="categoria="]').count(), 0);
  assert.ok(await staticPage.locator('.opening-hero').isVisible());
  assert.equal(await staticPage.getByText(/Cargando catálogo/i).count(), 0);
  await staticCtx.close();
  for (const width of [320, 390, 430, 1440]) {
    const mobile = width < 831, page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, reducedMotion:'reduce' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const productWait = defer(), productStarted = defer(), contentStarted = defer();
    const visualRequests = [];
    page.on('request', request => {
      if (new URL(request.url()).pathname.startsWith('/catalog-visuals/')) visualRequests.push(request.url());
    });
    let failNext = false;
    await page.route('**/api/catalog/v1/products', async (r) => {
      productStarted.release();
      await productWait.promise;
      if (failNext) { failNext = false; await r.fulfill({ status: 503, json: {error: 'fixture'} }); }
      else await r.fulfill({ json: products });
    });
    await page.route('**/api/catalog/v1/content', r => {
      contentStarted.release();
      return r.fulfill({json:content});
    });
    await page.goto(origin, { waitUntil:'domcontentloaded' });
    await Promise.race([Promise.all([productStarted.promise, contentStarted.promise]), new Promise((_,reject) => {
      const timer=setTimeout(() => reject(new Error('Catalog and campaign requests did not start in parallel')), 10000);timer.unref();
    })]);
    const stub = page.locator('[data-store-opening]');
    assert.ok(await stub.isVisible());
    assert.ok(await stub.locator('img[alt="S-Mart Living"]').isVisible());
    const nav = stub.locator(mobile ? '.opening-mobile-nav' : '.opening-desktop-nav');
    assert.equal(await nav.locator('a[href="/catalogo"]').count(), 1);
    assert.equal(await stub.locator('a[href*="categoria="]').count(), 0);
    assert.ok(await stub.locator('.opening-bone').first().isVisible());
    assert.equal(await page.getByText(/Cargando catálogo/i).count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.EVIDENCE_DIR && (width === 390 || width === 1440))
      await page.screenshot({path:process.env.EVIDENCE_DIR+'/opening-'+width+'.png'});
    productWait.release();
    await stub.waitFor({state:'detached', ...timeout});
    const liveNav = page.locator('#home .quick-cats');
    const tvLink = liveNav.getByRole('link', {name:'Televisores', exact:true});
    await tvLink.waitFor(timeout);
    assert.equal(await tvLink.getAttribute('href'), '/catalogo?categoria=Televisores');
    if (!products.products.some(p => p.cat === 'Estufa')) {
      assert.equal(await liveNav.getByRole('link',{name:'Estufa',exact:true}).count(), 0);
    }
    const live = page.locator('#home').locator(mobile?'#mobileHero':'#desktopHero');
    await live.getByText(expectedBanners[0].title,{exact:true}).waitFor(timeout);
    assert.equal(await live.getByRole('link').getAttribute('href'), expectedHref(expectedBanners[0]));
    for (const [index, banner] of expectedBanners.entries()) {
      const dot = live.getByRole('button',{name:'Banner '+(index+1)+' de '+expectedBanners.length+': '+banner.title});
      await dot.click();
      assert.equal(await dot.getAttribute('aria-current'),'true');
      await live.getByText(banner.title,{exact:true}).waitFor(timeout);
      assert.equal(await live.getByRole('link').getAttribute('href'), expectedHref(banner));
    }
    await live.getByRole('link').press('ArrowRight');
    await live.getByText(expectedBanners[0].title, {exact:true}).waitFor(timeout);
    assert.ok(await page.locator('#home .home-viewport').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    if (width===390) {
      failNext = true;
      await page.reload({waitUntil:'domcontentloaded'});
      await page.getByRole('alert').getByText('No pudimos conectar con el catálogo').waitFor(timeout);
      await page.getByRole('button',{name:'Reintentar'}).click();
      await live.getByText(expectedBanners[0].title,{exact:true}).waitFor(timeout);
      await page.goto(origin+'/catalogo?categoria=Televisores',{waitUntil:'domcontentloaded'});
      const tv = page.locator('#shop [data-card-product]:visible').first();
      await tv.waitFor(timeout);
      assert.match(await tv.innerText(), /Samsung/);
      await page.goto(origin+productHref,{waitUntil:'domcontentloaded'});
      const detail = page.locator('#shop .pdp-grid:visible');
      await detail.waitFor(timeout);
      await page.locator('#shop .pdp-add:visible').first().click();
      await page.locator('#conceptToast.visible').filter({hasText:'1 unidad añadida al carrito'}).waitFor(timeout);
      assert.equal(page.url(), origin + productHref);
      await page.locator('#shop [data-mobiletab="carrito"]:visible').first().click();
      await page.locator('#shop .web-order-submit:visible').waitFor(timeout);
    }
    assert.deepEqual(visualRequests, []);
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS',width,'first HTML, parallel catalog + campaigns, no legacy requests or horizontal overflow, live ordered banners and hand-off'+(width===390?', retry and catalog':''));
  }
} finally { await browser.close(); }
