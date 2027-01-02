import { test, expect } from './fixtures';

const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const product = (n: number, model: string, active: boolean, published: boolean) => ({
  id: id(n), brand: 'Marca', model, active, published, category: 'Televisores',
  slug: 'modelo-' + n, featured: false, showOut: false, order: 0, media: [], variants: [],
});
const order = (n: number, customer_name: string, status: string, hour: number) => ({
  id: id(n), customer_name, status, phone: '', email: '', address: '', items: [],
  total_minor: 10000, sale_id: null, created_at: `2026-12-10T${hour}:00:00Z`,
});

for (const width of [320, 390, 1440]) {
  test('shows archive separately and prioritizes web requests at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const fixture = { taxBasisPoints: 1800, asOf: '2026-12-10', revision: 1, audit: [], data: {
      products: [product(1, 'Activo de prueba', true, false), product(2, 'Archivado de prueba', false, true)],
      promos: [], banners: [],
    }};
    const requests = [
      order(11, 'Pedido reservado reciente', 'confirmed', 15),
      order(12, 'Pedido pendiente anterior', 'pending', 10),
      order(13, 'Pedido pendiente reciente', 'pending', 12),
      order(14, 'Pedido cancelado anterior', 'cancelled', 11),
    ];
    const mocked = [
      ['storefront_admin_state_v1', fixture],
      ['storefront_list_orders_v1', requests],
    ] as const;
    for (const [rpc, json] of mocked) {
      await page.route('**/rest/v1/rpc/' + rpc, route => route.request().method() === 'OPTIONS'
        ? route.fulfill({ status: 204, headers }) : route.fulfill({ json, headers }));
    }

    await page.goto('/tienda-online');
    await expect(page.getByRole('heading', { name: 'Publicaciones' })).toBeVisible();
    await expect(page.getByText('Marca Activo de prueba', { exact: true })).toBeVisible();
    await expect(page.getByText('Marca Archivado de prueba', { exact: true })).toHaveCount(0);
    await expect(page.locator('.stat').filter({ hasText: 'Requiere atención' }).locator('strong')).toHaveText('0');
    await page.getByRole('tab', { name: 'Archivados', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Productos archivados' })).toBeVisible();
    await expect(page.getByText('Marca Archivado de prueba', { exact: true })).toBeVisible();
    await expect(page.getByText('Marca Activo de prueba', { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('tab', { name: 'Publicaciones', exact: true }).click();
    await expect(page.getByText('Marca Activo de prueba', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Pedidos web', exact: true }).click();
    const filter = page.getByRole('combobox', { name: 'Estado', exact: true });
    const rows = page.getByRole('button', { name: /^Pedido (pendiente|reservado|cancelado)/ });
    await expect(filter).toHaveValue('pending');
    await expect(rows.locator('strong')).toHaveText(['Pedido pendiente reciente', 'Pedido pendiente anterior']);
    await filter.selectOption('all');
    await expect(rows.locator('strong')).toHaveText([
      'Pedido pendiente reciente', 'Pedido pendiente anterior', 'Pedido reservado reciente', 'Pedido cancelado anterior',
    ]);
    await filter.selectOption('confirmed');
    await expect(rows.locator('strong')).toHaveText(['Pedido reservado reciente']);
  });
}

for (const width of [320, 390, 430, 1440]) {
  test('opens an editable order confirmation in WhatsApp at ' + width, async ({ page, context }, testInfo) => {
    const theme = width === 320 || width === 430 ? 'dark' : 'light';
    await page.setViewportSize({ width, height: 850 });
    await page.addInitScript(value => localStorage.setItem('smartliving-theme', value), theme);
    const base = { ...order(51, 'Cliente de prueba', 'pending', 11), phone: '(829) 555-0100',
      email: 'no-incluir@example.invalid',
      address: 'Entrega en Santo Domingo: Calle de Prueba 12, Apto 4, Código postal: 10001\nUbicación de entrega: 18.500001, -69.900001',
      items: [{ variant_id: id(21), label: 'Televisor Samsung 55″', quantity: 2, price_minor: 10000 },
        { variant_id: id(22), label: 'Aire Hisense', quantity: 1, price_minor: 12000 }],
    };
    const requests = [base,
      { ...base, ...order(52, 'Retiro de prueba', 'pending', 12), items: base.items, phone: '+1 (849) 555-0100', address: 'Retiro en tienda. Coordinar punto y horario por WhatsApp.' },
      { ...base, ...order(53, 'Teléfono inválido', 'pending', 13), items: base.items, phone: '555-0100' },
    ];
    const mocked = [
      ['storefront_admin_state_v1', { taxBasisPoints: 1800, asOf: '2026-12-10', revision: 1, audit: [], data: { products: [], promos: [], banners: [] } }],
      ['storefront_list_orders_v1', requests],
    ] as const;
    for (const [rpc, json] of mocked) {
      await page.route('**/rest/v1/rpc/' + rpc, route => route.request().method() === 'OPTIONS'
        ? route.fulfill({ status: 204, headers }) : route.fulfill({ json, headers }));
    }
    let visits = 0;
    let commands = 0;
    await context.route('https://wa.me/**', route => { visits++; return route.fulfill({ body: 'WhatsApp test only' }); });
    await page.route('**/rest/v1/rpc/storefront_order_command_v1', route => { commands++; return route.abort(); });
    await page.goto('/tienda-online');
    await page.getByRole('button', { name: 'Pedidos web', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Pedido web' });
    const whatsapp = dialog.getByRole('link', { name: 'Contactar por WhatsApp', exact: true });
    await page.getByRole('button', { name: /^Cliente de prueba/ }).click();
    await expect(whatsapp).toBeVisible();
    await expect(whatsapp).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(whatsapp).toHaveCSS('background-image', /linear-gradient/);
    const { width: buttonWidth, height } = (await whatsapp.boundingBox())!;
    expect(height).toBeGreaterThanOrEqual(44);
    expect(buttonWidth).toBeLessThan(width);
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    const link = new URL((await whatsapp.getAttribute('href'))!);
    expect(link.origin).toBe('https://wa.me');
    expect(link.pathname).toBe('/18295550100');
    expect(link.searchParams.get('text')).toBe('Hola, Cliente de prueba. Te escribimos de S-Mart Living para confirmar tu pedido web.\n\n• 2 × Televisor Samsung 55″\n• 1 × Aire Hisense\n\nDirección de entrega: Calle de Prueba 12, Apto 4, Código postal: 10001\n¿Nos confirmas que los productos y la dirección están correctos?\n¡Gracias!');
    expect(visits).toBe(0);
    const [popup] = await Promise.all([page.waitForEvent('popup'), whatsapp.click()]);
    await expect(popup.locator('body')).toHaveText('WhatsApp test only');
    await popup.close();
    expect(visits).toBe(1);
    expect(commands).toBe(0);
    await expect(dialog.getByText('Pendiente', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'Ver en Google Maps' })).toBeVisible();
    await dialog.screenshot({ path: testInfo.outputPath(`whatsapp-order-${width}-${theme}.png`) });
    await dialog.getByRole('button', { name: 'Cerrar ventana', exact: true }).click();
    await page.getByRole('button', { name: /^Retiro de prueba/ }).click();
    const pickup = new URL((await whatsapp.getAttribute('href'))!);
    expect(pickup.pathname).toBe('/18495550100');
    expect(pickup.searchParams.get('text')).toContain('pasarás a retirar tu pedido');
    expect(pickup.searchParams.get('text')).not.toContain('Dirección de entrega');
    await expect(dialog.getByRole('link', { name: 'Ver en Google Maps' })).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Cerrar ventana', exact: true }).click();
    await page.getByRole('button', { name: /^Teléfono inválido/ }).click();
    await expect(whatsapp).toHaveCount(0);
  });
}

for (const width of [390, 1440]) {
  test('maps opens the written delivery address or a saved pin, but not pickup at ' + width, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 850 });
    await page.addInitScript(theme => localStorage.setItem('smartliving-theme', theme), width < 600 ? 'dark' : 'light');
    const address = 'Calle de Prueba 12, Jardines de Prueba, Santo Domingo de Guzmán, Distrito Nacional';
    const cases = [
      { name: 'Entrega con dirección escrita', address: 'Entrega en Santo Domingo: Calle de Prueba 12, Apto 4, Jardines de Prueba, Santo Domingo de Guzmán, Distrito Nacional, Código postal: 10001, República Dominicana', query: address },
      { name: 'Entrega fuera de la ciudad', address: 'Fuera de Santo Domingo (envío por cotizar): Calle de Prueba 12, Santiago de los Caballeros, Santiago', query: 'Calle de Prueba 12, Santiago de los Caballeros, Santiago' },
      { name: 'Entrega con pin anterior', address: address + '\nUbicación de entrega: 18.500001, -69.900001', coordinates: '18.500001,-69.900001' },
      { name: 'Entrega con pin inválido', address: address + '\nUbicación de entrega: 99.500001, -69.900001', query: address },
      { name: 'Pedido para retirar', address: 'Retiro en tienda. Coordinar punto y horario por WhatsApp.' },
      { name: 'Pedido sin dirección', address: 'Entrega en Santo Domingo: Código postal: 10001, República Dominicana' },
    ];
    const fake = cases.map((c, i) => ({
      ...order(30 + i, c.name, 'pending', 11),
      address: c.address, phone: '8090000000', email: 'prueba@example.invalid',
    }));
    const mocked = [
      ['storefront_admin_state_v1', { taxBasisPoints: 1800, asOf: '2026-12-10', revision: 1, audit: [], data: { products: [], promos: [], banners: [] } }],
      ['storefront_list_orders_v1', fake],
    ] as const;
    for (const [rpc, json] of mocked) {
      await page.route('**/rest/v1/rpc/' + rpc, route => route.request().method() === 'OPTIONS'
        ? route.fulfill({ status: 204, headers }) : route.fulfill({ json, headers }));
    }
    await page.goto('/tienda-online');
    await page.getByRole('button', { name: 'Pedidos web', exact: true }).click();
    for (const c of cases) {
      await page.getByRole('button', { name: new RegExp('^' + c.name) }).click();
      const dialog = page.getByRole('dialog', { name: 'Pedido web' });
      const maps = dialog.getByRole('link', { name: 'Ver en Google Maps', exact: true });
      if (c.query || c.coordinates) {
        await expect(maps).toBeVisible();
        await expect(maps).toHaveClass(/web-order-maps/);
        await expect(maps).toHaveCSS('background-image', /linear-gradient/);
        expect((await maps.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        if (c.address.includes('Código postal')) {
          await expect(dialog.getByText(/Entrega:.*Código postal: 10001/)).toBeVisible();
          await dialog.screenshot({path:testInfo.outputPath('maps-glass-' + width + '.png')});
        }
        const url = new URL((await maps.getAttribute('href'))!);
        expect(url.origin).toBe('https://www.google.com');
        expect(url.searchParams.get('api')).toBe('1');
        expect(url.pathname).toBe(c.coordinates ? '/maps/dir/' : '/maps/search/');
        expect(url.searchParams.get(c.coordinates ? 'destination' : 'query')).toBe(c.coordinates || c.query);
        await expect(maps).toHaveAttribute('rel', 'noopener noreferrer');
      } else {
        await expect(maps).toHaveCount(0);
      }
      await expect(dialog.getByText(/Ubicación de entrega:/)).toHaveCount(0);
      await dialog.getByRole('button', { name: 'Cerrar ventana', exact: true }).click();
    }
  });
}

for (const width of [320, 390, 430, 1440]) {
  test('opens only pending web orders from Resumen at ' + width, async ({ page }, testInfo) => {
    const theme = width === 320 || width === 430 ? 'dark' : 'light';
    await page.setViewportSize({ width, height: 850 });
    await page.addInitScript(value => localStorage.setItem('smartliving-theme', value), theme);
    const requests = width === 430 ? [] : [
      order(71, 'Web pendiente de prueba', 'pending', 12),
      order(72, 'Web reservado de prueba', 'confirmed', 13),
    ];
    const mocks = [
      ['storefront_admin_state_v1', { taxBasisPoints: 1800, asOf: '2026-12-16', revision: 1, audit: [], data: { products: [], promos: [], banners: [] } }],
      ['storefront_list_orders_v1', requests],
    ] as const;
    for (const [rpc, json] of mocks) {
      await page.route('**/rest/v1/rpc/' + rpc, route => route.request().method() === 'OPTIONS'
        ? route.fulfill({ status: 204, headers }) : route.fulfill({ json, headers }));
    }
    await page.goto('/?panel=classic');
    const shortcut = page.getByRole('link', { name: 'Pedidos web pendientes', exact: true });
    await expect(shortcut).toBeInViewport();
    await expect(page.locator('.sl-dashboard-v1 > .page-header + a.sl-dashboard-web-orders')).toHaveAccessibleName('Pedidos web pendientes');
    await expect(shortcut).toHaveAccessibleDescription('Órdenes de clientes por confirmar');
    await expect(page.locator('.sl-dashboard-web-orders + .sl-priority-banner')).toBeVisible();
    await expect(page.getByText('Compras pendientes', { exact: true })).toBeVisible();
    expect((await shortcut.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await shortcut.screenshot({ path: testInfo.outputPath(`resumen-pedidos-${width}-${theme}.png`) });
    await shortcut.click();
    await expect(page).toHaveURL(/\/tienda-online\?vista=pedidos$/);
    const filter = page.getByRole('combobox', { name: 'Estado', exact: true });
    await expect(filter).toHaveValue('pending');
    const pendingRow = page.getByRole('button', { name: /^Web pendiente de prueba/ });
    const confirmedRow = page.getByRole('button', { name: /^Web reservado de prueba/ });
    if (requests.length) await expect(pendingRow).toBeVisible();
    else await expect(page.getByText('No hay pedidos pendientes', { exact: true })).toBeVisible();
    await expect(confirmedRow).toHaveCount(0);
    await page.reload();
    await expect(filter).toHaveValue('pending');
    if (requests.length) {
      await filter.selectOption('all');
      await expect(confirmedRow).toBeVisible();
    }
    await page.getByRole('button', { name: 'Tienda online', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Publicaciones' })).toBeVisible();
    await page.getByRole('button', { name: 'Pedidos web', exact: true }).click();
    await expect(filter).toHaveValue('pending');
    await page.goBack();
    await expect(shortcut).toBeVisible();
  });
}

for (const [width, theme] of [[320, 'light'], [390, 'dark'], [430, 'light'], [1440, 'dark']] as const) {
  test('distinguishes reservation and cancellation without changing confirmation at ' + width, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 850 });
    await page.addInitScript(value => localStorage.setItem('smartliving-theme', value), theme);
    const reserve = { ...order(91, 'Reserva de prueba', 'pending', 14), phone: '8295550100',
      address: 'Entrega en Santo Domingo: Calle de Prueba, Santo Domingo',
      items: [{ variant_id: '10000000-0000-4000-8000-000000000003', label: 'Televisor de prueba', quantity: 1, price_minor: 10000 }],
    };
    const cancel = order(92, 'Cancelación de prueba', 'pending', 13);
    const requests = [reserve, cancel];
    const calls: { id: string; action: string }[] = [];
    const respond = (route: import('@playwright/test').Route, json: unknown) => route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers }) : route.fulfill({ json, headers });
    await page.route('**/rest/v1/rpc/storefront_admin_state_v1', route => respond(route, {
      taxBasisPoints: 1800, asOf: '2026-12-16', revision: 1, audit: [], data: { products: [], promos: [], banners: [] },
    }));
    await page.route('**/rest/v1/rpc/storefront_list_orders_v1', route => respond(route, requests));
    await page.route('**/rest/v1/rpc/retail_available_sale_serials', route => respond(route, {
      variant_id: reserve.items[0]!.variant_id, total: 0, serials: [],
    }));
    await page.route('**/rest/v1/rpc/storefront_order_command_v1', route => {
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      const { command } = route.request().postDataJSON();
      calls.push(command);
      const updated = requests.find(row => row.id === command.id)!;
      updated.status = command.action === 'confirm' ? 'confirmed' : 'cancelled';
      return respond(route, { status: updated.status });
    });

    await page.goto('/tienda-online?vista=pedidos');
    const detail = page.getByRole('dialog', { name: 'Pedido web', exact: true });
    await page.getByRole('button', { name: /^Reserva de prueba/ }).click();
    const confirmButton = detail.getByRole('button', { name: 'Confirmar y reservar', exact: true });
    const cancelButton = detail.getByRole('button', { name: 'Cancelar pedido', exact: true });
    await expect(confirmButton).toHaveClass(/\bprimary\b/);
    await expect(confirmButton.locator('svg[data-navigation-chevron="forward"]')).toHaveAttribute('aria-hidden', 'true');
    const close = detail.getByRole('button', { name: 'Cerrar ventana', exact: true });
    const cancelColor = await cancelButton.evaluate(button =>
      getComputedStyle(button).getPropertyValue('--sl-danger').trim());
    const rgb = (hex: string) => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
    await expect(cancelButton).toHaveCSS('color', rgb(cancelColor));
    for (const button of [confirmButton, cancelButton, close,
      detail.getByRole('link', { name: 'Contactar por WhatsApp' }),
      detail.getByRole('link', { name: 'Ver en Google Maps' })]) {
      await expect(button).toHaveCSS('background-image', /linear-gradient/);
      await expect(button).toHaveCSS('border-radius', '999px');
      const box = (await button.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
    expect((await confirmButton.boundingBox())!.width).toBeLessThan(240);
    expect(await detail.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth)).toBe(true);
    await detail.screenshot({ path: testInfo.outputPath(`pedido-acciones-${width}-${theme}.png`) });

    await cancelButton.click();
    const danger = page.getByRole('dialog', { name: 'Cancelar pedido', exact: true });
    await expect(danger.getByText('Si existe una reserva, liberará las unidades.')).toBeVisible();
    await expect(danger.getByRole('button', { name: 'Cancelar pedido', exact: true })).toHaveClass(/\bdanger\b/);
    await expect(danger.getByRole('button', { name: 'Cancelar pedido', exact: true })).toHaveCSS('background-image', /linear-gradient/);
    await expect(danger.getByRole('button', { name: 'Volver', exact: true })).toHaveCSS('border-radius', '999px');
    await danger.getByRole('button', { name: 'Volver', exact: true }).click();
    await expect(danger).toHaveCount(0);
    expect(calls).toEqual([]);

    await confirmButton.press('Enter');
    const positive = page.getByRole('dialog', { name: 'Confirmar y reservar', exact: true });
    await expect(positive.getByText('Se reservarán todas las unidades de forma atómica.')).toBeVisible();
    expect(calls).toEqual([]);
    const reserveFinal = positive.getByRole('button', { name: 'Confirmar y reservar', exact: true });
    await expect(reserveFinal).toHaveClass(/\bprimary\b/);
    await reserveFinal.click();
    await expect(detail.getByText('Reservado', { exact: true })).toBeVisible();
    await expect(confirmButton).toHaveCount(0);
    await expect(cancelButton).toBeVisible();
    await expect(detail.getByRole('button', { name: 'Convertir a venta' })).toBeDisabled();
    await expect(detail.getByRole('button', { name: 'Escanear', exact: true })).toHaveCSS('border-radius', '999px');
    await detail.getByRole('button', { name: 'Cerrar ventana', exact: true }).click();

    await page.getByRole('button', { name: /^Cancelación de prueba/ }).click();
    await cancelButton.click();
    await danger.getByRole('button', { name: 'Cancelar pedido', exact: true }).click();
    await expect(detail.getByText('Cancelado', { exact: true })).toBeVisible();
    await expect(cancelButton).toHaveCount(0);
    expect(calls).toEqual([{ id: reserve.id, action: 'confirm' }, { id: cancel.id, action: 'cancel' }]);
  });
}
