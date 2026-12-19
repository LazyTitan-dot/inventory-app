import assert from 'node:assert/strict';
import test from 'node:test';
import { POST } from '../app/api/orders/v1/route.ts';

const origin = 'http://localhost:3000';
const legacy = {
  id: crypto.randomUUID(), name: 'Cliente de prueba', phone: '8095550101', email: '',
  address: 'Retiro en tienda. Coordinar punto y horario por WhatsApp.',
  items: [{ variantId: crypto.randomUUID(), quantity: 1, priceMinor: 450000 }], expectedTotalMinor: 450000,
};
const submit = order => POST(new Request(origin + '/api/orders/v1', {
  method: 'POST', body: JSON.stringify(order), headers: { Origin: origin, 'Content-Type': 'application/json' },
}));

test('forwards cash and transfer unchanged, leaving legacy payment unspecified', async t => {
  const forwarded = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.match(url, /\/functions\/v1\/storefront-orders-v1$/);
    assert.equal(init.method, 'POST');
    assert.equal(init.cache, 'no-store');
    const order = JSON.parse(init.body);
    forwarded.push(order);
    return Response.json({ id: order.id, status: 'received' }, { status: 202 });
  });
  for (const order of [legacy, {...legacy, paymentMethod:'cash'}, {...legacy, paymentMethod:'transfer'}]) {
    const response = await submit(order);
    assert.equal(response.status, 202);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { id: order.id, status: 'received' });
    assert.deepEqual(forwarded.pop(), order);
  }
});

test('rejects invalid, misplaced and staff-only payment fields before contacting the order service', async t => {
  const network = t.mock.method(globalThis, 'fetch', () => assert.fail('invalid order reached Edge'));
  for (const paymentMethod of [null, '', 'cash ', 'CASH', 'card', 'other', 'paid', false, 0, ['cash'], {}]) {
    assert.equal((await submit({ ...legacy, paymentMethod })).status, 400);
  }
  for (const fields of [
    { payment_method: 'cash' }, { paymentMethod: 'cash', paymentConfirmed: true }, { paid: true }, { note: 'payment' },
    { items: [{ ...legacy.items[0], paymentMethod: 'cash' }] }, { items: [{ ...legacy.items[0], paid: true }] },
  ]) {
    assert.equal((await submit({ ...legacy, ...fields })).status, 400);
  }
  assert.equal(network.mock.callCount(), 0);
});

test('an unrelated receipt cannot acknowledge a payment preference', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ id: crypto.randomUUID(), status: 'received' }, { status: 202 }));
  const response = await submit({ ...legacy, paymentMethod: 'cash' });
  assert.equal(response.status, 503);
});
