import { describe, expect, it } from 'vitest';
import type { RetailData, RetailDocument } from './contracts';
import { spatialSnapshot } from './spatialSnapshot';

const now = new Date('2026-12-31T03:59:59Z');
const sale = (id: string, type: RetailDocument['type'], total: number, created_at: string) => ({
  id,
  type,
  total,
  created_at,
  number: 'REF-' + id,
  status: type === 'purchase' ? 'pending' : 'completed',
  contact_snapshot: { name: 'CLIENT-PRIVATE' },
});

function snapshot() {
  return {
    profile: { role: 'owner', email: 'OWNER-PRIVATE' },
    permissions: {
      manage_business: true,
      sell: true,
      purchase: true,
      view_costs: true,
      manage_catalog: true,
      view_audit: true,
    },
    settings: { tax_rate: 0 },
    products: [{ id: 'p', brand: 'Fixture', model: 'Test', active: true }],
    variants: [
      {
        id: 'a',
        active: true,
        product_id: 'p',
        name: 'A',
        sku: 'A',
        min_stock: 2,
        price: 10,
        cost: 5,
        pending_units: 1,
        cost_remainder: -0.01,
      },
      {
        id: 'b',
        active: true,
        product_id: 'p',
        name: 'B',
        sku: 'B',
        min_stock: 1,
        price: 4,
        cost: 2,
      },
      { id: 'c', active: true, product_id: 'p', name: 'C', sku: 'C', min_stock: 0, price: 0 },
      { id: 'd', active: false, product_id: 'p', name: 'D', sku: 'D', min_stock: 0, price: 999 },
    ],
    stocks: [
      { variant_id: 'a', available: 3, quarantine: 9 },
      { variant_id: 'b', available: 1 },
      { variant_id: 'd', available: 999 },
    ],
    movements: [],
    document_items: [],
    documents: [
      sale('s', 'sale', 123.45, '2026-12-31T03:00:00Z'),
      sale('r', 'return', 150.5, '2026-12-30T04:00:00Z'),
      sale('prior', 'sale', 100, '2026-12-24T03:59:00Z'),
      sale('p', 'purchase', 9808, '2026-12-29T12:00:00Z'),
    ],
    deliveries: [
      {
        id: 'in',
        sale_id: 's',
        status: 'scheduled',
        scheduled_at: '2026-12-31T03:00:00Z',
        address: 'ADDRESS-PRIVATE',
        contact_name: 'BUYER-PRIVATE',
      },
      { id: 'out', status: 'delivered', delivered_at: '2026-12-31T03:55:00Z' },
      { id: 'later', status: 'scheduled', scheduled_at: '2026-12-31T14:00:00Z' },
    ],
  } as unknown as RetailData;
}

describe('SwiftUIWeb snapshot protocol', () => {
  it('uses Dominican calendar days, net cents, active stock and verified balances', () => {
    const { fields } = spatialSnapshot(snapshot(), now, true);
    expect(fields.slice(0, 21)).toEqual([
      '1',
      '1',
      'Miércoles, 30 de diciembre',
      '30 dic',
      '4',
      '1',
      '3',
      '1',
      '1',
      '1',
      '1',
      '1199',
      '1201',
      '3400',
      '1',
      '1',
      '1',
      '1',
      '1',
      '1',
      '1',
    ]);
    expect(fields.slice(30, 33)).toEqual(['7', '-2705', '10000']);
    expect(fields.slice(51, 54)).toEqual(['-2705', '30 dic', 'Miércoles']);
    expect(fields.slice(130, 135)).toEqual(['1', '4', '', '4', '30 dic']);
    expect(fields.slice(230, 233)).toEqual(['7', '1', '0']);
    expect(fields.slice(330, 336)).toEqual(['30', '7295', '0', '0', '1 dic', 'Martes']);
    expect(fields[430]).toBe('1');
    expect(fields[530]).toBe('30');
    expect(fields[620]).toBe('1');
    expect(fields.every((f) => typeof f === 'string')).toBe(true);
  });

  it('links the three ticket lists to relative routes and keeps customer details out of Swift', () => {
    const { fields, routes } = spatialSnapshot(snapshot(), now, false);
    expect(fields[1]).toBe('0');
    let offset = 630;
    let cursor = 0;
    for (const size of [5, 2, 4]) {
      expect(fields[offset++]).toBe(String(size));
      for (let i = 0; i < size; i++) {
        expect(fields[offset + 3]).toBe(String(100 + cursor));
        expect(routes[cursor++]).toMatch(
          /^\/(ventas|inventario|entregas|posventa|compras)\?(documento|variante)=[\w-]+$/,
        );
        offset += 4;
      }
    }
    expect(offset).toBe(fields.length);
    expect(routes).toHaveLength(cursor);
    expect(routes[5]).toBe('/ventas?documento=s');
    expect(fields).toContain('RD$ 123.45');
    expect(fields).toContain('−RD$ 150.50');
    expect(fields.join(' ')).not.toContain('PRIVATE');
  });

  it('keeps restricted cost figures and purchase identifiers out of the snapshot', () => {
    const data = snapshot();
    data.profile.role = 'sales';
    Object.assign(data.permissions, {
      view_costs: false,
      purchase: false,
      manage_business: false,
      manage_catalog: false,
      view_audit: false,
    });
    const { fields, routes } = spatialSnapshot(data, now, true);
    expect(fields.slice(9, 14)).toEqual(['0', '0', '', '', '']);
    expect(fields.slice(17, 21)).toEqual(['1', '0', '0', '0']);
    expect(routes.every((url) => !url.startsWith('/compras'))).toBe(true);
    expect(fields.join(' ')).not.toContain('RD$ 9,808');
  });
});
