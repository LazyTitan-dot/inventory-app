import { readFile } from 'node:fs/promises';
import { test, expect, purchaseId } from './adaptation-fixtures';

const orderUrl = '/compras?documento=' + purchaseId;
const filename = 'Orden-COM-PRUEBA-001.pdf';

for (const device of [
  { name: 'iPhone', width: 320, sharing: true,
    ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1' },
  { name: 'Android', width: 390, sharing: false,
    ua: 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' },
]) {
  test.describe('Orden de compra · ' + device.name, () => {
    test.use({ viewport: { width: device.width, height: 844 }, hasTouch: true, isMobile: true,
      userAgent: device.ua, colorScheme: device.sharing ? 'dark' : 'light' });

    test('Imprimir prepares a real PDF with purchase data before sharing or saving', async ({ page, featureData }, testInfo) => {
      const order = featureData.documents.find(doc => doc.id === purchaseId)!;
      const item = featureData.document_items.find(line => line.document_id === purchaseId)!;
      item.unit_price = item.unit_cost = order.subtotal / item.quantity;
      item.product_snapshot.sku = 'APPLE-IPHONE-18-PRO-256-GB-' + 'A'.repeat(32);
      if (device.sharing) {
        order.status = 'cancelled';
        order.status_reason = 'Proveedor sin existencias';
        item.received_quantity = 0;
      } else {
        item.damaged_quantity = 1;
      }
      await page.addInitScript(sharing => {
        const root = () => document.documentElement.dataset;
        window.print = () => { root().printCalled = 'yes'; };
        Object.defineProperty(navigator, 'canShare', { configurable: true, value: (data: ShareData) =>
          sharing && data.files?.[0]?.type === 'application/pdf' });
        Object.defineProperty(navigator, 'share', { configurable: true, value: sharing
          ? async (data: ShareData) => { root().shared = data.files?.[0]?.name; }
          : undefined });
        // The PDF embeds JPEG pages. Record the actual drawn text, retaining the real renderer.
        const draw = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (text, x, y, maxWidth) {
          root().drawn = (root().drawn ?? '') + ' ' + text;
          draw.call(this, text, x, y, maxWidth);
        };
      }, device.sharing);
      await page.goto(orderUrl);
      const dialog = page.getByRole('dialog', { name: order.number, exact: true });
      const article = dialog.locator('.retail-print');
      const logo = article.locator('img[src="/brand/official-v1-sidebar-transparent.png"]');
      await expect(logo).toBeVisible();
      expect(await logo.evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        const ctx = document.createElement('canvas').getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(1, 1, 1, 1).data[3];
      })).toBe(0);
      await expect(article).toContainText(device.sharing ? order.status_reason! : '1 en cuarentena');
      await dialog.getByRole('button', { name: 'Imprimir', exact: true }).tap();
      await expect(dialog.getByText('PDF preparado', { exact: true })).toBeVisible();
      const html = page.locator('html');
      await expect(html).not.toHaveAttribute('data-print-called', 'yes');
      await expect(html).not.toHaveAttribute('data-shared', /./);
      const drawn = (await html.getAttribute('data-drawn'))!.replace(/\s+/g, ' ');
      expect(drawn).toMatch(/orden de compra/i);
      expect(drawn).toMatch(/Proveedor de prueba/i);
      expect(drawn).toContain('9,440.00');
      expect(drawn).toContain('1,440.00');
      expect(drawn).toContain('8,000.00');
      expect(drawn).toContain('1,600.00'); // Distinguish unit cost from receipt counts and subtotal.
      expect(drawn).toMatch(device.sharing ? /Proveedor sin existencias/i : /cuarentena/i);
      for (const node of [dialog, article, article.locator('.table-wrap')]) {
        expect(await node.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      }
      await dialog.getByRole('button', { name: 'Compartir / imprimir PDF' }).tap();
      if (device.sharing) {
        await expect(html).toHaveAttribute('data-shared', filename);
      } else {
        await expect(dialog.getByRole('alert')).toContainText(/compartir/i);
      }
      const open = dialog.getByRole('link', { name: 'Abrir PDF' });
      await expect(open).toBeVisible();
      await expect(open).toHaveAttribute('href', /^blob:/);
      const download = page.waitForEvent('download');
      await dialog.getByRole('link', { name: 'Guardar PDF' }).tap();
      const saved = await download;
      expect(saved.suggestedFilename()).toBe(filename);
      const body = await readFile(await saved.path());
      const pdf = body.toString('latin1');
      expect(pdf.startsWith('%PDF-')).toBe(true);
      expect(pdf).toContain('/Subtype /Image');
      expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
      await testInfo.attach('orden-' + device.name, { body, contentType: 'application/pdf' });
    });
  });
}

test('Desktop print keeps the order, receiving, status and tax details on one sheet', async ({ page, featureData }, testInfo) => {
  const order = featureData.documents.find(doc => doc.id === purchaseId)!;
  order.status = 'cancelled';
  order.status_reason = 'Sin disponibilidad';
  featureData.document_items.find(item => item.document_id === purchaseId)!.received_quantity = 0;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(orderUrl);
  await page.evaluate(() => { window.print = () => { document.documentElement.dataset.printCalled = 'yes'; }; });
  const detail = page.locator('.purchase-detail-v1');
  await detail.getByRole('button', { name: 'Imprimir', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-print-called', 'yes');
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  const article = detail.locator('.retail-print');
  await expect(article.locator('.commerce-document-heading')).toBeVisible();
  await expect(article.locator('img[src="/brand/official-v1-sidebar-transparent.png"]')).toBeVisible();
  // Dark-mode screen colors must not carry onto white paper.
  for (const selector of ['.commerce-document-notes', '.commerce-document-heading p']) {
    await expect(article.locator(selector)).toHaveCSS('color', 'rgb(64, 88, 115)');
  }
  const printed = await article.innerText();
  for (const value of ['Orden de compra', order.number, order.status_reason, 'Proveedor de prueba',
    'Recibido', 'Costo unitario', '1,440.00', '9,440.00']) {
    expect(printed.toLowerCase().replace(/\s+/g, ' ')).toContain(value.toLowerCase());
  }
  await expect(detail.locator('.commerce-document-actions')).not.toBeVisible();
  for (const format of ['A4', 'Letter'] as const) {
    const body = await page.pdf({ format, printBackground: true });
    expect(body.toString('latin1').match(/\/Type\s*\/Page\b/g), format).toHaveLength(1);
    await testInfo.attach('orden-' + format, { body, contentType: 'application/pdf' });
  }
});

for (const width of [320, 1440]) {
  test('Nueva orden filters with a single keyboard-accessible category list at ' + width, async ({ page, featureData }) => {
    const productId = '10000000-0000-4000-8000-000000000019';
    featureData.products.push({ ...featureData.products[0]!, id: productId, model: 'Televisor de prueba', category: 'tv' });
    featureData.variants.push({ ...featureData.variants[0]!, product_id: productId,
      id: '10000000-0000-4000-8000-000000000020', sku: 'FIXTURE-002', barcode: 'TEST0002' });
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/compras?nuevo=1');
    const dialog = page.getByRole('dialog', { name: 'Nueva orden', exact: true });
    const category = dialog.getByRole('combobox', { name: /categoría/i });
    const products = dialog.locator('.commerce-product');
    await expect(category).toBeVisible();
    await expect(category).toHaveValue('all');
    await expect(category.locator('option')).toHaveCount(3);
    await expect(dialog.locator('button.commerce-category')).toHaveCount(0);
    await expect(products).toHaveCount(2);
    await category.focus();
    await category.press('End');
    await expect(category).toHaveValue('tv');
    await expect(products).toHaveCount(1);
    await expect(products).toContainText('Televisor de prueba');
    await category.press('Home');
    await expect(products).toHaveCount(2);
    await expect(dialog.getByRole('button', { name: 'Escanear código de barras' })).toBeVisible();
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });
}
