import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const file = path => readFile(new URL(path, import.meta.url), 'utf8');
const migration = '../migrations/20261219172530_storefront_payment_preference.sql';
const variantId = randomUUID();
const order = {
  id: randomUUID(), name: 'Cliente de prueba', phone: '809-555-0100', email: '',
  address: 'Retiro en tienda. Coordinar punto y horario por WhatsApp.',
  items: [{ variantId, quantity: 2, priceMinor: 25025 }], expectedTotalMinor: 50050,
};

test('web order preference survives exact retries, remains separate from payment and is restricted to managers', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const scalar = async (sql, params = []) => Object.values((await db.query(sql, params)).rows[0])[0];
  const request = body => scalar('select public.storefront_request_order_v1($1::jsonb)', [body]);
  const read = () => scalar('select public.storefront_list_orders_v1()');
  const find = ref => scalar('select public.storefront_find_order_v1($1::uuid)', [ref]);
  await db.exec(await file('./fixtures/web-orders-v1.sql'));
  // Run over a pre-existing receipt. Its payment must stay unknown.
  const previous = randomUUID();
  await db.query(`insert into web_orders(id,customer_name,phone,address,total_minor,created_at)
    values ($1,'Anterior','8095550123','Dirección de prueba',25025,now()-interval '1 year')`, [previous]);
  await db.query("insert into catalog_v1 values ($1,'Marca','Modelo','Azul',true,3,25025)", [variantId]);
  await db.exec(await file(migration));
  assert.equal(await scalar('select payment_method from web_orders where id=$1', [previous]), null);
  await assert.rejects(db.query("update web_orders set payment_method='card'"), {code: '23514'});

  await db.exec('set role service_role');
  const cash = { ...order, paymentMethod: 'cash' };
  const transfer = { ...order, id: randomUUID(), paymentMethod: 'transfer' };
  const legacy = { ...order, id: randomUUID() };
  for (const input of [cash, transfer, legacy]) {
    const receipt = { id: input.id, status: 'received' };
    assert.deepEqual(await request(input), receipt);
    assert.deepEqual(await request(input), receipt);
  }
  for (const input of [
    { ...cash, paymentMethod: 'transfer' }, order, { ...legacy, paymentMethod: 'cash' },
    { ...cash, paymentConfirmed: true }, { ...cash, paid: true },
    ...[null, true, 'card', 'other', 'Cash', '', 'transfer ', 1, {}, ['cash']].map(paymentMethod => ({...order, paymentMethod})),
  ]) await assert.rejects(request(input), {code: 'P0001'});
  await assert.rejects(find(cash.id), {code: '42501'});

  await db.exec('reset role');
  for (const table of ['web_orders', 'web_order_items', 'web_order_events']) {
    const key = table === 'web_orders' ? 'id' : 'order_id';
    assert.equal(await scalar('select count(*)::int from ' + table + ' where ' + key + '<>$1', [previous]), 3);
  }
  assert.equal(await scalar("select count(*)::int from web_orders where status <> 'pending' or sale_id is not null"), 0);
  await db.exec('set role anon');
  await assert.rejects(find(cash.id), {code: '42501'});
  await db.exec("reset role; set role authenticated; set request.jwt.claim.role='sales'");
  await assert.rejects(find(cash.id), {code: '42501'});
  await assert.rejects(read(), {code: '42501'});
  await assert.rejects(request(cash), {code: '42501'});
  await db.exec("set request.jwt.claim.role='admin'");
  await assert.rejects(db.query('select * from web_orders'), {code: '42501'});
  const orders = await read();
  for (const input of [cash, transfer, legacy]) {
    const result = orders.find(x => x.id === input.id);
    assert.equal(result.payment_method, input.paymentMethod ?? null);
    assert.equal(result.address, order.address);
    assert.equal(result.total_minor, order.expectedTotalMinor);
    assert.equal(result.items[0].variant_id, variantId);
    assert.deepEqual(await find(input.id), [result]);
  }
  assert.deepEqual(await find(randomUUID()), []);
  await db.exec(`reset role;
    insert into web_orders (id,customer_name,phone,address,total_minor,created_at)
    select gen_random_uuid(),'Prueba','8095550123','Dirección de prueba',25025,now()+interval '1 hour' from generate_series(1,150);
    set role authenticated; set request.jwt.claim.role='owner'`);
  const recent = await read();
  assert.equal(recent.length, 150);
  assert.ok(!recent.some(x => x.id === transfer.id));
  assert.deepEqual(await find(transfer.id), [orders.find(x => x.id === transfer.id)]);
  assert.equal((await find(previous))[0].payment_method, null);
});

test('order Edge accepts both choices and legacy clients without forwarding other payment claims', async t => {
  const sent = [];
  let handler;
  const base = 'https://local.invalid';
  globalThis.Deno = {
    serve: callback => { handler = callback; },
    env: { get: key => ({ SUPABASE_URL: base, SUPABASE_SERVICE_ROLE_KEY: 'test-only' })[key] },
  };
  t.after(() => { delete globalThis.Deno; });
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, base + '/rest/v1/rpc/storefront_request_order_v1');
    const { order_data: body } = JSON.parse(init.body);
    sent.push(body);
    return Response.json({ id: body.id, status: 'received' });
  });
  await import('../functions/storefront-orders-v1/index.ts');
  const send = input => handler(new Request(base + '/functions/v1/storefront-orders-v1', {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(input),
  }));
  for (const data of [order, {...order, paymentMethod: 'transfer'}, {...order, paymentMethod: 'cash'}]) {
    const response = await send(data);
    assert.equal(response.status, 202);
    assert.deepEqual(await response.json(), { id: order.id, status: 'received' });
    assert.deepEqual(sent.pop(), data);
  }
  for (const fields of [
    {paymentConfirmed: true}, {payment_method: 'cash'}, {paymentMethod: 'cash', paid: true},
    ...[null, true, 'card', '', 'cash ', 'other', 1, {}, ['transfer']].map(paymentMethod => ({paymentMethod})),
  ]) assert.equal((await send({...order, ...fields})).status, 400);
  assert.deepEqual(sent, []);
});
