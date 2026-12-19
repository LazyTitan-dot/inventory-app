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

// Keep the existing Pedidos web contract: operations sees the choice in the
// delivery field. A pickup never contains a customer address or coordinates.
export function orderDeliveryDetails(method: Fulfillment, address: string, point = '') {
  if (method === 'pickup') return 'Retiro en tienda. Coordinar punto y horario por WhatsApp.';
  const prefix = method === 'outside'
    ? 'Fuera de Santo Domingo (envío por cotizar): '
    : 'Entrega en Santo Domingo: ';
  return prefix + address.trim() + point;
}
