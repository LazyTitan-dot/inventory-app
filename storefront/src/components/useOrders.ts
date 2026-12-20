import { useCallback, useRef, useState } from 'react';
import type { Product } from '../data/contracts';
import { createOrderAttempt, readOrderReference, type OrderItem, type OrderInput } from '../integration/order-attempt';
import type { Fulfillment, Payment } from './orderFulfillment';
import { recordStoreEvent } from '../integration/metrics';

type Receipt = {
  id: string;
  lines: (OrderItem & { brand: string; name: string; variant: string })[];
  total: number;
  fulfillment: Fulfillment;
  payment: Payment;
};

// Kept separate from the retry id. A restored number is only a lookup aid,
// never proof of payment or permission to resend an acknowledged order.
const receivedKey = 'sml.receivedOrder.v1';
function rememberReceipt(id?: string) {
  try {
    if (id) window.sessionStorage.setItem(receivedKey, id);
    else window.sessionStorage.removeItem(receivedKey);
  } catch { /* The in-memory receipt still works without browser storage. */ }
}

// One owner above both responsive checkout forms and the replaceable catalog.
export function useOrders(
  acknowledge: (items: readonly OrderItem[]) => void,
  refreshCart: () => Promise<void>,
) {
  const [attempt] = useState(createOrderAttempt);
  const [phase, setPhase] = useState<'idle' | 'sending' | 'conflict' | 'reviewing'>('idle');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Receipt>();
  const [recoveredReference, setRecoveredReference] = useState(() =>
    attempt.reference ? undefined : readOrderReference(receivedKey));
  const submitted = useRef<Omit<Receipt, 'id'> | null>(null);
  const outstanding = useRef<OrderItem[]>([]);
  const dismiss = useCallback(() => {
    rememberReceipt();
    setRecoveredReference(undefined);
    setReceipt(undefined);
  }, []);

  function cartChanged(cart: ReadonlyMap<string, number>) {
    // Removing a submitted unit and adding another one before the response
    // must not cause that newer unit to be counted as part of the order.
    for (const item of outstanding.current)
      item.quantity = Math.min(item.quantity, cart.get(item.variantId) ?? 0);
    if (cart.size && (receipt || recoveredReference)) dismiss();
  }

  async function review() {
    if (phase !== 'conflict') return;
    setPhase('reviewing');
    try {
      await refreshCart();
      setError('');
      setPhase('idle');
    } catch {
      setPhase('conflict');
    }
  }

  async function submit(input: OrderInput, products: readonly Product[], fulfillment: Fulfillment) {
    if (attempt.pending || phase !== 'idle' || receipt) return;
    if (recoveredReference) dismiss();
    // Keep display data from the first send even if a retry sees new labels.
    if (!attempt.hasSnapshot || !submitted.current) {
      submitted.current = {
        lines: input.items.map((item, index) => ({
          ...item,
          brand: products[index].brand,
          name: products[index].name,
          variant: products[index].variantName ?? '',
        })),
        total: input.expectedTotalMinor,
        fulfillment,
        payment: input.paymentMethod,
      };
      outstanding.current = input.items.map(item => ({ ...item }));
    }
    setPhase('sending');
    setError('');
    const result = await attempt.send(input);
    if (result.status === 'conflict') {
      setPhase('conflict');
      setError('El precio o las existencias cambiaron. Actualiza tu carrito antes de enviar la solicitud.');
      return;
    }
    setPhase('idle');
    switch (result.status) {
      case 'received':
        rememberReceipt(result.id);
        acknowledge(outstanding.current);
        outstanding.current = [];
        setReceipt({ id: result.id, ...submitted.current });
        submitted.current = null;
        recordStoreEvent('order_received');
        break;
      case 'limited':
        setError('Hay demasiadas solicitudes. Inténtalo más tarde.');
        break;
      case 'invalid':
        setError('Revisa los datos del pedido antes de volver a enviarlo.');
        break;
      case 'unknown':
      case 'review':
        setError('No se pudo confirmar la recepción. Reintenta con los mismos datos y la misma forma de pago o consulta por WhatsApp antes de hacer otro pedido.' +
          (attempt.reference ? ' Referencia ' + attempt.reference : ''));
        break;
    }
  }

  return { phase, error, receipt, recoveredReference, pendingReference: attempt.reference, submit, review, dismiss, cartChanged };
}
