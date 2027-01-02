import type { Page } from '@playwright/test';
import { expect, retailFixture, test } from './fixtures';

async function openStore(page: Page) {
  const data = retailFixture('admin');
  const addPhone = (index: number, model: string, name: string) => {
    const id = '11000000-0000-4000-8000-00000000000' + index;
    const variant = '12000000-0000-4000-8000-00000000000' + index;
    data.products.push({ ...data.products[0]!, id, brand: 'Apple', category: 'phone', model });
    data.variants.push({ ...data.variants[0]!, id: variant, product_id: id, name, sku: 'PHONE-' + index });
    data.stocks.push({ ...data.stocks[0]!, variant_id: variant, available: 1 });
  };
  // Even a variant beyond the first five phone IDs should occupy the original display.
  for (let i = 0; i < 5; i++) addPhone(i, 'iPhone 14', '128 GB');
  addPhone(5, 'iPhone 16 Pro Max', '256 GB · Black Titanium · Usado A+');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/rest/v1/rpc/storefront_list_orders_v1', route => route.fulfill({
    headers: { 'access-control-allow-origin': '*' }, json: [],
  }));
  await page.route('**/rest/v1/rpc/retail_bootstrap', route => route.fulfill({
    headers: { 'access-control-allow-origin': '*' }, json: data,
  }));
  // Exercise the stock-aware fallback without relying on a GPU in CI.
  await page.addInitScript(() => Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }));
  await page.goto('/pulso');
  const stage = page.locator('.p146-stage');
  await expect(stage.locator('.p146-pin,.p146-pins')).toHaveCount(0);
  await expect(stage.locator('svg')).toContainText('iPhone 16 Pro Max');
  await expect(stage.locator('svg > image')).toHaveCount(7);
  const canvas = stage.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const scale = Math.min(box.width / 1620, box.height / 857);
  const x = (u: number) => box.x + box.width / 2 + (u - 810) * scale;
  const y = (v: number) => box.y + box.height / 2 + (v - 428.5) * scale;
  return { stage, canvas, box, x, y };
}

test('Pulso keeps the detailed phone linked to its inventory variant', async ({ page }) => {
  test.setTimeout(60_000);
  const { stage, canvas, box, x, y } = await openStore(page);
  await page.mouse.click(x(261), y(425));
  const detail = page.getByRole('dialog', { name: 'Detalle del producto' });
  const inspector = page.getByRole('dialog', { name: 'iPhone 16 Pro Max' });
  await expect(detail).toBeVisible();
  await expect(detail).toContainText('PHONE-5');
  await expect(detail).toContainText('iPhone 16 Pro Max');
  await expect(inspector).toHaveCount(0);
  await detail.getByRole('button', { name: 'Examinar iPhone' }).click();
  // The first frame of the detailed model can stall software WebGL on the CI runner.
  await expect(inspector).toBeVisible({ timeout: 20_000 });
  await expect(detail).toBeHidden();
  for (const name of ['Trasera', 'Pantalla', 'Cámaras', 'Titanio', 'USB-C']) {
    await expect(inspector.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await inspector.getByRole('button', { name: 'Detalle del producto' }).click();
  await expect(inspector).toBeHidden();
  await expect(detail).toContainText('PHONE-5');
  await expect(detail).toContainText('iPhone 16 Pro Max');
  await expect(detail.getByRole('button', { name: 'Examinar iPhone' })).toBeVisible();
  await detail.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await canvas.press('Home');
  const poster = stage.locator('svg');
  await expect.poll(async () => (await poster.boundingBox())?.width).toBeCloseTo(box.width, 0);
});

test('The Ventas screen respects reduced motion and opens the register after panning', async ({ page }) => {
  const { stage, canvas, box, x, y } = await openStore(page);
  const poster = stage.locator('svg');
  const monitor = stage.locator('.p146-register');
  await expect(monitor.locator('image')).toBeVisible();
  await expect(monitor.locator('.p146-register-cursor')).toHaveCSS('animation-name', 'none');
  await page.mouse.move(x(760), y(547));
  await expect(canvas).toHaveCSS('cursor', 'pointer');
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(x(760) + 72, y(547) - 36, { steps: 4 });
  await page.mouse.up({ button: 'right' });
  await expect.poll(async () => (await poster.boundingBox())?.x).toBeCloseTo(box.x + 72, 0);
  await expect(page).toHaveURL(/\/pulso$/);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(monitor.locator('.p146-register-cursor')).toHaveCSS('animation-name', 'p146-press');
  await expect(monitor.locator('.p146-register-tap')).toHaveCSS('animation-name', 'p146-ripple');
  await page.mouse.click(x(760) + 72, y(547) - 36);
  await expect(page).toHaveURL(/\/pulso\/ventas$/);
});

test.describe('Pulso product details on a small phone', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, reducedMotion: 'reduce' });

  test('shows stock and price and opens the exact inventory variant', async ({ page, role }) => {
    const data = retailFixture(role);
    const variant = data.variants[0]!;
    variant.sku = 'FIXTURE-NEVERA-BLANCO-10000000000000000001';
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    await page.route('**/rest/v1/rpc/retail_bootstrap', route => route.fulfill({ headers, json: data }));
    await page.route('**/rest/v1/rpc/storefront_list_orders_v1', route => route.fulfill({ headers, json: [] }));
    await page.addInitScript(() => localStorage.setItem('pulso-light', 'true'));
    await page.goto('/pulso');
    await page.getByRole('button', { name: 'Más', exact: true }).tap();
    await page.getByRole('button', { name: /Todos los productos/ }).tap();
    await page.getByRole('dialog').getByRole('button', { name: /Nevera de prueba/ }).tap();
    const detail = page.getByRole('dialog', { name: 'Detalle del producto' });
    await expect(detail).toBeVisible();
    for (const text of ['Nevera de prueba', 'Blanco', variant.sku, '3 disponibles', '0 reservadas', 'RD$9,440.00']) {
      await expect(detail).toContainText(text);
    }
    expect(await detail.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    for (const name of ['Abrir en inventario', 'Registrar compra', 'Nueva venta']) {
      const action = detail.getByRole('button', { name, exact: true });
      await expect(action).toBeVisible();
      await action.scrollIntoViewIfNeeded();
      await expect(action).toBeInViewport({ ratio: .99 });
      expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await detail.getByRole('button', { name: 'Abrir en inventario' }).tap();
    await expect(page).toHaveURL(url => url.pathname === '/pulso/inventario' && url.searchParams.get('variante') === variant.id);
    await expect(page.getByRole('dialog', { name: new RegExp(variant.sku) })).toBeVisible();
  });
});
