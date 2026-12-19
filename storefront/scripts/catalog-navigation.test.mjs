import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categoryCards, featuredBrands, storefrontProducts } from '../src/data/editorial.ts';
import { catalogOptions, catalogPath } from '../src/integration/catalog-facets.ts';

const rows = [
  { id: 'dryer', cat: 'Otros', brand: 'LG', name: 'DLG7001W · Secadora de 7.3 pies³', img: '/dryer', featured: false },
  { id: 'dish', cat: 'Otros', brand: 'Bosch', variantName: 'Lavavajillas · Serie 500', name: 'SHP65DC5N', img: '/dish' },
  { id: 'kit', cat: 'Otros', brand: 'LG', name: 'Kit para secadora', spec: 'Secadora', img: '/kit' },
  { id: 'freezer', cat: 'Otros', brand: 'Hisense', name: 'Congelador', img: '/freezer' },
  { id: 'ac', cat: 'Aires', brand: 'HIsense', name: 'AC122CE · 12,000 BTU', img: '/ac', available: false },
  { id: 'tv', cat: 'Televisores', brand: 'Samsung', name: 'U8000H', img: '/tv', featured: true },
];

test('category cards and brand carousel contain only published destinations', () => {
  assert.deepEqual(categoryCards([]), []);
  assert.deepEqual(featuredBrands([]), []);
  const products = storefrontProducts(rows);
  const cards = categoryCards(products);
  assert.deepEqual(cards.map(c => c.name), ['Televisores', 'Aires', 'Secadoras', 'Lavavajillas', 'Otros']);
  assert.equal(cards[0].image, '/editorial/cat-tv.png');
  assert.equal(cards.find(c => c.name === 'Secadoras').image, '/dryer');
  assert.deepEqual(featuredBrands(products), ['Samsung', 'LG', 'Hisense', 'Bosch']);
  assert.ok(cards.every(c => products.some(p => p.cat === c.name)));
  assert.ok(featuredBrands(products).every(brand => products.some(p => p.brand === brand)));
  const published = [{ cat: 'Estufa', brand: 'Whirlpool' }];
  assert.equal(categoryCards(published)[0].image, '/editorial/cat-stove.png');
  assert.deepEqual(featuredBrands(published), ['Whirlpool']);
});

test('only generic labels are classified and the public feed stays intact', () => {
  const source = [...rows, { ...rows[0], cat: 'Lavadoras', id: 'combo' }];
  const original = structuredClone(source);
  const result = storefrontProducts(source);
  assert.deepEqual(source, original);
  assert.deepEqual(result.map(p => p.cat), [
    'Secadoras', 'Lavavajillas', 'Otros', 'Otros', 'Aires', 'Televisores', 'Lavadoras',
  ]);
  assert.deepEqual(result.map(({ cat, brand, ...rest }) => rest),
    original.map(({ cat, brand, ...rest }) => rest));
  assert.deepEqual(storefrontProducts(result), result);
});

test('category deep links and legacy brand casing select the right published variants', () => {
  const products = storefrontProducts(rows);
  for (const [name, variant] of [['Secadoras', 'dryer'], ['Lavavajillas', 'dish']]) {
    const path = '/catalogo?categoria=' + name;
    const options = catalogOptions(path, products);
    assert.equal(catalogPath(options), path);
    assert.deepEqual(products.filter(p => p.cat === options.cat).map(p => p.id), [variant]);
  }
  const options = catalogOptions('/catalogo?marca=HIsense&marca=hisense&marca=Whirlpool', products);
  assert.equal(catalogPath(options), '/catalogo?marca=Hisense');
  assert.deepEqual(products.filter(p => options.brands.includes(p.brand)).map(p => p.id), ['freezer', 'ac']);
  assert.deepEqual(featuredBrands(storefrontProducts([rows[4]])), ['Hisense']);
  assert.deepEqual(featuredBrands([{brand:' Otro  nombre '}, {brand:'otro nombre'}, {brand:'  '}]), ['Otro nombre']);
});

test('customer descriptions retain disclosures and use structured prices instead of old price notes', () => {
  const phone = {
    cat: 'Celulares', brand: 'Apple', priceMinor: 2500000,
    spec: 'Imagen ilustrativa. Precio retail RD$20000 actualizado el 16/11/2026. Grado y porcentaje exacto de batería pendientes de verificación por unidad. Costo de compra pendiente.',
  };
  const ac = { cat: 'Aires', brand: 'CASIO', spec: 'Conjunto de dos unidades. Precio de venta por conjunto completo: RD$35,000.' };
  const [visible, set] = storefrontProducts([phone, ac]);
  assert.match(visible.spec, /Imagen ilustrativa.*Confirma el grado.*batería/);
  assert.doesNotMatch(visible.spec, /RD\$|costo de compra/i);
  assert.equal(visible.priceMinor, phone.priceMinor);
  assert.equal(set.spec, 'Conjunto de dos unidades.');
  assert.match(phone.spec, /RD\$20000/);
  assert.deepEqual(storefrontProducts([visible, set]), [visible, set]);
});
