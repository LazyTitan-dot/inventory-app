import test from 'node:test';
import assert from 'node:assert/strict';
import { productSearchMatches } from '../src/data/product-search.ts';

const sharedTvSpec = 'Disponible en 50, 55 y 65 pulgadas';
const products = [50, 55, 65].map((size) => ({
  id: 'tv' + size, brand: 'Samsung', cat: 'Televisores', model: 'U8000H',
  name: `U8000H · ${size}″ · Nuevo`, variantName: `${size}″ · Nuevo`,
  spec: sharedTvSpec, available: true, price: 24900, tag: '',
}));
products.push({
  id: 'air', brand: 'Hisense', cat: 'Aires', model: 'AC122CE',
  name: 'AC122CE · 12,000 BTU', variantName: '12,000 BTU',
  spec: 'Enfriamiento 12,000 BTU', available: true, price: 16990, tag: '',
});

const ids = (query) => productSearchMatches(products, query).map(({ id }) => id);
test('a partial model finds every genuine variant', () =>
  assert.deepEqual(ids('U8000'), ['tv50', 'tv55', 'tv65']));
test('a size term matches only that TV variant despite the common description', () =>
  assert.deepEqual(ids('Samsung 55'), ['tv55']));
test('a comma-free BTU number matches the Hisense label', () =>
  assert.deepEqual(ids('Hisense 12000'), ['air']));
test('no unrelated suggestions, and none for empty input', () => {
  assert.deepEqual(ids('TCL'), []);
  assert.deepEqual(ids('   '), []);
});
