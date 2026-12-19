import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableFacetValues, catalogOptions, catalogPath, productFacets } from '../src/integration/catalog-facets.ts';

const tv = (size) => ({
  cat: 'Televisores', brand: 'Samsung', variantName: `${size}″ · Nuevo`,
  name: `U8000H · ${size}″ · Nuevo`, spec: 'Disponible en 50, 55 y 65 pulgadas.',
});
const air = {
  cat: 'Aires', brand: 'Hisense', name: 'AC122CE · 12,000 BTU',
  spec: 'Requiere alimentación de 220 V / 60 Hz.',
};
const unknownVoltage = {
  cat: 'Aires', brand: 'CASIO', name: '18,000 BTU', spec: 'Voltaje pendiente de verificar.',
};
const phone = {
  cat: 'Celulares', brand: 'Apple', name: 'iPhone 18 Pro Max · 256 GB · Nuevo y sellado',
  spec: 'Pantalla de 6.9 pulgadas.',
};
const catalog = [tv(65), tv(50), tv(55), air, unknownVoltage, phone];

test('variants do not inherit other sizes from a shared description', () => {
  assert.deepEqual(availableFacetValues(catalog.filter(p => p.cat === 'Televisores'), 'pulgadas'), ['50', '55', '65']);
  assert.equal(productFacets(tv(55)).pulgadas, '55');
  assert.deepEqual(productFacets({cat: 'Televisores', name: 'TV 4K', spec: 'Disponible en 50 y 55 pulgadas.'}), {});
});

test('AC voltage requires a documented value; cellphone facets use actual condition and storage', () => {
  assert.deepEqual(productFacets(air), {btu: '12000', voltaje: '220'});
  assert.deepEqual(productFacets(unknownVoltage), {btu: '18000'});
  assert.deepEqual(productFacets(phone), {capacidad: '256', condicion: 'nuevo'});
});

test('published filter URLs round trip and ignore irrelevant or unavailable values', () => {
  for (const link of [
    '/catalogo?categoria=Televisores&pulgadas=55',
    '/catalogo?categoria=Televisores&orden=mas-nuevo&pulgadas=55',
    '/catalogo?categoria=Aires&btu=12000&voltaje=220',
    '/catalogo?categoria=Celulares&q=iPhone&orden=precio-asc&capacidad=256&condicion=nuevo',
  ]) {
    assert.equal(catalogPath(catalogOptions(link, catalog)), link);
  }
  assert.equal(
    catalogPath(catalogOptions('/catalogo?categoria=Televisores&pulgadas=333&btu=1&orden=__proto__', catalog)),
    '/catalogo?categoria=Televisores',
  );
});

test('price ranges include expensive appliances, cents and a real zero maximum', () => {
  for (const suffix of [
    '?precio-min=85000.5&precio-max=150000&vista=cuadricula',
    '?precio-min=90000', '?precio-max=80000', '?precio-max=0', '?vista=cuadricula',
  ]) {
    const url = '/catalogo' + suffix;
    assert.equal(catalogPath(catalogOptions(url, catalog)), url);
  }
  const low = catalogOptions('/catalogo?precio-min=800&precio-max=100', catalog);
  assert.equal(low.minimum, 0);
  assert.equal(low.budget, 100);
  assert.equal(catalogOptions('/catalogo?precio-max=-1', catalog).budget, Infinity);
  assert.equal(catalogOptions('/catalogo?vista=lista', catalog).view, 'list');
  assert.equal(catalogOptions('/catalogo', catalog).view, 'list');
});
