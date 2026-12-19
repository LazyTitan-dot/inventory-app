import { describe, expect, it } from 'vitest';
import { fullOrderReference, matchesOrderReference, webPaymentLabel } from './webOrders';

const id = 'da01cf70-1bb7-4c7f-82ea-4123456789ab';

describe('web order references', () => {
  it('extracts the canonical reference from a pasted WhatsApp message or compact ID', () => {
    for (const text of [
      id,
      '  Referencia: ' + id.toUpperCase() + '  ',
      'Número de confirmación: ' + id.replaceAll('-', ''),
      'Hola, ya envié mi solicitud de pedido.\nNúmero de confirmación: ' + id + '\n\n1 × TV · 55″',
    ]) expect(fullOrderReference(text)).toBe(id);
  });

  it('never sends a partial reference, trailing digits or contact data to historical search', () => {
    for (const text of ['', 'da01cf70', '1bb7-4c7f', id + 'a', '0809-555-0100', 'Calle de prueba']) {
      expect(fullOrderReference(text)).toBeNull();
    }
  });

  it('supports partial UUIDs in the list including uppercase, spaces, separators and prefixes', () => {
    for (const text of ['', '  ', 'DA01CF70', '#1bb7-4c7f', '1bb7 4C7F', 'Referencia: ' + id, 'Número de confirmación: #789AB']) {
      expect(matchesOrderReference(id, text)).toBe(true);
    }
    for (const text of ['not-a-ref', '-', '99999999', id.slice(0, -1) + '1']) {
      expect(matchesOrderReference(id, text)).toBe(false);
    }
  });
});

describe('web order payment preference', () => {
  const pickup = 'Retiro en tienda. Coordinar punto y horario por WhatsApp.';
  const local = 'Entrega en Santo Domingo: Calle de prueba';
  const outside = 'Fuera de Santo Domingo (envío por cotizar): Calle de prueba';
  it('keeps the customer choice distinct from confirmed collection', () => {
    expect(webPaymentLabel('transfer', pickup)).toBe('Transferencia bancaria');
    expect(webPaymentLabel('transfer', local)).toBe('Transferencia bancaria');
    expect(webPaymentLabel('cash', pickup)).toBe('Efectivo al retirar');
    for (const location of [local, outside, local + ', Retiro en tienda.']) {
      expect(webPaymentLabel('cash', location)).toBe('Efectivo contra entrega');
    }
  });
  it('avoids inventing a preference for older orders', () => {
    expect(webPaymentLabel(null, local)).toBe('Sin especificar');
    expect(webPaymentLabel(undefined, pickup)).toBe('Sin especificar');
  });
});
