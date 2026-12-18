import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const assets = [
  [
    "public/brand/official-v1-header-transparent.png",
    "7488479dd966c6f56b5387ce01d896adfb7afdf9"
  ],
  [
    "public/brand/s-mart-living.png",
    "7488479dd966c6f56b5387ce01d896adfb7afdf9"
  ],
  [
    "public/icons/official-v1-symbol-32.png",
    "ea54219e1b7bdedbce7f8cd5d6907121f7eb3b58"
  ],
  [
    "public/icons/official-v1-full-180.png",
    "078c3133965a1c817903782463d00faee54ffbcf"
  ]
];

test('Storefront official Brand Kit assets remain byte-identical', () => {
  for (const [path, expected] of assets) {
    const bytes = readFileSync(new URL(path, root));
    const hash = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    assert.equal(hash, expected, path);
  }
  const logo = readFileSync(new URL(assets[0][0], root));
  assert.equal(logo.readUInt32BE(16), 768);
  assert.equal(logo.readUInt32BE(20), 340);
  assert.equal(logo[25], 6, 'PNG must have RGBA alpha channel');
});

for (const page of ['home', 'shop']) {
  test(page + ': desktop and iPhone headers use the transparent logo', () => {
    const snapshot = JSON.parse(readFileSync(new URL('public/catalog-visuals/' + page + '.json', root), 'utf8'));
    const headers = [];
    function walk(node, parents = []) {
      if (!node || typeof node !== 'object') return;
      if (node.tag === 'img' && node.props?.alt === 'S-mart Living' &&
          parents.some(p => p.tag === 'a' && p.props?.className === 'brand')) {
        assert.equal(node.props.src, '/brand/official-v1-header-transparent.png');
        headers.push(parents.find(p => p.tag === 'header')?.props?.className);
      }
      for (const child of node.children ?? []) walk(child, [...parents, node]);
    }
    for (const node of snapshot.tree) walk(node);
    assert.deepEqual(headers.sort(), ['mainbar', 'mobile-head']);
  });
}
test('Root metadata uses symbol favicon and full iPhone icon', () => {
  const source = readFileSync(new URL('app/layout.tsx', root), 'utf8');
  assert.match(source, /icon:.*official-v1-symbol-32\.png/);
  assert.match(source, /apple:.*\/apple-touch-icon\.png/);
  assert.deepEqual(readFileSync(new URL('public/apple-touch-icon.png', root)),
    readFileSync(new URL('public/icons/official-v1-full-180.png', root)));
});
