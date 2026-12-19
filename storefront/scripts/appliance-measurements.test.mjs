import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applianceMeasurements } from '../src/data/appliance-measurements.ts';

const lookup = (brand, model) => applianceMeasurements({ brand, model });

test('display dimensions are ordered by width, height and depth for the exact appliance', () => {
  const standard = lookup('Samsung', 'RS28A500ASR');
  const counter = lookup('Samsung', 'RS23A500ASR');
  assert.equal(standard.dimensions, '91.2 × 178 × 85.1 cm');
  assert.equal(counter.dimensions, '91.2 × 178 × 72.6 cm');
  assert.match(standard.clearance, /5\.1 cm detrás/);
  assert.match(standard.clearance, /90°/);
  assert.equal(lookup(' SAMSUNG ', ' rs28a500asr '), standard);
});

test('measurements never pass to unverified models or another brand', () => {
  for (const value of [undefined, '', 'RS28A500', 'RS28A500ASR-1', 'RS28A500ASR2']) {
    assert.equal(lookup('Samsung', value), undefined);
  }
  assert.equal(lookup('LG', 'RS28A500ASR'), undefined);
  assert.equal(lookup(undefined, 'RS28A500ASR'), undefined);
  assert.equal(lookup('Samsung', 'U8000H'), undefined);
});

test('cabinet sizes and open-door clearances are separate from the exterior dimensions', () => {
  const dishwasher = lookup('Bosch', 'SHP65DC5N');
  assert.equal(dishwasher.dimensions, '59.8 × 86 × 60.3 cm');
  assert.match(dishwasher.clearance, /61 × 86\.1 × 61 cm/);
  const washer = lookup('LG', 'WT7000CW');
  assert.equal(washer.dimensions, '68.6 × 113 × 72.1 cm');
  assert.match(washer.clearance, /147.4 cm/);
  assert.equal(new URL(washer.source).hostname, 'media.us.lg.com');
});

test('cabinet opening and handle access are specific to the microwave model', () => {
  const inset = lookup('LG', 'MVEL2035X');
  const alternate = lookup('LG', 'MVEM1825X');
  assert.equal(inset.dimensions, '75.9 × 41.8 × 40.3 cm');
  assert.match(inset.clearance, /manija del lado derecho/);
  assert.doesNotMatch(alternate.clearance, /manija del lado derecho/);
  assert.match(alternate.clearance, /76\.2 cm de ancho/);
  assert.match(lookup('Samsung', 'ME21DG6300SR').clearance, /30\.48 cm/);
});

test('adjustable height stays separate from minimum cabinet size', () => {
  const adjustable = lookup('Samsung', 'DW80CG5450SR');
  const other = lookup('Samsung', 'DW80CG4051SR');
  assert.equal(adjustable.dimensions, '60.5 × 86–89 × 63.6 cm');
  assert.equal(other.dimensions, '60.4 × 85.8 × 62.5 cm');
  assert.match(adjustable.clearance, /61 × 86\.7 × 61 cm/);
  assert.notEqual(adjustable.source, other.source);
});
