import test from 'node:test';
import assert from 'node:assert/strict';
import { productMatchesSearch, productSearchMatches } from '../src/data/product-search.ts';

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

const variants = [
  ...products,
  {
    id: 'tv55oled', brand: 'Samsung', cat: 'Televisores', model: 'S90FD',
    name: 'S90FD · 55" OLED 4K', variantName: '55" OLED 4K', available: true,
  },
  {
    id: 'fridge', brand: 'Frigidaire', cat: 'Neveras', model: 'GRMS2773AF',
    name: 'GRMS2773AF · Nevera de 26.3 pies³', available: true,
  },
  {
    id: 'dishwasher', brand: 'LG', cat: 'Lavavajillas', model: 'LDNTH753S',
    name: 'LDNTH753S · Lavavajillas', available: true,
  },
  ...[128, 256].map((gb) => ({
    id: 'phone' + gb, brand: 'Apple', cat: 'Celulares', model: 'iPhone 14',
    name: 'iPhone 14 · ' + gb + ' GB', variantName: gb + ' GB', available: true,
  })),
];

function checkSearch(queries, expected) {
  const keys = (rows) => rows.map((p) => p.id).sort();
  for (const query of queries) {
    assert.deepEqual(keys(variants.filter((p) => productMatchesSearch(p, query))), expected, query);
    assert.deepEqual(keys(productSearchMatches(variants, query)), expected, query);
  }
}

test('suggestions and results handle attached units and formatted quantities identically', () => {
  checkSearch(['iPhone 128gb', 'iPhone 128 GB', 'TELÉFONO 128Gb', 'móvil 128 gb'], ['phone128']);
  checkSearch(['12000btu', '12,000 BTU', '12.000BTU', '12 000 BTU', 'Hisense 12000BTU'], ['air']);
  checkSearch(['iPhone 14 GB', '128 TB', '1200btu'], []);
});

test('common appliance terms match published categories without brand suffix collisions', () => {
  checkSearch(['refrigerador', 'refrigeradoras', 'nevera', 'Neveras'], ['fridge']);
  checkSearch(['lavaplatos', 'lavavajilla'], ['dishwasher']);
  checkSearch(['aire acondicionado', 'aires', 'A/C'], ['air']);
});

test('TV sizes honor the selected variant even when the shared copy lists sibling sizes', () => {
  checkSearch(['TV 55', 'televisor 55"', 'televisión 55″', '55 pulgadas', 'Samsung 55pulg'], ['tv55', 'tv55oled']);
  checkSearch(['U8000H 55', '55″ U8000H'], ['tv55']);
  checkSearch(['TV 5', 'TV 56', 'S90FD 65'], []);
});

test('a full model outranks descriptions mentioning it and partial model lookup is preserved', () => {
  const mention = { ...products[0], spec: 'También disponible AC122CE' };
  const rows = productSearchMatches([mention, ...variants], 'AC122CE');
  assert.equal(rows[0].id, 'air');
  checkSearch(['U8000H', 'U8000'], ['tv50', 'tv55', 'tv65']);
  checkSearch(['grms2773af'], ['fridge']);
});

test('a generation, edition or brand is not a fragment of the description', () => {
  const rows = [
    ...products,
    { id:'14', cat:'Celulares', brand:'Apple', model:'iPhone 14', variantName:'128 GB', spec:'Confirmado por el propietario' },
    { id:'pro', cat:'Celulares', brand:'Apple', model:'iPhone 14 Pro', variantName:'128 GB' },
    { id:'18', cat:'Celulares', brand:'Apple', model:'iPhone 18 Pro Max', variantName:'256 GB · Nuevo', spec:'12 meses de garantía' },
    { id:'lg', cat:'Neveras', brand:'LG', model:'LRFLC2716S' },
  ];
  for (const [q, expected] of [
    ['iPhone 12 Pro Max 256 GB', []], ['iPhone 12 nuevo', []],
    ['iPhone14 Pro 128gb', ['pro']], ['TV LG', []], ['LG', ['lg']],
  ]) {
    assert.deepEqual(productSearchMatches(rows, q).map(p => p.id), expected, q);
    assert.deepEqual(rows.filter(p => productMatchesSearch(p, q)).map(p => p.id), expected, q);
  }
});
