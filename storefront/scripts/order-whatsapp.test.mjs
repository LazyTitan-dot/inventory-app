import assert from 'node:assert/strict';
import test from 'node:test';
import { brandedPurchaseName } from '../src/data/product-facts.ts';
import { orderWhatsApp, paymentLabel } from '../src/components/orderFulfillment.ts';

const items = [
  { quantity: 2, name: 'Televisor OLED · 65″', amount: 'RD$ 20,000.50' },
  { quantity: 1, name: 'Teléfono · Azul & plata\n256 GB', amount: 'RD$ 6,100.00' },
];
const total = 'RD$ 26,100.50';
const summary = [
  '2 × Televisor OLED · 65″ — RD$ 20,000.50',
  '1 × Teléfono · Azul & plata 256 GB — RD$ 6,100.00',
  'Total de productos: ' + total,
].join('\n');
const address = 'Calle de prueba #4, Apto. 3 + B, Sector Ñ, Santiago, Código postal: 51000';
const chat = { step: 'payment', address, fulfillment: 'outside', payment: 'cash' };
const message = details => orderWhatsApp(items, total, details);

test('WhatsApp includes the whole brand once, even when LG occurs inside a word or model', () => {
  for (const [brand, name, variant, expected] of [
    ['LG', 'KSTK4 · Kit de apilamiento de 27 pulgadas', 'Kit de apilamiento de 27 pulgadas', 'LG KSTK4 · Kit de apilamiento de 27 pulgadas'],
    ['LG', 'DLG7001W', 'Secadora de 7.3 pies³ · gas', 'LG DLG7001W · Secadora de 7.3 pies³ · gas'],
    ['Samsung', 'Televisor SAMSUNG U8000H', '65″ · Nuevo', 'Televisor SAMSUNG U8000H · 65″ · Nuevo'],
  ]) {
    const line = { quantity: 1, name: brandedPurchaseName(brand, name, variant), amount: total };
    for (const step of [chat, { ...chat, step: 'receipt', id: 'test' }]) {
      assert.ok(orderWhatsApp([line], total, step).includes('1 × ' + expected + ' — ' + total));
    }
  }
});

test('reloading a receipt can only share its number, never a different cart', () => {
  const id = '6998a1d1-dfc7-4171-8fff-70922769b434';
  const text = message({ ...chat, step: 'recovered', id });
  assert.ok(text.includes('Número de confirmación: ' + id));
  assert.doesNotMatch(text, /RD\$|Dirección|Forma de pago|Total de productos|×|pago recibido/i);
});

test('an unresolved request only shares the reference for verification, even with an edited cart', () => {
  const id = 'da01cf70-1bb7-4c7f-82ea-4123456789ab';
  const text = message({ ...chat, step: 'unresolved', id });
  assert.ok(text.includes('Referencia: ' + id));
  assert.match(text, /verificar si recibieron mi solicitud/);
  assert.doesNotMatch(text, /Número de confirmación|Teléfono|Televisor|RD\$|efectivo|transferencia|Dirección|Calle/);
});

test('cart and delivery request help with each item and total without customer details', () => {
  for (const step of ['cart', 'delivery']) {
    const text = message({ ...chat, step });
    assert.ok(text.endsWith(summary));
    assert.match(text, step === 'cart' ? /ayudan con mi carrito/ : /ayudan a completar mi pedido/);
    assert.ok(!text.includes(address));
    assert.doesNotMatch(text, /confirmación|Forma de pago/);
  }
});

test('outside delivery asks for shipping cost and confirmation of cash availability', () => {
  const text = message(chat);
  assert.ok(text.startsWith(summary));
  assert.ok(text.includes('Dirección: ' + address + '\nForma de pago: Efectivo contra entrega'));
  assert.match(text, /por cotizar[\s\S]*cuesta el envío[\s\S]*si puedo pagar en efectivo contra entrega/);
  assert.doesNotMatch(text, /gratis|transferencia|Número de confirmación/);
});

test('payment prompt works before selection and updates for a local bank transfer', () => {
  const local = { ...chat, fulfillment: 'santo-domingo', address: 'Calle de prueba, Distrito Nacional' };
  const question = message({ ...local, payment: null });
  assert.match(question, /qué formas de pago están disponibles/);
  assert.doesNotMatch(question, /transferencia|efectivo/);
  const text = message({ ...local, payment: 'transfer' });
  assert.ok(text.startsWith(summary));
  assert.match(text, /gratis en Santo Domingo[\s\S]*Transferencia bancaria[\s\S]*datos para la transferencia/);
  assert.doesNotMatch(text, /efectivo|cotizar/);
});

test('pickup never includes a previous delivery address or a shipping quote', () => {
  for (const payment of ['cash', 'transfer']) {
    const text = message({ ...chat, payment, fulfillment: 'pickup' });
    assert.ok(text.includes(paymentLabel(payment, 'pickup')));
    assert.match(text, payment === 'cash' ? /retirar y pagar en efectivo/ : /transferencia bancaria/);
    assert.ok(!text.includes(address));
    assert.doesNotMatch(text, /Dirección|entrega|envío/);
  }
});

test('only the receipt includes the full reference with a summary and no street address', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const text = message({ ...chat, step: 'receipt', id });
  assert.ok(text.includes('Número de confirmación: ' + id + '\n\n' + summary));
  assert.ok(text.includes('Forma de pago: Efectivo contra entrega'));
  assert.ok(!text.includes(address));
  assert.doesNotMatch(text, /pago confirmado|pagado/i);
});
