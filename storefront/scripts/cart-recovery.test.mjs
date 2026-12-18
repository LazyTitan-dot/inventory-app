import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeCart, sameCart } from '../src/integration/cart-recovery.ts';
const iphone = '481663ec-27d7-4bcf-b374-180b463ca8f5';
const hisense = 'f3397a54-0639-49d1-a554-3676744a5e8a';
test('session cart stores only bounded quantities by exact variant, without duplicates', () => {
  const raw = [[iphone, 1], [iphone, 3], [hisense, 2], ['personal address', 1]];
  assert.deepEqual([...decodeCart(JSON.stringify(raw))], [[iphone, 1], [hisense, 2]]);
});
test('corrupt and unsafe cart rows recover without preventing a new order', () => {
  for (const raw of [null, '{', '{"name":"x"}', JSON.stringify([[iphone, 0], [iphone, 10], [hisense, '3'], [hisense, 2.3]])])
    assert.equal(decodeCart(raw).size, 0);
});
test('cart reconciliation detects quantity changes and removals', () => {
  const cart = decodeCart(JSON.stringify([[iphone, 1], [hisense, 2]]));
  assert.equal(sameCart(cart, new Map([[hisense, 2], [iphone, 1]])), true);
  assert.equal(sameCart(cart, new Map([[hisense, 1], [iphone, 1]])), false);
  assert.equal(sameCart(cart, new Map([[iphone, 1]])), false);
});
