import { customerId, expect, test } from './adaptation-fixtures';

const reference = 'da01cf70-1bb7-4c7f-82ea-4123456789ab';
const variantId = '10000000-0000-4000-8000-000000000003';
const base = {
  phone: '809-555-0101', email: '', address: 'Entrega en Santo Domingo: Calle de prueba 24',
  total_minor: 944000, created_at: '2026-11-11T12:00:00Z', sale_id: null,
  items: [{ variant_id: variantId, label: 'Nevera de prueba · Blanco', quantity: 1, price_minor: 944000 }],
};
const cash = { ...base, id: reference, status: 'confirmed', customer_name: 'Cliente a domicilio', payment_method: 'cash' };
const transfer = { ...base, id: '9bd88007-1bb7-4c7f-82ea-963211111121', status: 'pending', customer_name: 'Cliente transferencia', payment_method: 'transfer' };
const pickup = { ...base, id: 'ba792806-febe-40fc-b269-b02395b939d8', status: 'pending', customer_name: 'Cliente retiro', address: 'Retiro en tienda. Coordinar punto y horario por WhatsApp.', payment_method: 'cash' };
const legacy = { ...base, id: 'ebcaed19-1bb7-4c7f-82ea-963211111121', status: 'cancelled', customer_name: 'Cliente histórico' };

const historical = { ...transfer, id: '2d7efb69-63cc-40ee-8776-c66d13f4fa20', customer_name: 'Cliente fuera de la lista' };

for (const width of [320, 390, 430, 1440]) {
  for (const theme of ['light', 'dark'] as const) {
    test('Pedidos web · referencia y pago · ' + width + ' ' + theme, async ({ page }, testInfo) => {
      const rpc = 'https://phase5-fixture.supabase.co/rest/v1/rpc/';
      const headers = { 'access-control-allow-origin': '*' };
      await page.route(rpc + 'storefront_admin_state_v1', route => route.fulfill({ headers, json: {
        taxBasisPoints: 1800, asOf: '2026-11-11', revision: 1, audit: [], data: { products: [], banners: [], promos: [] },
      } }));
      let orders = [cash, transfer, pickup, legacy];
      await page.route(rpc + 'storefront_list_orders_v1', route => route.fulfill({ headers, json: orders }));
      const lookups: unknown[] = [];
      await page.route(rpc + 'storefront_find_order_v1', route => {
        const input = route.request().postDataJSON();
        lookups.push(input);
        return route.fulfill({ headers, json: input.reference === historical.id ? [historical] : [] });
      });
      await page.route(rpc + 'retail_available_sale_serials', route => route.fulfill({ headers, json: {
        variant_id: variantId, total: 0, serials: [],
      } }));
      await page.setViewportSize({ width, height: width === 320 ? 640 : width === 1440 ? 900 : width === 430 ? 932 : 844 });
      await page.emulateMedia({ colorScheme: theme });
      await page.goto('/tienda-online');
      await page.getByRole('button', { name: 'Pedidos web', exact: true }).click();
      await expect(page.locator('.app-layout')).toHaveAttribute('data-theme', theme);
      const row = (name: string) => page.getByRole('button', { name: new RegExp(name) });
      const dialog = page.getByRole('dialog', { name: 'Pedido web' });
      const shot = async (step: string) => {
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        await page.screenshot({ path: testInfo.outputPath('web-orders-' + width + '-' + theme + '-' + step + '.png'), fullPage: true });
      };
      const status = page.getByRole('combobox', { name: 'Estado', exact: true });
      await expect(status).toHaveValue('pending');
      await expect(row(cash.customer_name)).toHaveCount(0);
      await status.selectOption('all');
      await expect(row(cash.customer_name)).toBeVisible();
      await shot('list');
      const search = page.getByRole('searchbox', { name: 'Buscar por referencia' });
      const clear = page.getByRole('button', { name: 'Limpiar búsqueda', exact: true });
      await expect(row(cash.customer_name)).toContainText(reference);
      await expect(row(cash.customer_name)).toContainText('Efectivo contra entrega');
      await expect(row(transfer.customer_name)).toContainText('Transferencia bancaria');
      await expect(row(pickup.customer_name)).toContainText('Efectivo al retirar');
      await expect(row(legacy.customer_name)).toContainText('Sin especificar');

      await search.fill(reference.slice(0, 8).toUpperCase());
      await expect(row(transfer.customer_name)).toHaveCount(0);
      await status.selectOption('pending');
      await expect(page.getByText('No hay coincidencias')).toBeVisible();
      await status.selectOption('all');
      await expect(row(cash.customer_name)).toBeVisible();
      expect(lookups).toEqual([]);
      await clear.click();
      await expect(search).toHaveValue('');
      await expect(search).toBeFocused();

      await search.fill(' Número de confirmación: ' + reference.toUpperCase() + ' ');
      await expect(row(cash.customer_name)).toBeVisible();
      await expect(row(pickup.customer_name)).toHaveCount(0);
      await shot('search');
      await row(cash.customer_name).click();
      await expect(dialog).toContainText(reference);
      await expect(dialog).toContainText('Efectivo contra entrega');
      const paid = dialog.getByRole('checkbox', { name: /se recibió el importe completo/ });
      const convert = dialog.getByRole('button', { name: 'Convertir a venta' });
      const actualPayment = dialog.getByRole('combobox', { name: 'Medio de pago recibido' });
      await expect(paid).not.toBeChecked();
      await expect(convert).toBeDisabled();
      expect(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth + 1)).toBe(true);
      await shot('detail');
      await dialog.getByRole('combobox', { name: /Cliente en Inventory Manager/ }).selectOption(customerId);
      await expect(convert).toBeDisabled();
      await paid.check();
      await expect(convert).toBeEnabled();
      await actualPayment.selectOption('card');
      await expect(paid).not.toBeChecked();
      await expect(convert).toBeDisabled();
      await expect(dialog).toContainText('Efectivo contra entrega');
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(row(cash.customer_name)).toBeFocused();

      await search.press('Escape');
      await expect(search).toHaveValue('');
      for (const [name, method] of [
        [transfer.customer_name, 'Transferencia bancaria'],
        [pickup.customer_name, 'Efectivo al retirar'],
        [legacy.customer_name, 'Sin especificar'],
      ] as const) {
        await row(name).click();
        await expect(dialog).toContainText(method);
        await expect(convert).toHaveCount(0);
        await dialog.getByRole('button', { name: 'Cerrar ventana' }).click();
      }

      // An exact reference must still resolve when it is outside the most recent orders.
      await search.fill('Referencia: ' + historical.id.toUpperCase());
      await expect(row(historical.customer_name)).toBeVisible();
      expect(lookups).toEqual([{ reference: historical.id }]);
      await search.press('Enter');
      await expect(dialog).toContainText(historical.id);
      await page.keyboard.press('Escape');
      await clear.click();
      await expect(row(historical.customer_name)).toHaveCount(0);
      await expect(row(cash.customer_name)).toBeVisible();

      orders = [];
      await page.locator('.web-order-results').getByRole('button', { name: 'Actualizar', exact: true }).click();
      await expect(page.getByText('No hay pedidos', { exact: true })).toBeVisible();
      await shot('empty');
    });
  }
}
