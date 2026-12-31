import { describe, expect, it } from 'vitest';
import type { RetailData, Role } from './contracts';
import { spatialMetrics } from './spatialMetrics';

const today = '2027-01-03';
function snapshot(role: Role = 'owner') {
  return {
    profile: { role },
    permissions: {
      manage_business: role === 'owner',
      sell: role === 'sales',
      purchase: role === 'inventory',
    },
    products: [
      { id: 'a', active: true },
      { id: 'old', active: false },
    ],
    variants: [
      { id: 'v', active: true, product_id: 'a' },
      { id: 'archived', active: true, product_id: 'old' },
    ],
    stocks: [
      { variant_id: 'v', available: 5, reserved_web: 2, quarantine: 3 },
      { variant_id: 'archived', available: 15 },
    ],
    movements: [],
    documents: [],
    document_items: [],
    deliveries: [],
  } as unknown as RetailData;
}

function movement(at: string, before: number, after: number, id = 'v') {
  return {
    variant_id: id,
    bucket: 'available',
    before_quantity: before,
    after_quantity: after,
    quantity: after - before,
    created_at: at,
  } as RetailData['movements'][number];
}

describe('Spatial Glass metrics', () => {
  it('nets returns on their own Dominican business day and compares adjacent weeks', () => {
    const data = snapshot();
    data.documents = [
      { type: 'sale', status: 'completed', total: 80, created_at: '2026-12-21T04:00:00Z' },
      { type: 'sale', status: 'completed', total: 30, created_at: '2026-12-28T03:59:59Z' },
      { type: 'sale', status: 'returned', total: 13.1, created_at: '2027-01-03T03:59:59Z' },
      { type: 'return', total: 13.1, created_at: '2027-01-03T04:00:00Z' },
      { type: 'sale', status: 'completed', total: 6.1, created_at: '2027-01-03T05:00:00Z' },
      { type: 'sale', status: 'voided', total: 300, created_at: '2027-01-03T05:00:00Z' },
    ] as RetailData['documents'];
    const sales = spatialMetrics(data, today, 7)[0]!;
    expect(sales).toMatchObject({ key: 'sales', total: 6.1, previous: 110 });
    expect(sales.points.slice(-2)).toEqual([
      { day: '2027-01-02', amount: 13.1 },
      { day: today, amount: -7 },
    ]);
  });

  it('counts only completed deliveries by delivery date, including month boundaries', () => {
    const data = snapshot();
    data.deliveries = [
      { status: 'delivered', delivered_at: '2026-11-05T04:00:00Z' },
      { status: 'delivered', delivered_at: '2026-12-05T03:59:59Z' },
      { status: 'delivered', delivered_at: '2026-12-05T04:00:00Z' },
      { status: 'delivered', delivered_at: '2027-01-04T04:00:00Z' },
      { status: 'delivered', delivered_at: null, scheduled_at: '2027-01-02T05:00:00Z' },
      { status: 'failed', delivered_at: '2027-01-02T05:00:00Z' },
    ] as RetailData['deliveries'];
    const deliveries = spatialMetrics(data, today, 30)[2]!;
    expect(deliveries).toMatchObject({ key: 'deliveries', total: 1, previous: 2 });
    expect(deliveries.points).toHaveLength(30);
    expect(deliveries.points[0]).toEqual({ day: '2026-12-05', amount: 1 });
  });

  it('reconstructs daily closes for the current catalog without counting quarantine', () => {
    const data = snapshot();
    data.movements = [
      movement('2026-12-25T06:00:00Z', 0, 4),
      movement('2027-01-03T04:00:00Z', 7, 5),
      movement('2027-01-03T03:59:59Z', 4, 7),
      { ...movement('2027-01-03T06:00:00Z', 0, 3), bucket: 'quarantine' },
      movement('2027-01-03T06:00:00Z', 0, 15, 'archived'),
    ];
    const stock = spatialMetrics(data, today, 7)[1]!;
    expect(stock).toMatchObject({ key: 'stock', total: 5, previous: 4 });
    expect(stock.points.map((p) => p.amount)).toEqual([4, 4, 4, 4, 4, 7, 5]);
    expect(spatialMetrics(data, today, 30)[1]?.previous).toBeNull();
  });

  it('limits stock to verified dates when one variant starts mid-ledger', () => {
    const data = snapshot();
    data.variants[1]!.product_id = 'a';
    data.movements = [
      movement('2026-12-05T06:00:00Z', 0, 5),
      movement('2027-01-02T06:00:00Z', 13, 11, 'archived'),
      movement('2027-01-03T06:00:00Z', 11, 15, 'archived'),
    ];
    expect(spatialMetrics(data, today, 7)[1]).toEqual({
      key: 'stock',
      total: 20,
      previous: null,
      points: [
        { day: '2027-01-02', amount: 16 },
        { day: today, amount: 20 },
      ],
    });
  });

  it('avoids a fictional history if the ledger is absent, inconsistent or restricted', () => {
    const data = snapshot();
    const current = { key: 'stock', total: 5, points: [{ day: today, amount: 5 }], previous: null };
    expect(spatialMetrics(data, today, 7)[1]).toEqual(current);
    data.movements = [movement('2026-12-01T12:00:00Z', 0, 10)];
    expect(spatialMetrics(data, today, 7)[1]).toEqual(current);
    const viewer = snapshot('viewer');
    viewer.movements = [movement('2026-12-01T12:00:00Z', 0, 5)];
    expect(spatialMetrics(viewer, today, 7)).toEqual([current]);
    expect(spatialMetrics(snapshot('inventory'), today, 7).map((m) => m.key)).toEqual([
      'stock',
      'deliveries',
    ]);
    expect(spatialMetrics(snapshot('sales'), today, 7).map((m) => m.key)).toEqual([
      'sales',
      'stock',
      'deliveries',
    ]);
  });
});
