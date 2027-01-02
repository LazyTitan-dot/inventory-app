import type { Page } from '@playwright/test';
import { test, expect, retailFixture } from './fixtures';

const rpc = 'https://phase5-fixture.supabase.co/rest/v1/rpc/';
const orders = rpc + 'storefront_list_orders_v1';
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const inventory = '/pulso/inventario';
const product = (page: Page) => page.getByRole('button', { name: /Ver ficha de .*FIXTURE-001/ });
const drawer = (page: Page) => page.getByRole('dialog', { name: /FIXTURE-001/ });

test.beforeEach(async ({ page }) => {
  await page.route(orders, route => route.fulfill({ headers, json: [] }));
});

test('classic routes and the original 14.6 link stay independent of Foundation', async ({ page }) => {
  await page.goto('/?panel=classic');
  await expect(page.locator('.sl-dashboard-v1')).toBeVisible();
  await expect(page.locator('[data-foundation]')).toHaveCount(0);
  await page.goto('/inventario');
  await expect(page.getByRole('region', { name: 'Catálogo de productos' })).toBeVisible();
  await expect(page.locator('[data-foundation]')).toHaveCount(0);
  await page.goto('/?panel=pulso');
  await expect(page.getByRole('heading', { name: 'Tienda principal' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Volver al resumen clásico' })).toBeVisible();
  await expect(page.locator('[data-pulso="14.6"]')).toBeVisible();
  await expect(page.locator('[data-foundation]')).toHaveCount(0);
});

test('admin lands in Pulso and keeps sound and theme separate from classic', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem('smartliving-theme', 'dark'));
  await page.goto('/');
  await expect(page).toHaveURL('/pulso');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const shell = page.locator('[data-foundation] .pf-shell');
  await expect(button('Silenciar')).toHaveAttribute('aria-pressed', 'true');
  await button('Mi cuenta').click();
  await button('Usar tema claro').click();
  await expect(shell).toHaveClass(/pl-light/);
  await page.getByRole('navigation', { name: 'Accesos rápidos' }).getByText('Inventario', { exact: true }).click();
  await expect(page).toHaveURL(inventory);
  await expect(product(page)).toBeVisible();
  await expect(page.locator('[data-pulso-inventory]')).toBeVisible();
  await expect(shell).toHaveClass(/pl-light/);
  await expect(button('Silenciar')).toHaveAttribute('aria-pressed', 'true');
  await button('Silenciar').click();
  await page.goBack();
  await expect(page).toHaveURL('/pulso');
  await expect(page.getByRole('heading', { name: 'Tienda principal' })).toBeVisible();
  await expect(shell).toHaveClass(/pl-light/);
  await expect(button('Activar sonido')).toHaveAttribute('aria-pressed', 'false');
  await button('Mi cuenta').click();
  await button('Volver al resumen clásico').click();
  await expect(page).toHaveURL('/?panel=classic');
  await expect(page.locator('.sl-dashboard-v1')).toBeVisible();
  await expect(page.locator('.app-layout')).toHaveAttribute('data-theme', 'dark');
});

test.describe('owner', () => {
  test.use({ role: 'owner' });

  test('home preserves query and hash without a second load, and Más opens a reloadable classic dashboard', async ({ page }) => {
    const documents: string[] = [];
    page.on('request', request => {
      if (request.resourceType() === 'document') documents.push(new URL(request.url()).pathname);
    });
    await page.goto('/?origen=acceso#contenido');
    await expect(page).toHaveURL('/pulso?origen=acceso#contenido');
    await expect(page.getByRole('heading', { name: 'Tienda principal' })).toBeVisible();
    expect(documents).toEqual(['/']);
    await page.getByRole('button', { name: 'Más', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Resumen clásico' }).click();
    await expect(page).toHaveURL('/?panel=classic');
    await expect(page.locator('.sl-dashboard-v1')).toBeVisible();
    await page.reload();
    await expect(page.locator('.sl-dashboard-v1')).toBeVisible();
    await expect(page).toHaveURL('/?panel=classic');
  });

  test('filtered detail survives refresh and closes back to the low-stock list', async ({ page, role }) => {
    const data = retailFixture(role);
    data.stocks[0]!.available = 1;
    await page.route(rpc + 'retail_bootstrap', route => route.fulfill({ headers, json: data }));
    const path = inventory + '?estado=low_stock';
    await page.goto(path);
    const low = page.getByRole('button', { name: 'Stock bajo', exact: true, pressed: true });
    await expect(low).toBeVisible();
    await product(page).click();
    await expect(drawer(page)).toContainText('Nevera de prueba');
    await expect(page).toHaveURL(url => url.pathname === inventory &&
      url.searchParams.get('estado') === 'low_stock' && url.searchParams.get('variante') === data.variants[0]!.id);
    await page.reload();
    await expect(drawer(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(path);
    await expect(low).toBeVisible();
    await page.getByRole('link', { name: 'Inicio de Pulso' }).click();
    await expect(page).toHaveURL('/pulso');
  });
});

test('global search opens a product inside the Pulso inventory', async ({ page }) => {
  await page.goto('/pulso');
  await expect(page.getByRole('heading', { name: 'Tienda principal' })).toBeVisible();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('dialog', { name: 'Buscar en el negocio' }).getByRole('combobox');
  await expect(search).toBeFocused();
  await search.fill('FIXTURE-001');
  await search.press('Enter');
  await expect(page).toHaveURL(url => url.pathname === inventory && url.searchParams.has('variante'));
  await expect(drawer(page)).toContainText('Nevera de prueba');
  await expect(page.locator('[data-pulso-inventory]')).toHaveCount(1);
});

for (const role of ['viewer', 'inventory', 'sales'] as const) {
  test.describe(role, () => {
    test.use({ role });
    test('non-manager gets only canonical routes and never requests orders', async ({ page }) => {
      const requests: string[] = [];
      page.on('request', request => { if (request.url() === orders) requests.push(request.url()); });
      for (const path of ['/', '/pulso']) {
        await page.goto(path);
        await expect(page).toHaveURL('/');
        await expect(page.locator('.sl-dashboard-v1')).toBeVisible();
        await expect(page.locator('[data-pulso]')).toHaveCount(0);
      }
      await page.goto(inventory);
      await expect(page).toHaveURL('/inventario');
      await expect(page.getByRole('region', { name: 'Catálogo de productos' })).toBeVisible();
      await expect(page.locator('[data-foundation], [data-pulso-inventory]')).toHaveCount(0);
      expect(requests).toEqual([]);
    });
  });
}

for (const light of [false, true]) {
  for (const empty of [false, true]) {
    test(`${light ? 'light' : 'dark'} Pulso fits phones and desktop with ${empty ? 'empty' : 'populated'} inventory`, async ({ page, role }) => {
      await page.addInitScript(value => localStorage.setItem('pulso-light', JSON.stringify(value)), light);
      if (empty) {
        const data = { ...retailFixture(role), products: [], variants: [], stocks: [] };
        await page.route(rpc + 'retail_bootstrap', route => route.fulfill({ headers, json: data }));
      }
      for (const path of ['/pulso', inventory]) {
        await page.goto(path);
        const content = path === '/pulso' ? page.getByRole('heading', { name: 'Tienda principal' })
          : empty ? page.getByText('Tu inventario empieza aquí') : product(page);
        await expect(content).toBeVisible();
        await expect(page.locator('.pf-shell.pl-light')).toHaveCount(light ? 1 : 0);
        for (const width of [320, 390, 430, 1440]) {
          await page.setViewportSize({ width, height: width === 320 ? 640 : 900 });
          await expect(content).toBeVisible();
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(1);
        }
      }
    });
  }
}

test('stock chart opens the same subset in Inventario and its controls stay linked', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/pulso');
  const stock = page.locator('[data-pane=stock]');
  await stock.locator('.pl-legend button').first().click();
  await expect(page).toHaveURL(inventory + '?estado=available');
  const summary = page.locator('.pi-summary');
  const wedge = summary.locator('.pl-wedge');
  const legend = summary.getByRole('button', { name: 'En stock', exact: true });
  await expect(legend).toHaveAttribute('aria-pressed', 'true');
  await expect(product(page)).toBeVisible();
  await summary.getByRole('button', { name: 'Todos' }).click();
  await legend.hover();
  await expect(wedge).toHaveClass(/selected/);
  await wedge.focus();
  await page.mouse.move(0, 0);
  await expect(legend).toHaveClass(/selected/);
  await wedge.press('Enter');
  await expect(page).toHaveURL(inventory + '?estado=available');
  await page.getByRole('button', { name: 'Vista de lista' }).click();
  const input = page.getByRole('searchbox', { name: /Buscar por marca/ });
  await input.fill('no-coincide');
  await expect(page.getByRole('heading', { name: 'No encontramos productos' })).toBeVisible();
  await page.getByRole('button', { name: 'Limpiar filtros' }).click();
  await expect(input).toHaveValue('');
  await expect(product(page)).toBeVisible();
  await page.getByRole('button', { name: 'Acciones de FIXTURE-001' }).click();
  await page.getByRole('button', { name: 'Ajustar FIXTURE-001' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const dock = page.getByRole('navigation', { name: 'Accesos rápidos' });
  await dock.getByRole('button', { name: 'Ventas', exact: true }).click();
  await expect(page).toHaveURL('/pulso/ventas');
  await expect(page.getByRole('heading', { name: 'Ventas', exact: true })).toBeVisible();
  await expect(dock.getByRole('button', { name: 'Ventas', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(page).toHaveURL(inventory);
  await expect(product(page)).toBeVisible();
});

test.describe('signed-out deep link', () => {
  test.use({ signedIn: false });
  test('signing in restores the requested inventory filter', async ({ page }) => {
    const path = inventory + '?estado=available';
    await page.goto(path);
    await page.getByRole('textbox', { name: 'Correo electrónico' }).fill('shell@example.test');
    await page.getByLabel('Contraseña', { exact: true }).fill('fixture-only-password');
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await expect(product(page)).toBeVisible();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('button', { name: 'En stock', exact: true, pressed: true })).toBeVisible();
  });
});

test('the same dock opens 3D categories and two-row pages without moving the document', async ({ page, role }) => {
  const data = retailFixture(role);
  const original = data.products[0]!;
  const phone = { ...original, id: original.id.slice(0, -1) + '8', model: 'Teléfono de prueba', category: 'phone' };
  data.products.push(phone);
  data.variants = Array.from({ length: 13 }, (_, i) => ({
    ...data.variants[0]!, id: original.id.slice(0, -3) + String(201 + i),
    product_id: i === 12 ? phone.id : original.id, sku: 'PRUEBA-' + (100 + i),
  }));
  data.stocks = data.variants.map(v => ({ ...data.stocks[0]!, variant_id: v.id }));
  await page.route(rpc + 'retail_bootstrap', route => route.fulfill({ headers, json: data }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/pulso');
  const dock = page.locator('.pl-dock');
  await expect(dock).toBeVisible();
  const node = await dock.elementHandle();
  const bounds = await dock.boundingBox();
  await dock.getByRole('button', { name: 'Inventario', exact: true }).click();
  const tile = page.getByRole('button', { name: 'Neveras', exact: true });
  await expect(tile).toBeVisible();
  await expect(tile.locator('img')).toHaveAttribute('src', '/assets/pulso/categories/refrigerator.webp');
  await expect(dock.locator('.pl-parcel')).toHaveAttribute('data-open', 'true');
  expect(await node!.evaluate(el => el.isConnected)).toBe(true);
  expect(await dock.boundingBox()).toEqual(bounds);
  await tile.click();
  await expect(page).toHaveURL(inventory + '?categoria=refrigerator');
  const items = page.locator('.pi-item');
  await expect(items).toHaveCount(12);
  const slide = page.locator('.pi-slide').first();
  await expect(slide.locator('.pi-item')).toHaveCount(8);
  expect(await slide.evaluate(el => new Set(Array.from(el.children).map(c => (c as HTMLElement).offsetTop)).size)).toBe(2);
  await page.getByRole('button', { name: 'Página siguiente' }).click();
  await expect(page.locator('.pi-pagination')).toContainText('Página 2 de 2');
  await expect(items.last()).toBeInViewport();
  await page.locator('.pi-track').press('ArrowLeft');
  await expect(page.locator('.pi-pagination')).toContainText('Página 1 de 2');
  await expect(items.first()).toBeInViewport();
  await page.reload();
  await expect(items).toHaveCount(12);
  for (const width of [1440, 1024, 430, 390, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 900 });
    await expect(page.locator('.pl-dock')).toBeInViewport({ ratio: .99 });
    await expect(page.locator('.pi-pagination')).toBeInViewport({ ratio: .99 });
    expect(await page.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight])).toEqual([0, 0]);
  }
  await page.getByRole('button', { name: 'Volver a categorías' }).click();
  await expect(tile).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escanear código', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Gestión y existencias' }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Agregar producto' })).toBeVisible();
});
