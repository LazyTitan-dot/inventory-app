import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectionChange } from '../src/data/commercial/catalog-change.ts';
const tv = { id: '55', slug: 'u8000', priceMinor: 2950000, available: true, maxQuantity: 3 };
const other = { ...tv, id: '65', priceMinor: 3890000 };
const before = { products: [tv, other] };
const cart = new Map([[tv.id,2]]);

test('price alerts ignore unrelated products and content-only edits', () => {
  const after = { products: [{ ...other, priceMinor: 3900000 }, { ...tv, name: 'TV 55' }] };
  assert.equal(selectionChange(before,after,cart), null);
  assert.equal(selectionChange(before,after,new Map(),tv.id), null);
  assert.equal(selectionChange(before,after,new Map()), null);
  assert.equal(selectionChange(before,after,cart,other.id), 'price');
});

test('price, availability, quantity and exact variant removal require review', () => {
  const updated = (patch) => ({ products: [other,{ ...tv, ...patch }] });
  assert.equal(selectionChange(before,updated({ priceMinor: 2990000 }),cart), 'price');
  assert.equal(selectionChange(before,updated({ maxQuantity: 1 }),cart), 'quantity');
  assert.equal(selectionChange(before,updated({ available: false,maxQuantity:0 }),cart), 'unavailable');
  assert.equal(selectionChange(before,{ products: [other] },new Map(),tv.id), 'withdrawn');
  assert.equal(selectionChange(before,{ products: [other] },cart), 'withdrawn');
});
