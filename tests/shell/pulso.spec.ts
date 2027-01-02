import { test, expect } from './fixtures';

test('Pulso rail retains accessible navigation and search focus, including after reload', async ({ page }) => {
  await page.setViewportSize({width:1440, height:900});
  await page.goto('/?panel=classic');
  const rail = page.getByRole('navigation', {name:'Navegación principal'});
  const links = rail.getByRole('link');
  await expect(links.first()).toBeVisible();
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
  await page.goto('/?panel=classic');
  await expect(page.locator('.sl-dashboard-v1')).toBeVisible();
  await page.goto('/?panel=pulso');
  const tabs = page.getByRole('navigation', { name: 'Vistas de Pulso' });
  await expect(tabs.getByRole('button', { name: 'Tienda', pressed: true })).toBeVisible();
  await page.getByRole('button', { name: 'Más', exact: true }).click();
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
  await expect(page).toHaveURL('/?panel=classic');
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
      await page.goto(width === 390 ? '/pulso' : '/?panel=pulso');
      await expect(page.getByRole('button', { name: 'Silenciar', pressed: true })).toBeVisible();
      expect(await frames()).toEqual([]);
      await press('Tienda');
      expect(await frames()).toEqual([26881]);
      await press('Silenciar');
      await press('Activar sonido');
      await expect(page.getByRole('button', { name: 'Silenciar', pressed: true })).toBeVisible();
      // 14.6 arrival = 1.86 s + 0.29 s of reflections. No generic click underneath.
      expect(await frames()).toEqual([26881, 68800]);
      await press('Explorar');
      await press('Ver en RA');
      await press('Cerrar');
      await press('Operaciones');
      await press('Inteligencia');
      await press('Tienda');
      const sequence = [26881, 68800, 7680, 26881, 12960, 40000, 45121, 26881];
      expect(await frames()).toEqual(sequence);
      await press('Silenciar');
      await press('Operaciones');
      expect(await frames()).toEqual(sequence);
      await page.reload();
      await expect(page.getByRole('button', { name: 'Activar sonido', pressed: false })).toBeVisible();
      await press('Tienda');
      expect(await frames()).toEqual([]);
      await press('Activar sonido');
      expect(await frames()).toEqual([68800]);
    });
  }
});

test('Explorar is a four-action disclosure, and inventory hover works in both directions', async ({ page }) => {
  await page.setViewportSize({width:1440,height:900});
  await page.route(ordersRpc, route => route.fulfill({headers:{'access-control-allow-origin':'*'},json:[]}));
  await page.goto('/?panel=pulso');
  const toggle = page.getByRole('button',{ name:'Explorar',exact:true });
  await toggle.click();
  const menu = page.locator('.pl-explore-menu');
  await expect(menu.getByRole('button')).toHaveText(['Recorrer tienda','Ver en RA','Pantalla completa','Visita guiada']);
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(toggle).toBeFocused();
  const stock = page.locator('.pl-stocks');
  const label = stock.locator('.pl-legend button').first();
  const segment = stock.locator('.pl-wedge').first();
  await label.hover();
  await expect(segment).toHaveClass(/selected/);
  await toggle.hover();
  await expect(segment).not.toHaveClass(/selected/);
  const box = await stock.locator('.pl-ring svg').first().boundingBox();
  await page.mouse.move(box!.x+box!.width*.89,box!.y+box!.height*.44);
  await expect(label).toHaveClass(/selected/);
  await toggle.hover();
  await expect(label).not.toHaveClass(/selected/);
  await label.focus();
  await expect(segment).toHaveClass(/selected/);
  await segment.focus();
  await expect(label).toHaveClass(/selected/);
});

test('Operaciones keeps its map and filters in place between empty results and a long history', async ({ page }) => {
  test.setTimeout(150000);
  const orders = Array.from({ length: 22 }, (_, i) => ({
    id: `${String(i + 1).padStart(8, '0')}-cb69-49d9-a747-cb027af86776`,
    status: 'cancelled', created_at: new Date(Date.UTC(2026, 11, 22 - i)).toISOString(),
    customer_name: `Cliente de prueba ${i + 1}`, total_minor: 10000, items: [],
  }));
  await page.route(ordersRpc, route => route.fulfill({
    headers: { 'access-control-allow-origin': '*' }, json: orders,
  }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1880, height: 970 });
  await page.goto('/pulso');
  await page.getByRole('button', { name: 'Operaciones', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ver historial (22)' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const filters = page.getByRole('group', { name: 'Filtrar operaciones' });
  const layout = () => page.locator('.po-map').evaluate(map => {
    const { x, y, width, height } = map.getBoundingClientRect();
    const bar = map.querySelector('.po-filter')!.getBoundingClientRect();
    const buttons = Array.from(map.querySelectorAll('.po-filter button'), el => el.getBoundingClientRect().x);
    return { x, y, width, height, filterX: bar.x, filterY: bar.y, buttons, scrollY: window.scrollY };
  });
  for (const width of [1880, 390]) {
    if (width === 390) await page.setViewportSize({ width, height: 844 });
    const before = await layout();
    for (const name of ['Pendientes', 'Reservados', 'En ruta', 'Historial', 'Activos']) {
      const button = filters.getByRole('button', { name, exact: true });
      await expect(button).toBeInViewport({ ratio: 0.99 });
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      if (width === 1880) {
        expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(970);
      }
      if (name === 'Historial' && width === 1880) {
        const rows = page.locator('.po-rows button');
        await expect(rows).toHaveCount(orders.length);
        await rows.last().click();
        await expect(page.locator('.po-detail')).toContainText('Cliente de prueba 22');
      }
      expect(await layout(), `${name} at ${width}px`).toEqual(before);
    }
  }
});

for (const width of [390,1440]) {
  test('Pulso estimates an address from another pin for the same building, with an adjustable store at '+width,async({page})=>{
    await page.setViewportSize({width,height:860});
    await page.emulateMedia({reducedMotion:'reduce'});
    const sample = {customer_name:'Prueba',total_minor:10000,items:[]};
    await page.route(ordersRpc, route => route.fulfill({headers:{'access-control-allow-origin':'*'},json:[
      {...sample,id:'a7200985-cb69-49d9-a747-cb027af86776',status:'pending',created_at:'2026-11-21T12:00:00Z',
        address:'Entrega en Santo Domingo: Jardines Verdes #15, Edificio Los Tres Arcos APT 20, Julieta Morales, Santo Domingo, Distrito Nacional'},
      {...sample,id:'cd6aeb18-1d47-4b73-841a-b96c6641259f',status:'cancelled',created_at:'2026-10-01T12:00:00Z',
        address:'Calle Jardines Verdes 15, Apto 7 Los Tres Arcos Otro Sector, Santo Domingo de Guzmán, Distrito Nacional\nUbicación de entrega: 18.473, -69.948'},
    ]}));
    const button = (name:string) => page.getByRole('button',{ name,exact:true });
    await page.goto('/?panel=pulso');
    await button('Operaciones').click();
    const hud = page.locator('.po-hud');
    const store = hud.locator('.po-store');
    await expect(store).toBeVisible({timeout:30000});
    await expect(hud).toHaveAttribute('data-path','streets');
    const tag = hud.locator('button[aria-pressed=true]');
    await expect(tag).toBeVisible();
    await expect(tag).toContainText('Julieta Morales');
    await expect(page.locator('.po-address')).toContainText('Ubicación estimada');
    await expect(page.locator('.po-located')).toHaveText('1 de 1 en mapa');
    const canvas = await page.locator('.po-canvas').elementHandle();
    await button('Silenciar').click();
    await button('Activar sonido').click();
    await expect(tag).toBeVisible();
    expect(await canvas!.evaluate(el => el.isConnected)).toBe(true);
    await store.click();
    await expect(page.locator('.po-store-card')).toContainText('Viriato Fiallo 18');
    await button('Ajustar ubicación').click();
    await expect(page.locator('.po-adjust')).toBeVisible();
    await page.locator('.po-canvas').press('ArrowRight');
    await button('Fijar aquí').click();
    await expect(page.locator('.po-store-card')).toContainText('Pin ajustado en este dispositivo');
    await button('Restablecer').click();
    await button('Cerrar').click();
    await button('Ajustar punto').click();
    await button('Cancelar').click();
    await expect(page.locator('.po-address')).toContainText('Ubicación estimada');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
  });
}
