import assert from 'node:assert/strict';
import test from 'node:test';
import { productAtPath, productPath, publicStoreOrigin } from '../src/integration/product-links.ts';

test('public store links default to the existing address until the custom origin is set', () => {
  assert.equal(publicStoreOrigin(), 'https://s-mart-living-storefront.vercel.app');
  assert.equal(publicStoreOrigin('https://shop.example.test/'), 'https://shop.example.test');
  assert.equal(publicStoreOrigin('https://example.test'), 'https://example.test');
});

test('a misconfigured public address cannot put a path, query or credentials in shared links', () => {
  for (const value of [
    'http://shop.example.test', 'shop.example.test', 'https://shop.example.test:8080',
    'https://shop.example.test/catalogo', 'https://shop.example.test?x=1',
    'https://user@shop.example.test', 'https://shop.example.test/#cart',
  ]) assert.throws(() => publicStoreOrigin(value));
});

test('switching the domain keeps the selected product variant in saved links', () => {
  const items = [{ id: 'tv-55', slug: 'tv' }, { id: 'tv-65', slug: 'tv' }];
  const path = productPath(items[1], items);
  assert.equal(path, '/producto/tv?variante=tv-65');
  for (const origin of [publicStoreOrigin(), publicStoreOrigin('https://shop.example.test')]) {
    assert.equal(productAtPath(origin + path, items), items[1]);
  }
});
