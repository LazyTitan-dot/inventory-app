import assert from 'node:assert/strict';
import test from 'node:test';
import { POST } from '../app/api/metrics/v1/route.ts';
import { recordStoreEvent } from '../src/integration/metrics.ts';

const events = ['zero_results', 'add_to_cart', 'order_received'];
const path = '/api/metrics/v1';
const origin = 'https://store.example';
const request = (event, extra = {}, body, query = '') => new Request(origin + path + query, {
  method: 'POST', headers: { origin, 'x-store-event': event, ...extra }, body,
});

function capture(t) {
  const previous = process.env.VERCEL;
  process.env.VERCEL = '1';
  t.after(() => {
    if (previous === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previous;
  });
  const lines = [];
  t.mock.method(console, 'info', (...args) => lines.push(args));
  return lines;
}

test('the only metric log is an approved event name in a Vercel runtime', async t => {
  const lines = capture(t);
  for (const event of events) {
    const response = await POST(request(event, { 'content-length': '0', 'sec-fetch-site': 'same-origin' }));
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(await response.text(), '');
  }
  assert.deepEqual(lines, events.map(storefront_event => [JSON.stringify({ storefront_event })]));
  delete process.env.VERCEL;
  assert.equal((await POST(request('order_received'))).status, 204);
  assert.equal(lines.length, events.length);
});

test('untrusted input, cross-origin events and opted-out requests never reach logs', async t => {
  const lines = capture(t);
  for (const h of [{ origin: 'null' }, { origin: 'https://other.example' }, { 'sec-fetch-site': 'cross-site' }]) {
    assert.equal((await POST(request('add_to_cart', h))).status, 403);
  }
  const missing = request('add_to_cart');
  missing.headers.delete('origin');
  assert.equal((await POST(missing)).status, 403);
  for (const event of ['', 'constructor', '__proto__', 'unknown', 'order_received, add_to_cart']) {
    assert.equal((await POST(request(event))).status, 400);
  }
  for (const h of [{ cookie: 'session=test' }, { authorization: 'test' }, { referer: origin + '/?q=test' },
    { 'content-type': 'application/json' }, { 'content-length': '100000000' }]) {
    assert.equal((await POST(request('add_to_cart', h))).status, 400);
  }
  assert.equal((await POST(request('add_to_cart', {}, new Uint8Array([1])))).status, 400);
  assert.equal((await POST(request('add_to_cart', {}, undefined, '?q=test'))).status, 400);
  for (const h of [{ dnt: '1' }, { 'sec-gpc': '1' }]) {
    assert.equal((await POST(request('order_received', h))).status, 204);
  }
  assert.deepEqual(lines, []);
});

test('client sends fixed first-party counters only and tolerates blocked transport', async t => {
  const browser = {};
  for (const [key, value] of [['window', {}], ['navigator', browser]]) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  const network = t.mock.method(globalThis, 'fetch', () => Promise.reject(new Error('offline')));
  for (const event of events) assert.equal(recordStoreEvent(event), undefined);
  assert.deepEqual(network.mock.calls.map(c => c.arguments), events.map(event => [path, {
    method: 'POST', headers: { 'x-store-event': event }, credentials: 'omit',
    referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', keepalive: true,
  }]));
  recordStoreEvent('invalid');
  browser.doNotTrack = '1';
  recordStoreEvent('add_to_cart');
  browser.doNotTrack = 'yes';
  recordStoreEvent('zero_results');
  browser.doNotTrack = '0';
  browser.globalPrivacyControl = true;
  recordStoreEvent('order_received');
  assert.equal(network.mock.callCount(), 3);
  browser.globalPrivacyControl = false;
  network.mock.mockImplementation(() => { throw new Error('transport not available'); });
  assert.doesNotThrow(() => recordStoreEvent('zero_results'));
  assert.equal(network.mock.callCount(), 4);
});
