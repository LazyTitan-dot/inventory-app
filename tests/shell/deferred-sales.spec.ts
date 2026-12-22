import { test as accounting } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readFile as readText } from 'node:fs/promises';
import { test, expect, saleId, availableSaleId } from './adaptation-fixtures';
import { documentSchema, documentItemSchema, variantSchema, stockSchema } from '../../src/lib/contracts';
import { knownInventoryValue } from '../../src/lib/pricing';
import { reportAnalytics } from '../../src/lib/reports';
import { businessDate } from '../../src/lib/format';

for (const width of [390, 1440]) {
  test(`deferred cost keeps receipts unchanged and withholds profit until priced at ${width}px`, async ({
    page,
    featureData,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const doc = featureData.documents.find((d) => d.id === saleId)!;
    doc.created_at = new Date().toISOString();
    featureData.documents = featureData.documents.filter((d) => d.id !== availableSaleId);
    const item = featureData.document_items.find((i) => i.document_id === saleId)!;
    delete item.unit_cost;
    item.pending_cost_units = 1;
    Object.assign(featureData.variants[0]!, { pending_units: 0, unresolved_units: 1, cost: 0 });
    featureData.stocks[0]!.available = 0;
    await page.goto('/inventario');
    await page.getByPlaceholder(/Buscar por marca/).fill('Costo pendiente');
    await expect(
      page.locator('strong:visible').filter({ hasText: 'Costo pendiente (1)' }).first(),
    ).toBeVisible();
    await page.goto('/inventario?variante=' + featureData.variants[0]!.id);
    await page.getByRole('dialog').getByRole('button', { name: 'Editar ficha', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Editar producto' })).toContainText(
      'Completa el costo de la entrada',
    );
    const receipt = async () => {
      await page.goto('/ventas?documento=' + saleId);
      const dialog = page.getByRole('dialog', { name: 'VEN-PRUEBA-001' });
      await expect(dialog).toContainText('9,440.00');
      await expect(dialog).not.toContainText(/Costo pendiente|Beneficio bruto/);
      return dialog.innerText();
    };
    const issued = await receipt();
    await page.goto('/reportes');
    const kpis = page.getByRole('region', { name: 'Indicadores financieros' });
    const products = page.getByRole('region', { name: 'Rendimiento por producto' });
    await expect(kpis).toContainText('9,440.00');
    await expect(kpis).toContainText('Pendiente');
    await expect(products).toContainText('Costo pendiente');
    await expect(page.getByRole('region', { name: 'Rentabilidad' })).toContainText('No disponible');
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar resumen CSV' }).click();
    const csv = await readText(await (await download).path(), 'utf8');
    expect(csv).toContain('"8000","","","","1440","9440","Costo pendiente"');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
    delete item.pending_cost_units;
    item.unit_cost = 0;
    item.line_cost = 0;
    featureData.variants[0]!.unresolved_units = 0;
    await page.reload();
    await expect(products).not.toContainText('Costo pendiente');
    await expect(kpis).toContainText('100.00 %');
    await expect(page.getByRole('region', { name: 'Rentabilidad' })).toContainText('RD$0.00');
    item.unit_cost = 5000;
    item.line_cost = 5000;
    await page.reload();
    await expect(kpis).toContainText('3,000.00');
    await expect(kpis).toContainText('9,440.00');
    expect(await receipt()).toBe(issued);
  });
}

// Pass the optional, synthetic PostgREST snapshot emitted by the sibling Worker test runner.
// No service URLs, databases or accounts are needed to run the report side of this check.
const source = process.env.RC2_REPORT_FIXTURE;
if (source) {
  const data = JSON.parse(readFileSync(source, 'utf8'));
  for (const [name, total, cost, profit] of [
    ['zero', 100, 0, 100],
    ['pending', 224.2, null, null],
    ['reconciled', 224.2, 72.5, 117.5],
    ['mixed', 400, 90.02, 309.98],
    ['returned', 200, 44.3, 155.7],
  ] as const) {
    accounting('PostgREST invoice to Manager report · ' + name, () => {
      const documents = documentSchema.array().parse(data[name].documents);
      const document_items = documentItemSchema.array().parse(data[name].document_items);
      const dates = documents.map((d) => businessDate(new Date(d.created_at))).sort();
      const analytics = reportAnalytics({ documents, document_items }, dates[0]!, dates.at(-1)!);
      expect(analytics.report).toMatchObject({ cost, profit });
      expect(analytics.report.total).toBeCloseTo(total, 2);
      expect(analytics.rows[0]).toMatchObject({ cost, profit });
      expect(analytics.residual).toEqual(0);
      if (name === 'mixed') {
        const variant = variantSchema.parse(data.mixed.variant);
        const { available } = stockSchema.parse(data.mixed.stock);
        expect(variant.cost).toBe(37.51);
        expect(knownInventoryValue({ available, variant })).toBe(75.01);
      }
    });
  }
}
