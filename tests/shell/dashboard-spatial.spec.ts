import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { test as populated } from './adaptation-fixtures';

// Allow for the first WASM compilation on a cold CI runner.
test.setTimeout(120_000);

const optIn = '/?panel=spatial';
const frame = (page: Page) => page.frameLocator('iframe[srcdoc]');
const pin = (page: Page) => frame(page).getByRole('button', { name: /^Quitar selección, / });
const classic = (page: Page) => page.locator('.sl-dashboard-v1');

for (const role of ['viewer', 'sales', 'inventory', 'guest'] as const) {
  test.describe(role, () => {
    test.use(role === 'guest' ? { signedIn: false } : { role });
    test('the opt-in URL alone cannot load the management panel', async ({ page }) => {
      const requests: string[] = [];
      page.on('request', (request) => {
        if (new URL(request.url()).pathname.startsWith('/assets/spatial/'))
          requests.push(request.url());
      });
      await page.goto(optIn);
      await expect(role === 'guest' ? page.locator('.auth-glass') : classic(page)).toBeVisible();
      await expect(page.locator('iframe[srcdoc]')).toHaveCount(0);
      expect(requests).toEqual([]);
    });
  });
}

test('a failed WebAssembly load leaves an accessible route back to Resumen', async ({ page }) => {
  let failed = false;
  await page.route('**/assets/spatial/*.wasm', (route) => {
    failed = true;
    return route.fulfill({ status: 503, body: '' });
  });
  await page.goto(optIn);
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('No se pudo abrir el panel.', { timeout: 50_000 });
  expect(failed).toBe(true);
  await expect(page.locator('iframe[srcdoc]')).toHaveCount(0);
  await alert.getByRole('link', { name: 'Volver al resumen clásico' }).click();
  await expect(page).toHaveURL('/?panel=classic');
  await expect(classic(page)).toBeVisible();
});

test('admin sees a single confirmed balance and can switch back to the regular dashboard', async ({
  page,
}) => {
  await page.goto(optIn);
  const view = frame(page);
  await view.getByTestId('tab.1').click();
  await expect(view.getByText('Saldo confirmado · 1 día', { exact: true })).toBeVisible();
  await expect(
    view.getByRole('button', { name: 'Ver detalle de Inventario · 3 uds.' }),
  ).toBeVisible();
  await view.getByRole('button', { name: 'Volver al resumen clásico' }).click();
  await expect(page).toHaveURL('/?panel=classic');
  await expect(classic(page)).toBeVisible();
  await expect(page.locator('iframe[srcdoc]')).toHaveCount(0);
});

// Canvas pointer events are handled by a Swift gesture layer. Its rendered
// bounds, including the iframe's offset, give real mouse and touch coordinates.
async function point(page: Page, metric: string, fraction = 0.5) {
  const canvas = frame(page)
    .getByTestId('summary.' + metric)
    .locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 45_000 });
  const box = (await canvas.boundingBox())!;
  return { x: Math.round(box.x + box.width * fraction), y: Math.round(box.y + box.height / 2) };
}

populated.describe('SwiftUIWeb with an authenticated owner snapshot', () => {
  populated.use({ reducedMotion: 'reduce' });
  populated.beforeEach(async ({ featureData: data, page }) => {
    await page.clock.setFixedTime(new Date('2026-12-30T17:00:00Z'));
    const sale = data.documents[0]!;
    data.documents = Array.from({ length: 7 }, (_, i) => {
      const stamp = new Date(Date.UTC(2026, 11, 24 + i, 16)).toISOString();
      const total = i === 3 ? 103.25 : 100 + i;
      return {
        ...sale,
        id: '30000000-0000-4000-8000-00000000000' + i,
        number: 'SALE-' + i,
        created_at: stamp,
        updated_at: stamp,
        total,
        subtotal: total,
        tax: 0,
        tax_rate: 0,
      };
    });
    data.document_items = [];
    data.variants = [3, 1, 0].map((_, i) => ({
      ...data.variants[0]!,
      id: '40000000-0000-4000-8000-00000000000' + i,
      sku: 'SKU-' + i,
      barcode: null,
      name: 'Opción ' + i,
    }));
    data.stocks = [3, 1, 0].map((available, i) => ({
      ...data.stocks[0]!,
      variant_id: data.variants[i]!.id,
      available,
    }));
    data.movements = data.stocks.slice(0, 2).map((stock, i) => ({
      id: '50000000-0000-4000-8000-00000000000' + i,
      variant_id: stock.variant_id,
      type: 'opening',
      bucket: 'available',
      quantity: stock.available,
      before_quantity: 0,
      after_quantity: stock.available,
      reason: 'Prueba',
      document_id: null,
      operation_id: null,
      created_at: data.documents[0]!.created_at,
      created_by: data.profile.id,
    }));
    Object.assign(data.deliveries[0]!, {
      status: 'delivered',
      delivered_at: data.documents[6]!.created_at,
      sale_id: data.documents[6]!.id,
    });
  });

  populated.describe('direct link', () => {
    populated.use({ signedIn: false, role: 'owner', viewport: { width: 390, height: 844 } });
    populated(
      'login preserves the opt-in URL and shows the authenticated total',
      async ({ page, backend }) => {
        await page.goto(optIn);
        await page.getByRole('textbox', { name: 'Correo electrónico' }).fill('shell@example.test');
        await page.getByLabel('Contraseña', { exact: true }).fill('fixture-only-password');
        await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
        await expect(page.locator('iframe[srcdoc]')).toBeVisible();
        await expect(
          frame(page).getByRole('button', {
            name: 'Ver detalle de Ventas · RD$ 721.25',
            exact: true,
          }),
        ).toBeVisible({ timeout: 45_000 });
        await expect(page).toHaveURL(optIn);
        expect(backend.loginRequests).toBe(1);
      },
    );
  });

  populated(
    'desktop previews dates, restores a pinned sale and preserves cents on both plots',
    async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(optIn);
      const view = frame(page);
      const total = view.getByRole('button', { name: 'Ver detalle de Ventas · RD$ 721.25' });
      await expect(total).toBeVisible({ timeout: 45_000 });
      const mid = await point(page, 'Ventas');
      const end = await point(page, 'Ventas', 0.96);
      await page.mouse.move(mid.x, mid.y);
      await expect(view.locator('[aria-label="Ventas, 27 dic, RD$ 103.25"]')).toBeVisible();
      await page.mouse.click(mid.x, mid.y);
      await expect(pin(page)).toHaveAccessibleName('Quitar selección, Ventas, 27 dic, RD$ 103.25');
      await page.mouse.move(end.x, end.y);
      await expect(view.locator('[aria-label="Ventas, 30 dic, RD$ 106"]')).toBeVisible();
      await page.mouse.move(5, 5);
      await expect(pin(page)).toHaveAccessibleName('Quitar selección, Ventas, 27 dic, RD$ 103.25');
      await view.getByRole('button', { name: 'Ver curva' }).click();
      await expect(view.getByRole('button', { name: 'Ver barras' })).toBeVisible();
      await expect(pin(page)).toHaveAccessibleName('Quitar selección, Ventas, 27 dic, RD$ 103.25');
      await view.getByTestId('period.30').click();
      await expect(pin(page)).toHaveCount(0);
      const first = await point(page, 'Ventas', 0.02);
      await page.mouse.click(first.x, first.y);
      await expect(pin(page)).toHaveAccessibleName('Quitar selección, Ventas, 1 dic, RD$ 0');
      await total.click();
      await expect(view.getByTestId('detail.amount')).toHaveText('RD$ 106');
      await view.getByRole('button', { name: 'Día anterior' }).click();
      await expect(view.getByTestId('detail.amount')).toHaveText('RD$ 105');
    },
  );

  populated(
    'refresh reads updated sales and removes the panel if management access ends',
    async ({ page, featureData }) => {
      await page.goto(optIn);
      const view = frame(page);
      const total = view.getByRole('button', { name: /^Ver detalle de Ventas/ });
      const refresh = view.getByRole('button', { name: 'Actualizar información' });
      await expect(total).toHaveAccessibleName('Ver detalle de Ventas · RD$ 721.25', {
        timeout: 45_000,
      });
      // Update the intercepted bootstrap fixture only. The test backend rejects writes.
      featureData.documents[6]!.total = 108;
      featureData.documents[6]!.subtotal = 108;
      await refresh.click();
      await expect(total).toHaveAccessibleName('Ver detalle de Ventas · RD$ 723.25', {
        timeout: 45_000,
      });
      featureData.permissions.manage_business = false;
      await refresh.click();
      await expect(classic(page)).toBeVisible();
      await expect(page.locator('iframe[srcdoc]')).toHaveCount(0);
    },
  );

  populated(
    'Swift search opens and dismisses the shell palette, then Nueva venta opens the cashier',
    async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(optIn);
      const view = frame(page);
      await view.getByRole('button', { name: /Buscar en el negocio/ }).click();
      const palette = page.getByRole('dialog', { name: 'Buscar en el negocio' });
      const query = palette.getByRole('combobox', {
        name: 'Buscar productos, contactos, documentos y secciones',
      });
      await expect(query).toBeFocused();
      await query.fill('SKU-0');
      await expect(palette.getByRole('option').first()).toContainText('SKU-0');
      // A native search field consumes Escape to clear a nonempty query.
      await query.clear();
      await query.press('Escape');
      await expect(palette).not.toBeVisible();
      await expect(page).toHaveURL(optIn);
      // Choose the primary action above the chart, not the lower shortcut.
      await view.getByRole('button', { name: 'Nueva venta', exact: true }).first().click();
      await expect(page).toHaveURL('/ventas?nuevo=1');
      await expect(page.locator('iframe[srcdoc]')).toHaveCount(0);
      const catalog = page.getByRole('region', { name: 'Catálogo de variantes' });
      await expect(
        catalog.getByRole('textbox', { name: 'Buscar productos para agregar' }),
      ).toBeVisible();
    },
  );

  populated(
    'stock legend updates the ring and its disclosure opens the filtered catalog',
    async ({ page }) => {
      await page.goto(optIn);
      const view = frame(page);
      const ring = view.getByTestId('stock.ring');
      await expect(ring).toHaveAttribute('aria-label', 'Existencias, 3 variantes', {
        timeout: 45_000,
      });
      await view.getByTestId('stock.select.1').hover();
      await expect(ring).toHaveAttribute('aria-label', 'Existencias, 1 Bajo stock');
      await view.getByTestId('stock.select.1').click();
      await view.getByTestId('stock.select.2').hover();
      await expect(ring).toHaveAttribute('aria-label', 'Existencias, 1 Agotadas');
      await page.mouse.move(5, 5);
      await expect(ring).toHaveAttribute('aria-label', 'Existencias, 1 Bajo stock');
      await view.getByTestId('stock.open.1').click();
      await expect(page).toHaveURL('/inventario?estado=low_stock');
      await expect(page.getByRole('heading', { name: 'Inventario', exact: true })).toBeVisible();
    },
  );

  populated.describe('phone', () => {
    populated.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    populated(
      'touch pins and clears a day, swipes between charts and reads stock and deliveries',
      async ({ page }) => {
        await page.goto(optIn);
        const view = frame(page);
        const mid = await point(page, 'Ventas');
        await page.touchscreen.tap(mid.x, mid.y);
        await expect(pin(page)).toHaveAccessibleName(
          'Quitar selección, Ventas, 27 dic, RD$ 103.25',
        );
        const left = await point(page, 'Ventas', 0.04);
        await dragLeft(page, mid, left);
        await expect(pin(page)).toHaveAccessibleName('Quitar selección, Ventas, 24 dic, RD$ 100');
        await pin(page).tap();
        await expect(pin(page)).toHaveCount(0);
        await dragLeft(page, mid, left);
        const stock = await point(page, 'Inventario');
        await page.touchscreen.tap(stock.x, stock.y);
        await expect(pin(page)).toHaveAccessibleName(
          'Quitar selección, Inventario, 27 dic, 4 uds.',
        );
        await page.touchscreen.tap(stock.x, stock.y);
        await expect(pin(page)).toHaveCount(0);
        await view.getByTestId('tab.2').tap();
        const last = await point(page, 'Entregas', 0.96);
        await page.touchscreen.tap(last.x, last.y);
        await expect(pin(page)).toHaveAccessibleName(
          'Quitar selección, Entregas, 30 dic, 1 entrega',
        );
        await view.getByRole('button', { name: 'Volver al resumen clásico' }).tap();
        await expect(page).toHaveURL('/?panel=classic');
        await expect(classic(page)).toBeVisible();
      },
    );
  });
});

type Point = { x: number; y: number };
async function dragLeft(page: Page, start: Point, end: Point) {
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await session.detach();
  }
}
