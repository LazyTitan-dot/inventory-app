// Run from the monorepo after building and starting the local Storefront.
// TEST_STORE_ORIGIN=http://127.0.0.1:4188 node storefront/scripts/test-order-continuity.mjs
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { chromium, webkit, expect as baseExpect } from '@playwright/test';
import { useSyntheticCatalog } from './synthetic-catalog.mjs';

const target = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188';
assert.ok(/^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?\/?$/.test(target), 'Loopback origin required');
const { origin } = new URL(target);
const engine = process.env.TEST_BROWSER || 'chromium';
assert.ok(['chromium', 'webkit'].includes(engine), 'TEST_BROWSER must be chromium or webkit');
const widths = (process.env.TEST_WIDTHS || '390,1440').split(',').map(Number);
const expect = baseExpect.configure({ timeout: 15_000 });

const contact = { name: 'Cliente de prueba QA', phone: '8095550134', address: 'Calle Ficticia QA 813' };
const uuid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const id = uuid(2);
const img = '/api/catalog/v1/media/' + uuid(3);
const product = {
  source: 'commercial', id, variantId: id, productId: uuid(1), slug: 'televisor-prueba',
  // Keep the variant distinct from the product name to catch missing receipt details.
  name: 'Televisor QA', variantName: '65 pulgadas · Azul', brand: 'QA', model: 'QA65',
  cat: 'Televisores', spec: 'Producto de prueba', warrantyMonths: 12, currency: 'DOP',
  maxQuantity: 5, available: true, featured: true, offer: false, tag: '', img, images: [img],
};
const modes = {
  delayed: ['Pasar a retirar', 'Por coordinar', 'Retiro en tienda. Coordinar punto y horario por WhatsApp.'],
  retry: ['Envío fuera de Santo Domingo', 'Por cotizar', 'Fuera de Santo Domingo (envío por cotizar): ' + contact.address + ', Santiago, Santiago'],
  conflict: ['Entrega en Santo Domingo', 'Gratis', 'Entrega en Santo Domingo: ' + contact.address + ', Santo Domingo, Distrito Nacional'],
};
const money = n => 'RD$ ' + (n / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
const cartKey = 'sml.cart.v1';

async function test(browser, width, scenario) {
  const mobile = width <= 830;
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 900 }, hasTouch: mobile, isMobile: mobile,
    locale: 'es-DO', serviceWorkers: 'block', reducedMotion: 'reduce',
  });
  const orders = [];
  const errors = [];
  const [method, estimate, address] = modes[scenario];
  const cash = scenario === 'delayed' ? 'Efectivo al retirar' : 'Efectivo contra entrega';
  const chosen = scenario === 'retry' ? 'transfer' : 'cash';
  const paymentName = chosen === 'transfer' ? 'Transferencia bancaria' : cash;
  let priceMinor = 3890025;
  let holdRefresh = false;
  const refreshes = [];
  const snapshot = () => ({
    mode: 'commercial', products: [{ ...product, priceMinor, price: priceMinor / 100 }],
  });
  // Install routes before creating the tab. Only the local document and static assets
  // can reach a server. Orders, reads, images and response timing belong to this test.
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }));
  await context.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (req.method() === 'POST' && url.pathname === '/api/orders/v1') {
      orders.push({ route, body: req.postDataJSON() });
      return;
    }
    if (req.method() !== 'GET') {
      errors.push('Unexpected write blocked');
      return route.abort();
    }
    if (url.pathname === '/api/catalog/v1/products') {
      if (holdRefresh) { refreshes.push(route); return; }
      return route.fulfill({ json: snapshot() });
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

  const page = await context.newPage();
  // Capture the editable WhatsApp draft without opening or sending it.
  await page.addInitScript(() => {
    window.drafts = [];
    window.open = (...args) => { window.drafts.push(args); return null; };
  });
  page.setDefaultTimeout(15_000);
  page.on('pageerror', () => errors.push('Uncaught error in the storefront'));
  const shop = page.locator('div#shop');
  const shell = shop.locator('.checkout-shell:visible');
  const form = shell.locator('.web-order-form');
  const back = shell.locator('.checkout-path .checkout-back');
  const next = shell.getByRole('button', { name: 'Continuar con el pedido', exact: true });
  const submit = form.locator('[type=submit]');
  const field = name => form.locator('[name=' + name + ']');
  const payment = value => form.locator('input[type="radio"][name="payment"][value="' + value + '"]');
  const reviewOrder = form.getByRole('button', { name: 'Revisar pedido' });
  const card = shop.locator('[data-card-product="' + id + '"]');
  const addToCart = async () => {
    await card.locator('.card-add:visible').click();
    await shop.locator(mobile ? '[data-mobiletab="carrito"]:visible' : '[data-dialog="carrito"]:visible').first().click();
    await expect(next).toBeVisible();
  };
  const assertLockedItems = async () => {
    const edits = shell.locator('[data-commerce-qty], [data-commerce-remove]');
    await expect(edits).toHaveCount(3);
    for (const button of await edits.all()) {
      await expect(button).toBeDisabled();
      await button.evaluate(el => el.click());
    }
    await expect(shell.locator('.checkout-total strong')).toHaveText(money(priceMinor * 2));
  };
  const assertBlocked = async () => {
    // Native validation and the React submit handler are independent of the button's disabled state.
    await form.evaluate(el => {
      el.requestSubmit();
      return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    assert.equal(orders.length, 1, 'A second order escaped the pending or conflict guard');
  };
  const checkPrivacy = async () => {
    const noLeak = await page.evaluate(data => {
      const persisted = JSON.stringify([localStorage, sessionStorage, document.cookie, location.href, history.state]);
      const receipt = document.querySelector('div#shop')?.shadowRoot?.querySelector('.checkout-message');
      const exposed = persisted + (receipt?.outerHTML || '');
      return Object.values(data).every(value => !exposed.includes(value) && !exposed.includes(encodeURIComponent(value)));
    }, contact);
    assert.ok(noLeak, 'Contact or delivery details escaped the private checkout draft');
  };
  const readDraft = async (pendingId) => {
    const chat = form.locator('button.checkout-whatsapp');
    assert.equal(await chat.getAttribute('href'), null);
    await chat.click();
    const captured = await page.evaluate(() => window.drafts.splice(0));
    assert.equal(captured.length, 1);
    const [[href, target, features]] = captured;
    assert.deepEqual([target, features], ['_blank', 'noopener,noreferrer']);
    const url = new URL(href);
    assert.equal(url.origin + url.pathname, 'https://wa.me/18099101481');
    const text = url.searchParams.get('text');
    if (pendingId) {
      assert.ok(text.includes('Referencia: ' + pendingId));
      assert.match(text, /verificar si recibieron mi solicitud/);
      assert.doesNotMatch(text, /Número de confirmación|Forma de pago|Dirección|Televisor|RD\$/);
      assert.ok(Object.values(contact).every(value => !text.includes(value)));
      await expect(form.getByText('El mensaje incluirá tu dirección de entrega.')).toHaveCount(0);
      return text;
    }
    const amount = money(priceMinor * 2);
    assert.ok(text.startsWith('2 × Televisor QA · 65 pulgadas · Azul — ' + amount + '\nTotal de productos: ' + amount + '\n\n'));
    assert.ok(!text.includes(contact.name) && !text.includes(contact.phone) && !text.includes('Número de confirmación'));
    if (scenario === 'delayed') {
      assert.match(text, /Retiro: punto y horario por coordinar/);
      assert.ok(!text.includes(contact.address));
    } else {
      assert.ok(text.includes('Dirección: ' + address.split(': ')[1]));
      assert.ok(text.indexOf('Dirección:') < text.indexOf('Forma de pago:'));
      assert.match(text, scenario === 'retry' ? /por cotizar/ : /gratis en Santo Domingo/);
    }
    return text;
  };
  const send = async () => {
    const count = orders.length;
    await form.getByRole('button', { name: 'Continuar al pago' }).click();
    await expect(form.getByRole('heading', { name: 'Elige tu forma de pago' })).toBeVisible();
    await expect(form.locator('.co-pay')).toContainText('Transferencia bancaria');
    await expect(payment('transfer')).toHaveAccessibleName(/Transferencia bancaria/);
    await expect(payment('cash')).toHaveAccessibleName(new RegExp(cash));
    if (count === 0) {
      await expect(field('payment')).toHaveCount(2);
      await expect(form.locator('[name=payment]:checked')).toHaveCount(0);
      assert.match(await readDraft(), /qué formas de pago están disponibles/);
      await form.evaluate(el => el.requestSubmit());
      await expect(form.locator('.co-pay')).toBeVisible();
      // Review one choice, then edit it using only the keyboard on the radio group.
      const initial = chosen === 'transfer' ? 'cash' : 'transfer';
      await payment(initial).press('Space');
      await expect(payment(initial)).toBeChecked();
      assert.ok((await readDraft()).includes('Forma de pago: ' + (initial === 'cash' ? cash : 'Transferencia bancaria')));
      await reviewOrder.click();
      await expect(form.locator('.co-review')).toContainText(initial === 'cash' ? cash : 'Transferencia bancaria');
      await form.getByRole('button', { name: 'Editar forma de pago' }).click();
      await expect(payment(initial)).toBeChecked();
      await payment(initial).press(chosen === 'cash' ? 'ArrowDown' : 'ArrowUp');
    }
    // After a timeout or price change, the draft still has the revised payment preference.
    await expect(payment(chosen)).toBeChecked();
    await expect(form.locator('[name=payment]:checked')).toHaveCount(1);
    const pendingId = scenario === 'retry' && count ? orders[0].body.id : undefined;
    const draft = await readDraft(pendingId);
    if (!pendingId) {
      assert.ok(draft.includes('Forma de pago: ' + paymentName));
      assert.match(draft, chosen === 'transfer' ? /datos para la transferencia bancaria/ :
        scenario === 'delayed' ? /retirar y pagar en efectivo/ : /efectivo contra entrega/);
    }
    await reviewOrder.click();
    assert.equal(await readDraft(pendingId), draft, 'Payment and review should generate the same message');
    await expect(form.locator('.co-review')).toContainText(paymentName);
    await expect(form.locator('.co-review')).toContainText(contact.name);
    await expect(form.locator('.co-review')).toContainText(contact.phone);
    await expect(form.locator('.co-review')).toContainText(scenario === 'delayed' ? 'Retiro' : contact.address);
    assert.equal(orders.length, count, 'Delivery and payment review must not send an order');
    await checkPrivacy();
    await expect(submit).toHaveAccessibleName('Enviar solicitud sin pagar');
    await submit.click();
    await expect.poll(() => orders.length).toBe(count + 1);
    const order = orders[count];
    const { body } = order;
    assert.match(body.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.deepEqual(Object.keys(body).sort(), ['address', 'email', 'expectedTotalMinor', 'id', 'items', 'name', 'paymentMethod', 'phone']);
    assert.equal(body.paymentMethod, chosen);
    assert.deepEqual(body.items, [{ variantId: id, quantity: 2, priceMinor }]);
    assert.equal(body.expectedTotalMinor, priceMinor * 2);
    assert.ok(body.address === address && body.phone === contact.phone && body.name === contact.name && body.email === '');
    await expect(submit).toBeDisabled();
    await assertLockedItems();
    await checkPrivacy();
    return order;
  };

  try {
    await page.goto(origin + '/catalogo', { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await addToCart();
    await shell.locator('[data-commerce-qty="1"]').click();
    await expect(shell.locator('.checkout-total strong')).toHaveText(money(priceMinor * 2));
    await next.click();
    if (scenario === 'delayed') {
      await field('address').fill(contact.address);
      await form.getByRole('button', { name: method }).click();
    } else {
      const outside = scenario === 'retry';
      await field('address').fill(contact.address);
      await field('city').fill(outside ? 'Santiago' : 'Santo Domingo');
      await field('province').selectOption(outside ? 'Santiago' : 'Distrito Nacional');
    }
    await field('name').fill(contact.name);
    await field('phone').fill(contact.phone);
    await expect(shell.locator('.checkout-totals')).toContainText(estimate);
    await expect.poll(() => page.evaluate(key => sessionStorage.getItem(key), cartKey)).toBe(JSON.stringify([[id, 2]]));
    const first = await send();
    let accepted = first;

    if (scenario === 'delayed') {
      await expect(back).toBeDisabled();
      await expect(form.locator('.checkout-form-back')).toBeDisabled();
      await back.evaluate(button => button.click());
      await assertBlocked();
      await expect(form).toBeVisible();
    } else if (scenario === 'retry') {
      await first.route.abort('timedout');
      await expect(form.getByRole('alert')).toBeVisible();
      const verification = await readDraft(first.body.id);
      await checkPrivacy();
      // An unacknowledged transfer may already be saved. A cash edit cannot
      // overwrite it, generate a second request or display a false receipt.
      const editPayment = form.getByRole('button', { name: 'Editar forma de pago' });
      await editPayment.click();
      await payment('cash').check();
      await reviewOrder.click();
      await expect(form.locator('.co-review')).toContainText(cash);
      await submit.click();
      await expect(form.getByRole('alert')).toContainText(first.body.id);
      assert.equal(await readDraft(first.body.id), verification);
      await expect(shell.locator('.checkout-message')).toHaveCount(0);
      assert.equal(orders.length, 1);
      await editPayment.click();
      await payment(chosen).check();
      await back.click();
      await next.click();
      await expect(field('address')).toHaveValue(contact.address);
      await expect(field('phone')).toHaveValue(contact.phone);
      accepted = await send();
      assert.ok(isDeepStrictEqual(accepted.body, first.body), 'Unchanged retry must reuse the exact request and reference');
    } else {
      holdRefresh = true;
      await first.route.fulfill({ status: 409, json: { error: 'Precio o existencias cambiaron' } });
      const review = form.getByRole('button', { name: 'Actualizar carrito', exact: true });
      await expect(review).toBeVisible();
      await expect(submit).toBeDisabled();
      await assertBlocked();
      await review.click();
      await expect.poll(() => refreshes.length).toBeGreaterThan(0);
      await assertLockedItems();
      await expect(submit).toBeDisabled();
      await assertBlocked();
      priceMinor += 125;
      holdRefresh = false;
      await Promise.all(refreshes.map(route => route.fulfill({ json: snapshot() })));
      await expect(next).toBeVisible();
      await expect(page.locator('.store-notice')).toBeVisible();
      await expect(shell.locator('.checkout-total strong')).toHaveText(money(priceMinor * 2));
      await expect(shell.locator('.commerce-item-price')).toHaveText(money(priceMinor));
      assert.equal(orders.length, 1, 'Refreshing the cart must not submit it');
      await next.click();
      await expect(field('phone')).toHaveValue(contact.phone);
      accepted = await send();
      assert.notEqual(accepted.body.id, first.body.id, 'Revised terms need a new request ID');
    }

    const ref = accepted.body.id;
    await accepted.route.fulfill({ status: 202, json: { id: ref, status: 'received' } });
    await expect(shell.getByRole('heading', { name: 'Pedido recibido' })).toBeVisible();
    await expect(page.locator('.store-notice')).toHaveCount(0);
    const receipt = shell.locator('.checkout-message');
    await expect(receipt.locator('.checkout-reference')).toHaveText(ref);
    await expect(receipt).toContainText(paymentName);
    const confirmed = new URL(await receipt.locator('.checkout-whatsapp').getAttribute('href')).searchParams.get('text');
    for (const part of ['Número de confirmación: ' + ref, '2 × Televisor QA · 65 pulgadas · Azul', 'Total de productos: ' + money(priceMinor * 2), paymentName]) {
      assert.ok(confirmed.includes(part));
    }
    assert.ok(!Object.values(contact).some(value => confirmed.includes(value)));
    assert.deepEqual(await page.evaluate(() => window.drafts), []);
    const summary = await receipt.innerText();
    for (const value of [product.name, product.variantName, money(priceMinor), money(priceMinor * 2), method, 'No se ha realizado ningún cobro']) {
      assert.ok(summary.includes(value), 'Missing receipt detail: ' + value);
    }
    assert.match(summary, /\b2\s*(?:×|x|unidades)|cantidad\s*:?\s*2\b/i, 'Missing submitted quantity');
    await checkPrivacy();
    await expect.poll(() => page.evaluate(key => sessionStorage.getItem(key), cartKey)).toBeNull();

    // The redesigned catalog unmounts while checkout is visible. Wait for the new
    // session shell, then verify the published price after leaving the receipt.
    const original = await receipt.elementHandle();
    priceMinor += 500;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await original.waitForElementState('hidden', { timeout: 15_000 });
    await expect(receipt).toBeVisible();
    assert.equal(await receipt.innerText(), summary, 'Price changes must not rewrite a received order');
    await back.click();
    await expect(card.locator('.price').first()).toHaveText(money(priceMinor));
    await addToCart();
    await expect(receipt).toHaveCount(0);
    await expect(shell.locator('.checkout-total strong')).toHaveText(money(priceMinor));
    await next.click();
    for (const name of ['name', 'phone', 'address']) await expect(field(name)).toHaveValue('');
    await checkPrivacy();
    await form.getByRole('button', { name: 'Pasar a retirar' }).click();
    await field('name').fill(contact.name);
    await field('phone').fill(contact.phone);
    await form.getByRole('button', { name: 'Continuar al pago' }).click();
    await expect(field('payment')).toHaveCount(2);
    await expect(form.locator('[name=payment]:checked')).toHaveCount(0);
    assert.equal(orders.length, scenario === 'delayed' ? 1 : 2);
    assert.deepEqual(errors, []);
    console.log('PASS', engine, width, scenario);
  } finally {
    await context.close();
  }
}

const browser = await (engine === 'webkit' ? webkit : chromium).launch({
  executablePath: engine === 'chromium' ? process.env.CHROMIUM_PATH : undefined,
});
try {
  for (const width of widths) {
    for (const scenario of Object.keys(modes)) await test(browser, width, scenario);
  }
} finally {
  await browser.close();
}
