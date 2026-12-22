import { describe, expect, it } from 'vitest';
import type { DocumentItem, RetailDocument } from './contracts';
import { businessDate, matches, money } from './format';
import { reportForPeriod, stockOverview, reportAnalytics, grossMargin, reportPeriod } from './reports';

const createdAt = '2026-09-24T15:00:00Z';
function document(id: string, patch: Partial<RetailDocument> = {}): RetailDocument {
  return {
    id,
    number: `VTA-${id}`,
    type: 'sale',
    status: 'completed',
    contact_id: null,
    contact_snapshot: {},
    subtotal: 1000,
    discount: 100,
    tax_rate: 18,
    tax: 162,
    total: 1062,
    currency: 'DOP',
    payment_method: 'cash',
    tendered: 1100,
    change_amount: 38,
    notes: '',
    parent_id: null,
    promotion_id: null,
    expires_at: null,
    created_by: null,
    created_at: createdAt,
    updated_at: createdAt,
    ...patch,
  };
}
function item(id: string, documentId: string, patch: Partial<DocumentItem> = {}): DocumentItem {
  return {
    id,
    document_id: documentId,
    variant_id: 'variant',
    product_snapshot: {
      category: 'tv',
      brand: 'Marca',
      model: 'Modelo',
      name: 'Estándar',
      sku: 'SKU',
      barcode: null,
      warranty_months: 12,
    },
    quantity: 2,
    received_quantity: 0,
    returned_quantity: 0,
    unit_price: 500,
    unit_cost: 300,
    discount: 100,
    tax: 162,
    line_total: 1062,
    parent_item_id: null,
    ...patch,
  };
}
describe('reportes de operación', () => {
  it('resta las devoluciones en su fecha y concilia ingresos, impuestos, categoría y cobros', () => {
    const data = {
      documents: [
        document('sale'),
        document('return', {
          type: 'return',
          subtotal: 500,
          discount: 50,
          tax: 81,
          total: 531,
          parent_id: 'sale',
        }),
      ],
      document_items: [
        item('sale-item', 'sale'),
        item('return-item', 'return', {
          quantity: 1,
          discount: 50,
          tax: 81,
          line_total: 531,
          parent_item_id: 'sale-item',
        }),
      ],
    };
    const report = reportForPeriod(data, '2026-09-24', '2026-09-24');
    expect(report.total).toBe(531);
    expect(report.tax).toBe(81);
    expect(report.netRevenue).toBe(450);
    expect(report.cost).toBe(300);
    expect(report.profit).toBe(150);
    expect(report.categories).toEqual([['tv', 450]]);
    expect(report.payments).toEqual([['cash', 531]]);
  });
  it('excluye anulaciones, cotizaciones, pendientes legadas y ventas de otro día', () => {
    const docs = [
      document('void', { status: 'voided' }),
      document('quote', { type: 'quote', status: 'open' }),
      document('pending', { status: 'legacy_pending' }),
      document('other', { created_at: '2026-09-24T03:59:59Z' }),
    ];
    expect(
      reportForPeriod({ documents: docs, document_items: [] }, '2026-09-24', '2026-09-24').included,
    ).toHaveLength(0);
  });
  it('puede mostrar reembolsos de ventas anteriores sin inventar ingresos del período', () => {
    const report = reportForPeriod(
      {
        documents: [
          document('sale', { created_at: '2026-09-01T15:00:00Z' }),
          document('return', { type: 'return' }),
        ],
        document_items: [],
      },
      '2026-09-24',
      '2026-09-24',
    );
    expect(report.total).toBe(-1062);
    expect(report.sales).toHaveLength(0);
    expect(report.refunds).toHaveLength(1);
  });
  it('descuenta solo lo pendiente de órdenes confirmadas al sugerir una reposición', () => {
    const result = stockOverview({
      products: [
        {
          id: 'product',
          brand: 'Marca',
          model: 'Modelo',
          category: 'tv',
          description: '',
          warranty_months: 12,
          images: [],
          active: true,
          created_at: createdAt,
          updated_at: createdAt,
        },
      ],
      variants: [
        {
          id: 'variant',
          product_id: 'product',
          name: 'Estándar',
          sku: 'SKU',
          barcode: null,
          price: 500,
          cost: 300,
          min_stock: 3,
          reorder_target: 10,
          active: true,
          created_at: createdAt,
          updated_at: createdAt,
        },
      ],
      stocks: [{ variant_id: 'variant', available: 2, quarantine: 5, updated_at: createdAt }],
      documents: [
        document('open', { type: 'purchase', status: 'partial' }),
        document('cancelled', { type: 'purchase', status: 'cancelled' }),
        document('draft', { type: 'purchase', status: 'draft' }),
      ],
      document_items: [
        item('a', 'open', { quantity: 6, received_quantity: 2 }),
        item('b', 'cancelled', { quantity: 100 }),
        item('c', 'draft', { quantity: 100 }),
      ],
    });
    expect(result[0]?.incoming).toBe(4);
    expect(result[0]?.suggested).toBe(4);
  });
});
describe('presentación dominicana', () => {
  it('usa el día comercial de RD a ambos lados de la medianoche UTC', () => {
    expect(businessDate(new Date('2026-09-24T03:59:59Z'))).toBe('2026-09-23');
    expect(businessDate(new Date('2026-09-24T04:00:00Z'))).toBe('2026-09-24');
  });
  it('busca sin distinguir tildes y marca explícitamente los pesos dominicanos', () => {
    expect(matches('refrigeracion', 'Refrigeración')).toBe(true);
    expect(money(1250.5)).toContain('RD$');
    expect(money(1250.5)).toContain('1,250.50');
  });
});

describe('Reportes V1 analytics reconciliation',()=>{
 it('reconciles trend and products including prior-period returns, negative totals and historical items',()=>{
  const data={documents:[document('sale'),document('return',{type:'return',created_at:'2026-09-25T02:00:00Z',subtotal:500,discount:50,tax:81,total:531,parent_id:'sale'}),document('other',{created_at:'2026-09-25T04:00:00Z'})],document_items:[item('sale-item','sale',{variant_id:null}),item('return-item','return',{variant_id:null,parent_item_id:'sale-item',quantity:1,tax:81,line_total:531})]};
  const a=reportAnalytics(data,'2026-09-24','2026-09-24');
  expect(a.report.netRevenue).toBe(450);expect(a.rows).toHaveLength(1);expect(a.rows[0]?.revenue).toBe(450);expect(a.rows[0]?.profit).toBe(150);expect(a.trend[0]?.amount).toBe(450);expect(a.residual).toBe(0);
  const refund=reportAnalytics(data,'2026-09-25','2026-09-25');expect(refund.missingLines).toBe(1);expect(refund.residual).toBe(900);
 });
 it('warns on absent cost and keeps zero/negative margin undefined',()=>{
  const a=reportAnalytics({documents:[document('sale')],document_items:[item('line','sale',{unit_cost:undefined})]},'2026-09-24','2026-09-24');
  expect(a.incompleteCost).toBe(1);expect(a.rows[0]?.incomplete).toBe(true);expect(grossMargin(0,0)).toBeNull();expect(grossMargin(-1,-1)).toBeNull();expect(grossMargin(100,-5)).toBe(-5);
 });
 it('uses date presets and weekly/monthly grouping without losing totals',()=>{
  expect(reportPeriod('2026-01-03','previous')).toEqual({from:'2025-12-01',to:'2025-12-31'});
  expect(reportPeriod('2026-01-03','7')).toEqual({from:'2025-12-28',to:'2026-01-03'});
  const data={documents:[document('sale')],document_items:[item('line','sale')]};
  for(const from of ['2026-08-01','2025-01-01']){const a=reportAnalytics(data,from,'2026-09-30');expect(a.trend.reduce((s,p)=>s+p.amount,0)).toBe(a.report.netRevenue);}
 });
});

describe('Ventas con costo diferido', () => {
  const day = '2026-09-24';
  const analyze = (patch: Partial<DocumentItem>) => reportAnalytics({
    documents: [document('sale')],
    document_items: [item('line', 'sale', patch)],
  }, day, day);

  it('distingue una adquisición gratuita de una entrada pendiente aunque el costo almacenado sea cero', () => {
    const free = analyze({unit_cost: 0});
    expect(free.incompleteCost).toBe(0);
    expect(free.report).toMatchObject({cost: 0, profit: 900, total: 1062, tax: 162});
    expect(grossMargin(free.report.netRevenue, free.report.profit)).toBe(100);
    const pending = analyze({unit_cost: 0, pending_cost_units: 2});
    expect(pending.report).toMatchObject({cost: null, profit: null, total: 1062, tax: 162});
    expect(pending.rows[0]).toMatchObject({cost: null, profit: null, revenue: 900, incomplete: true});
    expect(grossMargin(pending.report.netRevenue, pending.report.profit)).toBeNull();
  });

  it('aplica el costo exacto de la línea mixta en vez del promedio redondeado', () => {
    const priced = analyze({quantity: 3, unit_cost: 20, line_cost: 60.01});
    expect(priced.report).toMatchObject({cost: 60.01, profit: 839.99, total: 1062});
    expect(priced.rows[0]).toMatchObject({cost: 60.01, profit: 839.99, incomplete: false});
  });

  it('recalcula venta y devolución en sus períodos originales tras conciliar y excluye la anulación', () => {
    const later = '2026-10-03';
    const data = {
      documents: [document('sale'), document('void', {status: 'voided'}),
        document('refund', {type: 'return', created_at: later+'T12:00:00Z', tax: 81, total: 531})],
      document_items: [item('line','sale',{pending_cost_units: 1, unit_cost: undefined}),
        item('cancel','void',{pending_cost_units: 1}),
        item('ref','refund',{quantity: 1, parent_item_id: 'line', line_total: 531, tax: 81,
          pending_cost_units: 1, unit_cost: undefined})],
    };
    expect(reportForPeriod(data, day, day).profit).toBeNull();
    expect(reportForPeriod(data, later, later).profit).toBeNull();
    Object.assign(data.document_items[0]!, {pending_cost_units: 0, line_cost: 110});
    Object.assign(data.document_items[2]!, {pending_cost_units: 0, line_cost: 10});
    expect(reportForPeriod(data, day, day)).toMatchObject({cost: 110, profit: 790, total: 1062});
    expect(reportForPeriod(data, later, later)).toMatchObject({cost: -10, profit: -440, total: -531});
    expect(reportForPeriod(data, day, later)).toMatchObject({cost: 100, profit: 350, total: 531});
  });
});
