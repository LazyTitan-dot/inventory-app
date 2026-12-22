import { test, expect, retailFixture } from './fixtures';

test.use({ role: 'owner' });
for (const width of [320, 390, 430, 1440]) {
  test(`pending receipts use a partial valuation and searchable unit count at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const data = retailFixture('owner');
    data.variants[0]!.pending_units = 2;
    await page.route('**/rest/v1/rpc/retail_bootstrap', route => {
      if (route.request().method() === 'OPTIONS') return route.fallback();
      return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: data });
    });
    await page.goto('/inventario');
    await page.getByPlaceholder(/Buscar por marca/).fill('Costo pendiente');
    await expect(page.locator('strong:visible').filter({hasText:'Costo pendiente (2)'}).first()).toBeVisible();
    await page.locator('.catalog-financial-disclosure summary').click();
    const totals = page.locator('.catalog-financials');
    await expect(totals).toContainText('Valor parcial');
    await expect(totals).toContainText('5,000');
    await expect(totals).not.toContainText('15,000');
    await expect(totals).toContainText('Solo unidades con costo confirmado');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
  });
}

test('inventory and reports preserve the same cent remainder for a mixed pool', async ({page}) => {
  const data = retailFixture('owner');
  Object.assign(data.variants[0]!, {cost: 37.51, cost_remainder: -0.01, pending_units: 1, unresolved_units: 1});
  await page.route('**/rest/v1/rpc/retail_bootstrap', route => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    return route.fulfill({headers: {'access-control-allow-origin': '*'}, json:data});
  });
  await page.goto('/inventario');
  await page.locator('.catalog-financial-disclosure summary').click();
  await expect(page.locator('.catalog-financials')).toContainText('75.01');
  await page.goto('/reportes');
  await expect(page.getByRole('region', {name:'Inventario actual'})).toContainText('75.01');
});
