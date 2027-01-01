import { test, expect } from './fixtures';

test('Pulso rail retains accessible navigation and search focus, including after reload', async ({ page }) => {
  await page.setViewportSize({width:1440, height:900});
  await page.goto('/');
  const rail = page.getByRole('navigation', {name:'Navegación principal'});
  const links = rail.getByRole('link');
  const names = await links.allTextContents();
  const collapse = page.getByRole('button', {name:'Contraer navegación'});
  await collapse.press('Enter');
  const expand = page.getByRole('button', {name:'Expandir navegación'});
  await expect(expand).toHaveAttribute('aria-expanded','false');
  await page.reload();
  await expect(expand).toBeVisible();
  expect(await links.allTextContents()).toEqual(names);
  await rail.getByRole('link', {name:'Clientes', exact:true}).press('Enter');
  await expect(page.getByRole('heading', {name:'Clientes', exact:true})).toBeVisible();
  await expand.press('Enter');
  await expect(collapse).toHaveAttribute('aria-expanded','true');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog').getByRole('combobox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(collapse).toBeFocused();
});

test('Pulso on a small phone keeps settings actions reachable and honors reduced motion', async ({ page }) => {
  await page.setViewportSize({width:320, height:640});
  await page.emulateMedia({reducedMotion:'reduce', colorScheme:'dark'});
  await page.goto('/configuracion');
  const more = page.getByRole('button', {name:'Más secciones'});
  await expect(more).toHaveAttribute('aria-description','Sección actual: Configuración');
  for (const label of ['Descartar cambios y cargar vista actual', 'Guardar configuración']) {
    const action = page.getByRole('button', { name: label, exact:true });
    await action.scrollIntoViewIfNeeded();
    const box = (await action.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(320);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole('link', {name:'Inicio · S-Mart Living'}).click();
  await expect(page.getByRole('heading',{ name:'Resumen', exact:true })).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().filter(animation =>
    animation instanceof CSSAnimation && animation.animationName.startsWith('pulso-')
  ).length)).toBe(0);
});

const ordersRpc = 'https://phase5-fixture.supabase.co/rest/v1/rpc/storefront_list_orders_v1';

test.describe('Pulso 14.6 access', () => {
  test.use({ role: 'viewer' });

  test('a viewer opening the preview URL stays on the classic dashboard without reading orders', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', request => {
      if (request.url() === ordersRpc || new URL(request.url()).pathname.startsWith('/assets/pulso/')) {
        requests.push(request.url());
      }
    });
    await page.goto('/?panel=pulso');
    await expect(page.locator('.sl-dashboard-v1')).toBeVisible();
    await expect(page.locator('[data-pulso], a[href*="panel=pulso"]')).toHaveCount(0);
    expect(requests).toEqual([]);
  });
});

test('admin can explore inventory, orders and analytics via the separate Pulso URL and return to classic', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route(ordersRpc, route => route.fulfill({
    headers: { 'access-control-allow-origin': '*' },
    json: [{
      id: 'da01cf70-1bb7-4c7f-82ea-4123456789ab', status: 'pending', created_at: '2026-11-11T12:00:00Z',
      customer_name: 'Cliente de prueba', total_minor: 944000,
      items: [{ variant_id: '10000000-0000-4000-8000-000000000003', label: 'Nevera blanca', quantity: 1, price_minor: 944000 }],
    }],
  }));
  await page.goto('/');
  await expect(page.locator('.sl-dashboard-v1')).toBeVisible();
  await page.goto('/?panel=pulso');
  const tabs = page.getByRole('navigation', { name: 'Vistas de Pulso' });
  await expect(tabs.getByRole('button', { name: 'Tienda', pressed: true })).toBeVisible();
  await page.getByRole('button', { name: 'Explorar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /Todos los productos/ }).click();
  await dialog.getByRole('button', { name: /FIXTURE-001/ }).click();
  await expect(dialog).toContainText('Nevera de prueba');
  await expect(dialog).toContainText('3 disponibles · 0 reservadas');
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();

  await page.getByRole('button', { name: /Cliente de prueba.*Pendiente/ }).click();
  await expect(tabs.getByRole('button', { name: 'Operaciones', pressed: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Detalle de la operación' })).toContainText('Nevera blanca');
  await tabs.getByRole('button', { name: 'Inteligencia' }).click();
  await expect(page.getByRole('heading', { name: 'Más vendidos' })).toBeVisible();
  await page.getByRole('link', { name: 'Volver al resumen clásico' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('.sl-dashboard-v1')).toBeVisible();
  await expect(page.locator('[data-pulso]')).toHaveCount(0);
});

test.describe('Pulso 14.6 sounds', () => {
  test.use({ hasTouch: true });

  for (const width of [390, 1440]) {
    test('original stereo activation, contextual buttons and silent mute at ' + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.route(ordersRpc, route => route.fulfill({
        headers: { 'access-control-allow-origin': '*' }, json: [],
      }));
      await page.addInitScript(() => {
        const frames: number[] = [];
        Object.assign(window, { pulsoFrames: frames });
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          const b = this.buffer;
          if (b) frames.push(b.sampleRate === 32000 && b.numberOfChannels === 2 ? b.length : -1);
          return start.apply(this, args);
        };
      });
      const frames = () => page.evaluate(() => (window as Window & { pulsoFrames?: number[] }).pulsoFrames);
      const press = async (label: string) => {
        const button = page.getByRole('button', { name: label, exact: true });
        if (width === 390) await button.tap();
        else await button.click();
      };
      await page.goto('/?panel=pulso');
      await press('Tienda');
      expect(await frames()).toEqual([]);
      await press('Activar sonido');
      await expect(page.getByRole('button', { name: 'Silenciar', pressed: true })).toBeVisible();
      // 14.6 arrival = 1.86 s + 0.29 s of reflections. No generic click underneath.
      expect(await frames()).toEqual([68800]);
      await press('Explorar');
      await press('Cerrar');
      await press('Operaciones');
      await press('Inteligencia');
      await press('Tienda');
      const sequence = [68800, 7680, 12960, 40000, 45121, 26881];
      expect(await frames()).toEqual(sequence);
      await press('Silenciar');
      await press('Operaciones');
      expect(await frames()).toEqual(sequence);
      await press('Activar sonido');
      expect(await frames()).toEqual([...sequence, 68800]);
    });
  }
});
