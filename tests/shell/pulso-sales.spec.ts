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
      const cart = page.getByRole('dialog', { name: 'Pedido y cobro' });
      const quantity = cart.getByRole('spinbutton', { name: 'Cantidad de Nevera de prueba Blanco' });
      await expect(quantity).toHaveValue('1');
      const increase = cart.getByRole('button', { name: 'Aumentar Nevera de prueba Blanco' });
      await increase.click();
      await expect(increase).toBeDisabled();
      await expect(cart.locator('.commerce-grand-total')).toContainText('18,880.00');
      await cart.locator('summary').filter({ hasText: 'Descuentos, cupón y nota' }).click();
      await cart.getByRole('button', { name: 'Porcentaje %' }).click();
      await cart.getByRole('spinbutton', { name: /^Descuento %/ }).fill('10');
      await cart.getByText('Transferencia', { exact: true }).click();
      await expect(cart.locator('.commerce-grand-total')).toContainText('16,992.00');
      expect(await cart.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await button('Seguir agregando').click();
      await button('Historial de ventas').click();
      await button('Ver VEN-PRUEBA-001').click();
      const receipt = page.getByRole('dialog', { name: 'VEN-PRUEBA-001' });
      await expect(receipt.getByRole('button', { name: 'Imprimir', exact: true })).toBeVisible();
      await page.keyboard.press('Escape');
      await button('Volver a la caja').click();
      expect(await node!.evaluate(el => el.isConnected)).toBe(true);
      await button('Ver pedido').click();
      await expect(quantity).toHaveValue('2');
      await expect(cart.getByRole('radio', { name: 'Transferencia' })).toBeChecked();
      await expect(cart.locator('.commerce-grand-total')).toContainText('16,992.00');
    });
  });
}

test('a prefilled order submits once with its serial and shows the fixture receipt', async ({ page, featureData }) => {
  await page.setViewportSize({ width: 390, height: 844 });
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
  const cart = page.getByRole('dialog', { name: 'Pedido y cobro' });
  await cart.locator('.sale-serial-details > summary').click();
  await cart.getByRole('button', { name: serial.serial }).click();
  await cart.getByRole('spinbutton', { name: 'Efectivo recibido RD$' }).fill('10000');
  await cart.getByRole('button', { name: /Completar venta/ }).click();
  const receipt = page.getByRole('dialog', { name: 'VEN-PRUEBA-001' });
  await expect(receipt.getByRole('region', { name: 'Venta registrada' })).toBeVisible();
  await expect(receipt).toContainText('Serie: SN-001');
  expect(commands).toMatchObject([{ p_action: 'create_sale', p_payload: {
    contact_id: customerId, payment_method: 'cash', tendered: 10000, expected_total: 9440,
    items: [{ variant_id: variant, quantity: 1, expected_price: 8000 }],
    serial_assignments: [{ variant_id: variant, serial_ids: [serial.id] }],
  } }]);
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
  await reset.click();
  await page.getByRole('button', { name: 'Conservar pedido' }).click();
  await expect(ticket).toContainText('1 unidad');
  await reset.click();
  await page.getByRole('dialog', { name: 'Vaciar pedido' }).getByRole('button', { name: 'Vaciar pedido' }).click();
  await expect(ticket).toContainText('0 unidades');
  await expect(page.locator('.pv-product')).toBeEnabled();
  await page.goto(sales + '?nuevo=1&variante=' + variant.id + '&cantidad=3');
  await expect(ticket).toContainText('1 unidad');
  await expect(page.getByText('La cantidad inicial se ajustó a las existencias disponibles.')).toBeVisible();
  expect(writes).toEqual([]);
});
