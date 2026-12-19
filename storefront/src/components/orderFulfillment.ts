export const storeWhatsApp = {
  number: '809-910-1481',
  url: 'https://wa.me/18099101481',
} as const;

export const responseByWhatsApp = 'Te respondemos por WhatsApp en menos de una hora.';

export const productPaymentTerms = 'En Santo Domingo puedes pagar por transferencia o en efectivo contra entrega. También puedes coordinar un retiro. Fuera de Santo Domingo aceptamos transferencias. Antes de facturar, confirmamos el costo del envío y si puedes pagar contra entrega.';

export const fulfillmentOptions = [
  { id: 'santo-domingo', title: 'Entrega en Santo Domingo', detail: 'Gratis en todo Santo Domingo.' },
  { id: 'outside', title: 'Envío fuera de Santo Domingo', detail: 'Te cotizamos por WhatsApp. Podemos usar un courier nacional.' },
  { id: 'pickup', title: 'Pasar a retirar', detail: 'Coordinamos el punto y el horario por WhatsApp.' },
] as const;

export type Fulfillment = typeof fulfillmentOptions[number]['id'];
export type Payment = 'transfer' | 'cash';

export function paymentLabel(payment: Payment, fulfillment: Fulfillment | null) {
  if (payment === 'transfer') return 'Transferencia bancaria';
  return fulfillment === 'pickup' ? 'Efectivo al retirar' : 'Efectivo contra entrega';
}

type OrderChat =
  | { step: 'unresolved'; id: string }
  | { step: 'recovered'; id: string }
  | { step: 'cart' }
  | { step: 'delivery' }
  | { step: 'payment'; fulfillment: Fulfillment; address: string; payment: Payment | null }
  | { step: 'receipt'; fulfillment: Fulfillment; id: string; payment: Payment };

// One line per item and fixed labels keep the draft readable in WhatsApp and
// distinguish a request for help from a server-acknowledged order.
export function orderWhatsApp(
  lines: { quantity: number; name: string; amount: string }[], total: string, chat: OrderChat,
) {
  // A lost response can leave a stored reference even after a reload. The
  // current cart, delivery details and payment may no longer match that order.
  if (chat.step === 'unresolved') return [
    'Hola, no recibí la confirmación de mi pedido.',
    'Referencia: ' + chat.id,
    '¿Pueden verificar si recibieron mi solicitud antes de que vuelva a enviarla o haga un pago?',
  ].join('\n');
  if (chat.step === 'recovered') return [
    'Hola, quiero consultar mi solicitud de pedido.',
    'Número de confirmación: ' + chat.id,
    '¿Me confirman el estado de mi solicitud y los próximos pasos?',
  ].join('\n');
  const clean = (value: string) => value.replace(/\s+/g, ' ').trim();
  const summary = [
    ...lines.map(line => `${line.quantity} × ${clean(line.name)} — ${line.amount}`),
    'Total de productos: ' + total,
  ].join('\n');
  if (chat.step === 'cart') return 'Hola, ¿me ayudan con mi carrito?\n\n' + summary;
  if (chat.step === 'delivery') return 'Hola, ¿me ayudan a completar mi pedido?\n\n' + summary;
  const { fulfillment, payment } = chat;
  const pickup = fulfillment === 'pickup';
  const outside = fulfillment === 'outside';
  const delivery = pickup ? 'Retiro: punto y horario por coordinar'
    : outside ? 'Envío: fuera de Santo Domingo, por cotizar' : 'Entrega: gratis en Santo Domingo';
  const method = 'Forma de pago: ' + (payment ? paymentLabel(payment, fulfillment) : 'Por elegir');
  if (chat.step === 'receipt') {
    return [
      'Hola, ya envié mi solicitud de pedido.', 'Número de confirmación: ' + chat.id, '',
      summary, '', delivery, method, '', '¿Me confirman la disponibilidad y los próximos pasos?',
    ].join('\n');
  }
  const question = !payment ? '¿Me confirman qué formas de pago están disponibles?'
    : payment === 'transfer' ? '¿Me confirman el total y los datos para la transferencia bancaria?'
    : pickup ? '¿Me confirman dónde y cuándo puedo retirar y pagar en efectivo?'
    : '¿Me confirman si puedo pagar en efectivo contra entrega?';
  return [
    summary, '', delivery, ...(!pickup ? ['Dirección: ' + clean(chat.address)] : []), method, '',
    ...(outside ? ['¿Cuánto cuesta el envío?'] : []), question,
  ].join('\n');
}

// Keep the existing Pedidos web contract: operations sees the choice in the
// delivery field. A pickup never contains a customer address or coordinates.
export function orderDeliveryDetails(method: Fulfillment, address: string, point = '') {
  if (method === 'pickup') return 'Retiro en tienda. Coordinar punto y horario por WhatsApp.';
  const prefix = method === 'outside'
    ? 'Fuera de Santo Domingo (envío por cotizar): '
    : 'Entrega en Santo Domingo: ';
  return prefix + address.trim() + point;
}
