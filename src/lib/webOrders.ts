type WebPayment = 'cash' | 'transfer' | null;

export function webPaymentLabel(method: WebPayment | undefined, address: string) {
  if (method === 'transfer') return 'Transferencia bancaria';
  if (method === 'cash') {
    // The checkout always writes this prefix for pickup, never for a street address.
    return address.startsWith('Retiro en tienda.') ? 'Efectivo al retirar' : 'Efectivo contra entrega';
  }
  return 'Sin especificar';
}

// Accept either a bare UUID or the reference copied from a WhatsApp confirmation.
// Only this canonical UUID may be sent to the historical lookup.
export function fullOrderReference(value: string) {
  const match = value.match(/\b([a-f\d]{8})-?([a-f\d]{4})-?([a-f\d]{4})-?([a-f\d]{4})-?([a-f\d]{12})\b/i);
  return match ? match.slice(1).join('-').toLowerCase() : null;
}

export function matchesOrderReference(id: string, search: string) {
  if (!search.trim()) return true;
  const fragment = search.trim().replace(/^(?:referencia(?: del pedido)?|n[úu]mero de confirmaci[óo]n)\s*:?\s*/i, '')
    .replace(/^#/, '').replace(/[\s-]/g, '').toLowerCase();
  return fragment.length > 0 && id.toLowerCase().replaceAll('-', '').includes(fragment);
}
