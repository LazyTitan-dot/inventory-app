import { expect, test } from './adaptation-fixtures';

for (const width of [320, 390, 430, 1440]) {
  for (const theme of ['light', 'dark'] as const) {
    test(`Nueva venta keeps the ticket while filtering the catalogue at ${width}px in ${theme}`, async ({ page, featureData }) => {
      const productId = '10000000-0000-4000-8000-000000000019';
      featureData.products.push({
        ...featureData.products[0]!, id: productId, model: 'Televisor de prueba', category: 'tv',
      });
      featureData.variants.push({
        ...featureData.variants[0]!, product_id: productId, id: '10000000-0000-4000-8000-000000000020',
        sku: 'FIXTURE-002-TELEVISOR-CON-REFERENCIA-MUY-LARGA-0123456789', barcode: 'TEST0002',
      });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
      await page.goto('/ventas');

      const catalog = page.getByRole('region', { name: 'Catálogo de variantes' });
      const category = catalog.getByRole('combobox', { name: 'Categoría', exact: true });
      const products = catalog.locator('.commerce-product');
      const search = catalog.getByRole('textbox', { name: 'Buscar productos para agregar' });
      await expect(category).toBeVisible();
      if (width <= 800) {
        await expect(search).not.toBeFocused();
        await expect(page.locator('.commerce-mobile-checkout')).toHaveCount(0);
        await page.getByRole('button', { name: 'Ver pedido', exact: true }).click();
        const emptyTicket = page.getByRole('dialog', { name: 'Pedido y cobro' });
        await expect(emptyTicket).toContainText('Agrega productos para comenzar.');
        await emptyTicket.getByRole('button', { name: 'Seguir agregando' }).click();
      }
      await expect(category).toHaveValue('all');
      await expect(category.locator('option:checked')).toHaveText('Todas las categorías');
      await expect(catalog.locator('.commerce-category-row, button.commerce-category')).toHaveCount(0);
      await expect(products).toHaveCount(2);
      await expect(catalog.getByRole('button', { name: 'Escanear código de barras' })).toBeVisible();
      expect(await catalog.evaluate(el => [el, ...el.querySelectorAll('.commerce-product-grid, .commerce-product')]
        .every(node => node.scrollWidth <= node.clientWidth + 1))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);

      await category.selectOption('refrigerator');
      await expect(products).toHaveCount(1);
      await expect(products).toContainText('Nevera de prueba');
      await search.fill('Televisor');
      await expect(catalog.getByText('No encontramos variantes')).toBeVisible();
      await catalog.getByRole('button', { name: 'Limpiar búsqueda' }).click();
      await expect(search).toHaveValue('');
      await expect(category).toHaveValue('refrigerator');
      await products.click();
      await category.selectOption('tv');
      await expect(products).toHaveCount(1);
      await expect(products).toContainText('Televisor de prueba');
      await category.press('Home');
      await expect(category).toHaveValue('all');
      await expect(products).toHaveCount(2);

      if (width <= 800) {
        const dock = page.locator('.commerce-mobile-checkout');
        await expect(dock).toContainText('9,440.00');
        await dock.getByRole('button', { name: 'Ver pedido', exact: true }).click();
      }
      const ticket = width <= 800
        ? page.getByRole('dialog', { name: 'Pedido y cobro' })
        : page.getByRole('region', { name: 'Documento actual' });
      await expect(ticket.getByRole('spinbutton', { name: 'Cantidad de Nevera de prueba Blanco' })).toHaveValue('1');
      await expect(ticket.locator('.commerce-grand-total')).toContainText('9,440.00');
      expect(await ticket.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    });
  }
}
