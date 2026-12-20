import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { cardImage, detailImage, coverFraming, catalogImage, catalogWidth, catalogWidths } from '../src/integration/catalog-image.ts';
import { catalogMedia } from '../src/server/catalog-media.ts';

const src = '/api/catalog/v1/media/00000000-0000-4000-8000-000000000001';
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const queryWidth = query => catalogWidth(new URLSearchParams(query));

test('card sizes refer to the original public media ID and account for approved framing', () => {
  const normal = cardImage(src);
  const zoomed = cardImage(src, 2.4);
  assert.equal(normal.src, src + '?w=384');
  assert.equal(normal.srcSet, catalogWidths.map(w => src + '?w=' + w + ' ' + w + 'w').join(', '));
  assert.equal(zoomed.srcSet, normal.srcSet);
  assert.match(zoomed.sizes, /420px/);
  assert.equal(cardImage(src, 2.4, true).sizes, '260px');
  assert.equal(catalogImage('/editorial/cat-phone.png', 192), '/editorial/cat-phone.png');
  assert.deepEqual(cardImage('/brand/apple-wordmark.png'), { src: '/brand/apple-wordmark.png' });
});

test('detail renditions match the displayed scale and never advertise a full-size original', () => {
  const photo = detailImage(src);
  assert.equal(photo.src, src + '?w=640');
  assert.equal(photo.sizes, '(max-width: 830px) 80vw, 640px');
  assert.equal(photo.srcSet, [640, 960, 1280].map(w => src + '?w=' + w + ' ' + w + 'w').join(', '));
  const blue = '481663ec-27d7-4bcf-b374-180b463ca8f5';
  const cover = '/api/catalog/v1/media/02da9c8a-0cef-5193-4660-e7ad7eb305c7';
  const scale = coverFraming(blue, cover).detail;
  assert.equal(coverFraming(blue, src), undefined);
  assert.match(detailImage(cover, scale).sizes, /196vw/);
  assert.match(detailImage(src, 1.5, true).sizes, /150vw/);
  const artwork = '/story-media/camera.webp';
  assert.deepEqual(detailImage(artwork), { src: artwork });
});

test('only a single supported size or the unmodified original is valid', () => {
  assert.equal(queryWidth(''), undefined);
  for (const width of catalogWidths) assert.equal(queryWidth('w=' + width), width);
  for (const invalid of ['w=0', 'w=', 'w=12', 'w=0192', 'w=640.0', 'w=640&w=384', 'w=640&url=other', 'width=192']) {
    assert.equal(queryWidth(invalid), null);
  }
});

test('a thumbnail keeps the frame, transparency and no-store policy without upscaling', async () => {
  const original = await sharp({ create: { width: 760, height: 380, channels: 4, background: '#002548aa' } }).png().toBuffer();
  const photo = () => new Response(original, { headers: { 'Content-Type': 'image/png' } });
  const source = await catalogMedia(photo(), undefined, headers);
  assert.equal(source.headers.get('Content-Type'), 'image/png');
  assert.equal(source.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(Buffer.from(await source.arrayBuffer()), original);
  for (const width of catalogWidths) {
    const image = await catalogMedia(photo(), width, headers);
    assert.equal(image.headers.get('Content-Type'), 'image/webp');
    assert.equal(image.headers.get('Cache-Control'), 'no-store');
    const meta = await sharp(await image.arrayBuffer()).metadata();
    assert.equal(meta.width, Math.min(width, 760));
    assert.equal(meta.height, meta.width / 2);
    assert.ok(meta.hasAlpha);
  }
});

test('an unpublished, missing or non-image response cannot produce a thumbnail or original', async () => {
  for (const width of [undefined, ...catalogWidths]) {
    for (const status of [400, 403, 404, 503]) {
      const denied = new Response('unavailable', { status, headers: { 'Content-Type': 'image/png' } });
      await assert.rejects(catalogMedia(denied, width, headers), /Medio inválido/);
    }
    await assert.rejects(catalogMedia(Response.json({}), width, headers), /Medio inválido/);
  }
});
