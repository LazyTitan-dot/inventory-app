import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOrderAttempt, afterReceipt } from '../src/integration/order-attempt.ts';

const phone = '8095550103';
const items = [{ variantId: crypto.randomUUID(), quantity: 1, priceMinor: 3890000 }];
const input = { name: 'Test local', phone, email: '', address: 'Retiro en tienda', paymentMethod: 'transfer', items, expectedTotalMinor: 3890000 };
const ack = id => Response.json({ id, status: 'received' }, { status: 202 });

test('two submit events share one pending request', async () => {
  let finish;
  const attempt = createOrderAttempt();
  const first = attempt.send(input, (path, init) => new Promise(resolve => {
    finish = () => resolve(ack(JSON.parse(init.body).id));
  }));
  assert.ok(attempt.pending);
  const second = await attempt.send(input, () => assert.fail('duplicate'));
  assert.equal(second.status, 'busy');
  finish();
  assert.equal((await first).status, 'received');
  assert.equal(attempt.pending, false);
});

test('unknown outcomes retain the same id, including across reload, without saving customer data', async () => {
  const storage = new Map();
  globalThis.window = { sessionStorage: {
    getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k),
  }};
  try {
    const sent = [];
    const submit = reply => createOrderAttempt().send(input, (path, init) => {
      const data = JSON.parse(init.body);
      sent.push(data.id);
      return reply(data.id);
    });
    for (const reply of [
      () => { throw Error('timeout'); }, () => new Response('', {status:503}),
      () => ack(crypto.randomUUID()), () => new Response('bad json', {status:202}),
      id => Response.json({id,status:'received'}, {status:200}),
    ]) {
      assert.equal((await submit(reply)).status, 'unknown');
      assert.deepEqual([...storage.values()], [sent[0]]);
    }
    assert.equal((await submit(ack)).status, 'received');
    assert.equal(new Set(sent).size, 1);
    assert.equal(storage.size, 0);
    await submit(ack);
    assert.notEqual(sent.at(-1), sent[0]);
  } finally { delete globalThis.window; }
});

test('explicit rejections never acknowledge a purchase', async () => {
  const attempt = createOrderAttempt();
  for (const [status, result] of [[409,'conflict'],[400,'invalid'],[413,'invalid'],[429,'limited']]) {
    assert.equal((await attempt.send(input, () => new Response(null,{status}))).status, result);
  }
});

test('subtract only purchased quantities and keep unrelated items', () => {
  const id = items[0].variantId;
  const cart = new Map([[id, 2], ['other', 1]]);
  const result = afterReceipt(cart,items);
  assert.equal(cart.get(id),2);
  assert.deepEqual([...result], [[id,1],['other',1]]);
  assert.deepEqual([...afterReceipt(result,items)], [['other',1]]);
  assert.deepEqual([...afterReceipt(new Map(),items)], []);
});

test('after losing the acknowledgement, edits cannot silently start another order', async () => {
  const attempt = createOrderAttempt();
  const ids = [];
  const send = (data, status) => attempt.send(data, (path, init) => {
    ids.push(JSON.parse(init.body).id);
    return status === 202 ? ack(ids.at(-1)) : new Response(null, {status});
  });
  assert.equal((await send(input,503)).status,'unknown');
  assert.equal((await send({...input, name:'Otro cliente'},202)).status,'review');
  assert.equal((await send({...input, items:[]},202)).status,'review');
  assert.equal((await send({...input, paymentMethod:'cash'},202)).status,'review');
  assert.equal(ids.length,1);
  for (const status of [400,413]) {
    assert.equal((await send(input,status)).status,'review');
    assert.equal(attempt.reference, ids[0]);
  }
  assert.equal((await send(input,429)).status,'limited');
  assert.equal(attempt.reference, ids[0]);
  assert.equal((await send(input,202)).id,ids[0]);
  assert.equal(new Set(ids).size,1);
  assert.equal(attempt.reference,undefined);
});

test('a rejected edit after reload does not discard an unresolved reference', async () => {
  const id = crypto.randomUUID();
  const storage = new Map([['sml.pendingOrder.v1',id]]);
  globalThis.window = {sessionStorage:{
    getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v), removeItem:k=>storage.delete(k),
  }};
  try {
    const attempt = createOrderAttempt();
    const edit = await attempt.send({...input, address:'Nueva dirección'}, () => new Response(null,{status:400}));
    assert.equal(edit.status,'review');
    assert.deepEqual([...storage.values()],[id]);
    const ok = await attempt.send(input, (path,init) => ack(JSON.parse(init.body).id));
    assert.equal(ok.id,id);
    assert.equal(storage.size,0);
  } finally { delete globalThis.window; }
});

test('a payment change after reload cannot replace a lost order, including one from a legacy checkout', async t => {
  const storage = new Map();
  globalThis.window = { sessionStorage: {
    getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k),
  }};
  t.after(() => { delete globalThis.window; });
  const { paymentMethod, ...legacy } = input;
  for (const original of [input, legacy]) {
    const saved = new Map();
    const server = (_, init) => {
      const { id, ...payload } = JSON.parse(init.body);
      if (!saved.has(id)) {
        saved.set(id, payload);
        throw new Error('lost response after commit');
      }
      return saved.get(id).paymentMethod === payload.paymentMethod ? ack(id) : new Response(null,{status:400});
    };
    const attempt = createOrderAttempt();
    assert.equal((await attempt.send(original, server)).status, 'unknown');
    assert.deepEqual([...storage.values()], [attempt.reference]);
    const resumed = createOrderAttempt();
    assert.equal((await resumed.send({...input, paymentMethod:'cash'}, server)).status, 'review');
    assert.equal(resumed.reference, attempt.reference);
    assert.deepEqual([...storage.values()], [attempt.reference]);
    assert.equal((await resumed.send(original, server)).id, attempt.reference);
    assert.equal(saved.size, 1);
    assert.deepEqual(saved.get(attempt.reference), original);
    assert.equal(storage.size, 0);
  }
});
