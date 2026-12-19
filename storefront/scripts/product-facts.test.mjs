import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productFacts, purchaseName } from '../src/data/product-facts.ts';

test('purchase labels use the selected variant exactly once', () => {
  assert.equal(purchaseName('TV', '65″ · Nuevo'), 'TV · 65″ · Nuevo');
  assert.equal(purchaseName('TV · 55″ · Nuevo', '55″ · Nuevo'), 'TV · 55″ · Nuevo');
  const label = '256 GB · Burgundy · Nuevo y sellado · Nuevo · Sin restricción SIM';
  assert.equal(purchaseName('iPhone · ' + label, label), 'iPhone · 256 GB · Burgundy · Nuevo y sellado · Sin restricción SIM');
});

test('a sparse appliance keeps the exact model and variant, without guessing condition', () => {
  const p = productFacts({ model:'RS28A500ASR', cat:'Neveras', variantName:'Nevera de 27.4 pies³', warrantyMonths:12 });
  assert.equal(p.model, 'RS28A500ASR');
  assert.equal(p.title, 'Nevera de 27.4 pies³');
  assert.equal(p.warranty, '12 meses de garantía');
  assert.equal(p.condition, undefined);
  assert.equal(p.configuration, '');
});

test('used phones keep their grade, storage and color, with no inferred warranty', () => {
  const p = productFacts({ model:'iPhone 17 Pro Max', cat:'Celulares', variantName:'512 GB · Deep Blue · Usado A+', warrantyMonths:0 });
  assert.equal(p.title, 'iPhone 17 Pro Max');
  assert.equal(p.storage, '512 GB');
  assert.equal(p.configuration, '512 GB · Deep Blue');
  assert.equal(p.condition, 'Usado A+');
  assert.equal(p.warranty, undefined);
});

test('redundant published condition labels do not repeat or replace a more specific one', () => {
  const p = productFacts({cat:'Celulares',model:'iPhone',variantName:'256 GB · Nuevo · Nuevo y sellado · Sin restricción SIM',warrantyMonths:1});
  assert.equal(p.condition, 'Nuevo y sellado');
  assert.equal(p.warranty,'1 mes de garantía');
  assert.equal(p.configuration,'256 GB · Sin restricción SIM');
  assert.equal(productFacts({name:'Producto sin ficha'}).title,'Producto sin ficha');
});

test('air conditioners keep the full configuration separate from the product title', () => {
  const info = productFacts({ cat: 'Aires', model: 'CA-18S18E / CA-18S18C', variantName: 'Blanco · 18,000 BTU · WiFi · R32' });
  assert.equal(info.title, 'Aire acondicionado');
  assert.equal(info.configuration, 'Blanco · 18,000 BTU · WiFi · R32');
});

test('the S90FD guide matches only the published 55-inch variant', async () => {
  const { oledMeasurements } = await import('../src/data/samsung-oled.ts');
  const tv = { cat: 'Televisores', brand: 'Samsung', model: 'S90FD', variantName: '55" OLED 4K' };
  assert.equal(oledMeasurements(tv).dimensions, '122.54 × 77.36 × 26.52 cm con base');
  assert.match(oledMeasurements(tv).clearance, /70\.86.*10 cm/);
  for (const variantName of ['65″', '155"', undefined]) assert.equal(oledMeasurements({ ...tv, variantName }), undefined);
  assert.equal(oledMeasurements({ ...tv, model: 'U8000H' }), undefined);
});
