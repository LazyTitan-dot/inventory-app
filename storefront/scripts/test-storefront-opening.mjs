// Run against a running built Storefront. Only intercept GETs; never submit an order.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4195';
const source = process.env.TEST_CATALOG_ORIGIN || 'https://s-mart-living-storefront.vercel.app';
const data = async (kind) => {
  const response = await fetch(source + '/api/catalog/v1/' + kind, { signal: AbortSignal.timeout(25000) });
  assert.equal(response.status, 200);
  return response.json();
};
const [products, content] = await Promise.all([data('products'), data('content')]);
const expectedBanners = content.banners.filter((row) => row.slot === 'Principal').map((row) => row.title);
assert.ok(expectedBanners.length >= 2);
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
    const productWait=defer(), visualWait=defer(), productStarted=defer(), visualStarted=defer();
    let failNext = false;
    await page.route('**/api/catalog/v1/products', async (r) => {
      productStarted.release();
      await productWait.promise;
      if (failNext) { failNext = false; await r.fulfill({ status: 503, json: {error: 'fixture'} }); }
      else await r.fulfill({ json: products });
    });
    await page.route('**/api/catalog/v1/content', (r) => r.fulfill({json:content}));
    await page.route('**/catalog-visuals/shop.json', async (r) => {
      visualStarted.release(); await visualWait.promise; await r.continue();
    });
    await page.goto(origin, { waitUntil:'domcontentloaded' });
    await Promise.race([Promise.all([productStarted.promise, visualStarted.promise]), new Promise((_,reject) => {
      const timer=setTimeout(() => reject(new Error('Catalog and visual requests did not start in parallel')), 10000);timer.unref();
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
    await stub.getByText(expectedBanners[0], {exact:true}).filter({visible:true}).waitFor(timeout);
    assert.ok(await stub.locator('.opening-bone').first().isVisible());
    assert.equal(await nav.getByRole('link',{name:'Televisores',exact:true}).getAttribute('href'), '/catalogo?categoria=Televisores');
    if (!products.products.some(p => p.cat === 'Estufa')) {
      assert.equal(await nav.getByRole('link',{name:'Estufa',exact:true}).count(), 0);
    }
    const previewHero=stub.locator(mobile ? '.mobile-hero' : '.desktop-hero');
    const earlyHref=await previewHero.getByRole('link',{name:'Ver producto'}).getAttribute('href');
    visualWait.release();
    await stub.waitFor({state:'detached', ...timeout});
    const live = page.locator('#home').locator(mobile?'#mobileHero':'#desktopHero');
    await live.getByText(expectedBanners[0],{exact:true}).waitFor(timeout);
    assert.equal(await live.getByRole('link',{name:'Ver producto'}).getAttribute('href'), earlyHref);
    for (const [index, title] of expectedBanners.entries()) {
      const dot = live.getByRole('button',{name:'Banner '+(index+1)+' de '+expectedBanners.length+': '+title});
      await dot.click();
      assert.equal(await dot.getAttribute('aria-current'),'true');
      await live.getByText(title,{exact:true}).waitFor(timeout);
    }
    if (width===390) {
      failNext = true;
      await page.reload({waitUntil:'domcontentloaded'});
      await page.getByRole('alert').getByText('No pudimos conectar con el catálogo').waitFor(timeout);
      await page.getByRole('button',{name:'Reintentar'}).click();
      await live.getByText(expectedBanners[0],{exact:true}).waitFor(timeout);
      await page.goto(origin+'/catalogo?categoria=Televisores',{waitUntil:'domcontentloaded'});
      const tv = page.locator('#shop [data-card-product]:visible').first();
      await tv.waitFor(timeout);
      assert.match(await tv.innerText(), /Samsung/);
      await page.goto(origin+earlyHref,{waitUntil:'domcontentloaded'});
      const detail = page.locator('#shop .pdp-grid:visible');
      await detail.waitFor(timeout);
      await page.locator('#shop .pdp-add:visible').first().click();
      await page.locator('#conceptToast.visible').filter({hasText:'1 unidad añadida al carrito'}).waitFor(timeout);
      assert.equal(page.url(), origin + earlyHref);
      await page.locator('#shop [data-mobiletab="carrito"]:visible').first().click();
      await page.locator('#shop .web-order-submit:visible').waitFor(timeout);
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log('PASS',width,'first HTML, parallel fetch, no horizontal overflow, live ordered banners and hand-off'+(width===390?', retry and catalog':''));
  }
} finally { await browser.close(); }
