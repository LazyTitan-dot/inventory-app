import { customerId, expect, saleId, test } from './adaptation-fixtures';

const sales = '/pulso/ventas';
const rpc = 'https://phase5-fixture.supabase.co/rest/v1/rpc/';
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

test.beforeEach(async ({ page }) => {
  await page.route(rpc + 'storefront_list_orders_v1', route => route.fulfill({ headers, json: [] }));
});

for (const width of [390, 1440]) {
  test.describe(`Pulso Ventas at ${width}px`, () => {
    test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, hasTouch: width === 390 });

    test('category selection, filtering and receipt history preserve the pending order', async ({ page, featureData }) => {
      const phone = { ...featureData.products[0]!, id: '10000000-0000-4000-8000-000000000019',
        category: 'phone', model: 'Teléfono de prueba' };
      const variant = { ...featureData.variants[0]!, id: '10000000-0000-4000-8000-000000000020',
        product_id: phone.id, sku: 'FIXTURE-002', barcode: 'TEST0002' };
      featureData.products.push(phone);
      featureData.variants.push(variant);
      featureData.stocks.push({ ...featureData.stocks[0]!, variant_id: variant.id });
      featureData.stocks[0]!.reserved_web = 1;
      await page.goto(sales);
      const button = (name: string) => page.getByRole('button', { name, exact: true });
      const dock = page.getByRole('navigation', { name: 'Accesos rápidos' });
      await expect(dock.getByRole('button', { name: 'Ventas', exact: true })).toHaveAttribute('aria-current', 'page');
      const node = await dock.elementHandle();
      const category = button('Neveras');
      await expect(category.locator('img')).toHaveAttribute('src', '/assets/pulso/categories/refrigerator.webp');
      if (width === 390) await category.tap();
      else await category.click();
      const product = page.locator('.pv-product');
      await expect(product).toHaveCount(1);
      await expect(product).toContainText('Nevera de prueba');
      if (width === 390) await product.tap();
      else await product.click();
      const search = page.getByRole('searchbox', { name: 'Buscar productos' });
      await search.fill('no-existe');
      await expect(product).toHaveCount(0);
      await search.fill('TEST0001');
      await expect(product).toHaveCount(1);
      await button('Ver pedido').click();
      const cart = page.getByRole('region', { name: 'Pedido y cobro' });
      const quantity = cart.getByRole('spinbutton', { name: 'Cantidad de Nevera de prueba Blanco' });
      await expect(quantity).toHaveValue('1');
      const increase = cart.getByRole('button', { name: 'Aumentar Nevera de prueba Blanco' });
      await increase.click();
      await expect(increase).toBeDisabled();
      await expect(cart.locator('.pv-flow-total')).toContainText('18,880.00');
      await cart.locator('summary').filter({ hasText: 'Descuentos, cupón y nota' }).click();
      await cart.getByRole('button', { name: 'Porcentaje %' }).click();
      await cart.getByRole('spinbutton', { name: /^Descuento %/ }).fill('10');
      await expect(cart.locator('.pv-flow-total')).toContainText('16,992.00');
      await button('Ir al cobro').click();
      await cart.getByText('Transferencia', { exact: true }).click();
      await expect(cart.locator('.pv-flow-total')).toContainText('16,992.00');
      expect(await cart.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await button('Volver al pedido').click();
      await button('Seguir agregando').click();
      await button('Historial de ventas').click();
      await button('Ver VEN-PRUEBA-001').click();
      const receipt = page.getByRole('dialog', { name: 'VEN-PRUEBA-001' });
      await expect(receipt.getByRole('button', { name: 'Imprimir', exact: true })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(receipt).toBeHidden();
      await button('Volver a la caja').click();
      expect(await node!.evaluate(el => el.isConnected)).toBe(true);
      await button('Ver pedido').click();
      await expect(quantity).toHaveValue('2');
      await button('Ir al cobro').click();
      await expect(cart.getByRole('radio', { name: 'Transferencia' })).toBeChecked();
      await expect(cart.locator('.pv-flow-total')).toContainText('16,992.00');
    });
  });
}

test('a prefilled order submits once with its serial and shows the fixture receipt', async ({ page, featureData }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148' });
  });
  const variant = featureData.variants[0]!.id;
  const serial = { id: '30000000-0000-4000-8000-000000000081', serial: 'SN-001' };
  featureData.features?.push('serial_sales_v2');
  const sale = featureData.documents.find(d => d.id === saleId)!;
  const item = featureData.document_items.find(i => i.document_id === saleId)!;
  featureData.documents = featureData.documents.filter(d => d.id !== saleId);
  featureData.document_items = featureData.document_items.filter(i => i.document_id !== saleId);
  featureData.deliveries = [];
  await page.route(rpc + 'retail_available_sale_serials', route => route.fulfill({
    headers, json: { variant_id: variant, total: 1, serials: [serial] },
  }));
  await page.route(rpc + 'retail_sale_serials', route => route.fulfill({
    headers, json: [{ id: '30000000-0000-4000-8000-000000000082', sale_id: saleId, item_id: item.id,
      variant_id: variant, serial_id: serial.id, serial: serial.serial, sold_at: sale.created_at,
      returned_at: null, return_id: null, return_condition: null }],
  }));
  const commands: unknown[] = [];
  await page.route(rpc + 'retail_command', route => {
    commands.push(route.request().postDataJSON());
    featureData.documents.push(sale);
    featureData.document_items.push(item);
    featureData.stocks[0]!.available--;
    return route.fulfill({ headers, json: { entity_id: saleId } });
  });
  await page.goto(`${sales}?nuevo=1&variante=${variant}&contacto=${customerId}`);
  await page.getByRole('button', { name: 'Ver pedido', exact: true }).click();
  const cart = page.getByRole('region', { name: 'Pedido y cobro' });
  await cart.locator('.sale-serial-details > summary').click();
  await cart.getByRole('button', { name: serial.serial }).click();
  await cart.getByRole('button', { name: 'Ir al cobro' }).click();
  await cart.getByRole('spinbutton', { name: 'Efectivo recibido RD$' }).fill('10000');
  expect(commands).toHaveLength(0);
  await cart.getByRole('button', { name: /Completar venta/ }).click();
  const receipt = page.getByRole('dialog', { name: 'VEN-PRUEBA-001' });
  await expect(receipt.getByRole('region', { name: 'Venta registrada' })).toBeVisible();
  await expect(receipt).toHaveClass(/\bpv-receipt\b/);
  await expect(receipt.locator('.pv-return')).toContainText('560.00');
  await receipt.getByRole('button', { name: 'Ver recibo' }).click();
  await expect(receipt.locator('.retail-print')).not.toHaveAttribute('aria-hidden', 'true');
  await expect(receipt).toContainText('Serie: SN-001');
  await receipt.getByRole('button', { name: 'Volver al resumen' }).click();
  await expect(receipt.getByRole('button', { name: 'Imprimir', exact: true })).toBeEnabled();
  await receipt.getByRole('button', { name: 'Imprimir', exact: true }).click();
  const pdfLink = receipt.getByRole('link', { name: 'Abrir PDF' });
  await expect(pdfLink).toHaveAttribute('href', /^blob:/);
  expect(await pdfLink.evaluate(async a => {
    const pdf = await (await fetch(a.getAttribute('href')!)).blob();
    return pdf.slice(0, 5).text();
  })).toBe('%PDF-');
  expect(commands).toMatchObject([{ p_action: 'create_sale', p_payload: {
    contact_id: customerId, payment_method: 'cash', tendered: 10000, expected_total: 9440,
    items: [{ variant_id: variant, quantity: 1, expected_price: 8000 }],
    serial_assignments: [{ variant_id: variant, serial_ids: [serial.id] }],
  } }]);
});

test.describe('Pulso touch checkout', () => {
  test.use({ hasTouch: true });
  for (const light of [false, true]) {
    test(`review and payment stay in place without submitting in ${light ? 'light' : 'dark'} mode`, async ({ page, featureData }) => {
      const writes: string[] = [];
      await page.route(rpc + 'retail_command', route => {
        writes.push(route.request().url());
        return route.abort();
      });
      await page.addInitScript(value => localStorage.setItem('pulso-light', JSON.stringify(value)), light);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(sales + '?nuevo=1&variante=' + featureData.variants[0]!.id);
      const dock = page.getByRole('navigation', { name: 'Accesos rápidos' });
      const originalDock = await dock.elementHandle();
      // The dock is shared across routes and can appear before the register has loaded.
      const reviewOrder = page.getByRole('button', { name: 'Ver pedido', exact: true });
      await expect(reviewOrder).toContainText('1 unidad');
      await expect(reviewOrder).toBeEnabled();
      await dock.getByRole('button', { name: 'Nueva venta', exact: true }).tap();
      const clear = page.getByRole('dialog', { name: 'Vaciar pedido' });
      await expect(clear).toBeVisible();
      await expect(clear).toContainText('1 unidad');
      await expect(clear).toContainText('RD$9,440.00');
      await expect(clear.getByRole('button', { name: 'Conservar pedido' })).toBeFocused();
      expect(await clear.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      for (const name of ['Conservar pedido', 'Vaciar pedido']) {
        const action = clear.getByRole('button', { name, exact: true });
        await expect(action).toBeInViewport({ ratio: .99 });
        expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        expect(await action.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      }
      await clear.getByRole('button', { name: 'Conservar pedido' }).tap();
      await expect(clear).toBeHidden();
      await reviewOrder.tap();
      const flow = page.getByRole('region', { name: 'Pedido y cobro' });
      const customer = flow.getByRole('button', { name: 'Cliente', exact: true });
      const pay = flow.getByRole('button', { name: 'Ir al cobro' });
      const finish = flow.getByRole('button', { name: /Completar venta/ });
      await expect(pay).toBeEnabled();
      await expect(pay).toBeInViewport({ ratio: .99 });
      await expect(finish).toBeHidden();
      await customer.tap();
      await flow.getByRole('searchbox', { name: 'Buscar cliente' }).fill('prueba');
      await flow.getByRole('button', { name: 'Cliente de prueba', exact: true }).tap();
      await pay.tap();
      const cash = flow.getByRole('spinbutton', { name: 'Efectivo recibido RD$' });
      await cash.fill('9441');
      await expect(flow.getByRole('status')).toContainText('RD$1.00');
      await cash.press('Enter');
      await cash.fill('9400');
      await expect(finish).toBeDisabled();
      await expect(flow.getByRole('status')).toContainText('RD$40.00');
      await flow.getByRole('button', { name: /Monto exacto/ }).tap();
      await expect(finish).toBeEnabled();
      const swipe = async (from: number, to: number) => {
        const body = flow.locator('.pv-flow-body');
        await body.dispatchEvent('touchstart', { touches: [{ identifier: 1, clientX: from, clientY: 250 }] });
        await body.dispatchEvent('touchend', { changedTouches: [{ identifier: 1, clientX: to, clientY: 250 }] });
      };
      await swipe(240, 70);
      await expect(finish).toBeEnabled();
      await swipe(70, 240);
      await expect(pay).toBeVisible();
      await swipe(240, 70);
      await expect(finish).toBeEnabled();
      await expect(flow.getByRole('spinbutton', { name: 'Efectivo recibido RD$' })).toHaveValue(/^9440(?:\.00)?$/);
      for (const width of [320, 390, 430, 1440]) {
        await page.setViewportSize({ width, height: width === 320 ? 640 : 844 });
        await expect(page.locator('.pf-shell.pl-light')).toHaveCount(light ? 1 : 0);
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(dock).toBeInViewport({ ratio: .99 });
        await expect(finish).toBeInViewport({ ratio: .99 });
        expect(await flow.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      }
      await page.setViewportSize({ width: 844, height: 390 });
      const pane = await flow.locator('.pv-review').boundingBox();
      const summary = await flow.locator('.pv-bill').boundingBox();
      expect(pane!.x + pane!.width).toBeLessThanOrEqual(summary!.x + 1);
      await expect(finish).toBeInViewport({ ratio: .99 });
      await flow.getByRole('button', { name: 'Volver al pedido' }).tap();
      await expect(flow).toContainText('Cliente de prueba');
      await flow.getByRole('button', { name: 'Seguir agregando' }).tap();
      await expect(page.getByRole('searchbox', { name: 'Buscar productos' })).toBeVisible();
      expect(await originalDock!.evaluate(el => el.isConnected)).toBe(true);
      expect(writes).toEqual([]);
    });
  }
});

for (const light of [false, true]) {
  for (const empty of [false, true]) {
    test(`Pulso Ventas fits ${light ? 'light' : 'dark'} screens with ${empty ? 'empty' : 'populated'} data`, async ({ page, featureData }) => {
      if (empty) Object.assign(featureData, {
        products: [], variants: [], stocks: [], documents: [], document_items: [], deliveries: [],
      });
      await page.addInitScript(value => localStorage.setItem('pulso-light', JSON.stringify(value)), light);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(sales);
      await expect(page.getByRole('heading', { name: 'Ventas', exact: true })).toBeVisible();
      await expect(page.locator('.pf-shell.pl-light')).toHaveCount(light ? 1 : 0);
      for (const width of [320, 390, 430, 1440]) {
        await page.setViewportSize({ width, height: width === 320 ? 640 : 900 });
        await expect(page.locator('.pl-dock')).toBeInViewport({ ratio: .99 });
        await expect(page.getByRole('searchbox', { name: 'Buscar productos' })).toBeInViewport();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      }
    });
  }
}

test('Pulso cashier handles barcode input, stock and the dock without submitting an order', async ({ page, featureData }) => {
  await page.setViewportSize({ width: 1280, height: 790 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const writes: string[] = [];
  await page.route(rpc + 'retail_command', route => {
    writes.push(route.request().url());
    return route.abort();
  });
  const variant = featureData.variants[0]!;
  featureData.stocks[0]!.reserved_web = 2;
  await page.goto(sales);
  const input = page.getByRole('searchbox', { name: 'Buscar productos' });
  await input.fill(variant.barcode!);
  await input.press('Enter');
  const ticket = page.getByRole('region', { name: 'Pedido actual' });
  await expect(ticket).toContainText('1 unidad');
  await expect(ticket).toContainText('9,440.00');
  await expect(page.locator('.pv-product')).toBeDisabled();
  await expect(ticket.getByRole('button', { name: /Agregar otra/ })).toBeDisabled();
  const reset = page.getByRole('navigation', { name: 'Accesos rápidos' }).getByRole('button', { name: 'Nueva venta' });
  const clear = page.getByRole('dialog', { name: 'Vaciar pedido' });
  await reset.click();
  await expect(clear).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(clear).toBeHidden();
  await expect(reset).toBeFocused();
  await expect(ticket).toContainText('1 unidad');
  await reset.click();
  await clear.getByRole('button', { name: 'Conservar pedido' }).click();
  await expect(ticket).toContainText('1 unidad');
  await reset.click();
  await clear.getByRole('button', { name: 'Vaciar pedido' }).click();
  await expect(clear).toBeHidden();
  await expect(ticket).toContainText('0 unidades');
  await expect(page.locator('.pv-product')).toBeEnabled();
  await page.goto(sales + '?nuevo=1&variante=' + variant.id + '&cantidad=3');
  await expect(ticket).toContainText('1 unidad');
  await expect(page.getByText('La cantidad inicial se ajustó a las existencias disponibles.')).toBeVisible();
  expect(writes).toEqual([]);
});
