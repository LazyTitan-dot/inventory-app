import type { CommercialSnapshot } from './contract';

export type SelectionChange = 'withdrawn' | 'unavailable' | 'price' | 'quantity' | null;

// Compare only the current purchase. Changes to campaigns, photos or products
// outside the buyer's selection should not interrupt checkout or steal focus.
export function selectionChange(
  before: CommercialSnapshot,
  after: CommercialSnapshot,
  cart: ReadonlyMap<string, number>,
  selected?: string,
): SelectionChange {
  if (!selected && cart.size === 0) return null;
  const previous = new Map(before.products.map(p => [p.id, p]));
  const current = new Map(after.products.map(p => [p.id, p]));
  const affected = new Set(cart.keys());
  if (selected) affected.add(selected);
  let change: SelectionChange = null;
  for (const id of affected) {
    const old = previous.get(id);
    const next = current.get(id);
    if (!next) return 'withdrawn';
    if (!next.available && (old?.available || cart.has(id))) change = 'unavailable';
    if (!change && (cart.get(id) ?? 0) > next.maxQuantity) change = 'quantity';
    if (!change && old && old.priceMinor !== next.priceMinor) change = 'price';
  }
  return change;
}
