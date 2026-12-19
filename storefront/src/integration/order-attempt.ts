import type { Payment } from '../components/orderFulfillment';

// One attempt belongs to the shopping session, above both responsive forms.
// Keep only a random id in tab storage. A lost response must never turn a
// retry into a new order. The server compares the full payload for this id.
export type OrderItem = { variantId: string; quantity: number; priceMinor: number };
export type OrderInput = {
  name: string;
  phone: string;
  email: string;
  address: string;
  paymentMethod: Payment;
  items: OrderItem[];
  expectedTotalMinor: number;
};
export type OrderResult =
  | { status: 'busy' | 'unknown' | 'invalid' | 'conflict' | 'limited' | 'review' }
  | { status: 'received'; id: string };

const key = 'sml.pendingOrder.v1';
export function readOrderReference(storageKey: string) {
  try {
    const id = window.sessionStorage.getItem(storageKey);
    if (id && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id))
      return id;
  } catch { /* Storage can be disabled. */ }
}
function persist(id: string) {
  try {
    window.sessionStorage.setItem(key, id);
  } catch { /* The in-memory id still protects retries within this session. */ }
}

export function createOrderAttempt() {
  let id = readOrderReference(key);
  let pending = false;
  // Never write the submitted payload to storage. After a reload the server
  // can still identify the original order with the stored reference.
  let unresolvedBody: string | undefined;
  function clear() {
    try {
      if (id && window.sessionStorage.getItem(key) === id) window.sessionStorage.removeItem(key);
    } catch { /* The in-memory state is sufficient for this page. */ }
    id = undefined;
    unresolvedBody = undefined;
  }
  return {
    get reference() { return id; },
    get hasSnapshot() { return unresolvedBody !== undefined; },
    get pending() { return pending; },
    async send(input: OrderInput, request: typeof fetch = fetch): Promise<OrderResult> {
      if (pending) return { status: 'busy' };
      const body = JSON.stringify(input);
      if (unresolvedBody && body !== unresolvedBody) return { status: 'review' };
      id ??= readOrderReference(key);
      const retry = id !== undefined;
      pending = true;
      try {
        id ??= crypto.randomUUID();
        persist(id);
        if (!retry) unresolvedBody = body;
        const response = await request('/api/orders/v1', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          signal: AbortSignal.timeout(20000),
          body: JSON.stringify({ ...input, id }),
        });
        if (response.status === 202) {
          const acknowledgement = await response.json();
          if (acknowledgement?.id !== id || acknowledgement.status !== 'received')
            return { status: 'unknown' };
          const received = id;
          clear();
          return { status: 'received', id: received };
        }
        if ([400, 409, 413, 429].includes(response.status)) {
          // An invalid request may never have reached the database. It
          // cannot settle a previous attempt whose response was lost.
          if (retry && (response.status === 400 || response.status === 413))
            return { status: 'review' };
          // A temporarily throttled retry must still use its original id.
          if (retry && response.status === 429) return { status: 'limited' };
          clear();
          if (response.status === 409) return { status: 'conflict' };
          return { status: response.status === 429 ? 'limited' : 'invalid' };
        }
        return { status: 'unknown' };
      } catch {
        return { status: 'unknown' };
      } finally {
        pending = false;
      }
    },
  };
}

export function afterReceipt(cart: ReadonlyMap<string, number>, items: readonly OrderItem[]) {
  const next = new Map(cart);
  for (const { variantId, quantity } of items) {
    const left = (next.get(variantId) ?? 0) - quantity;
    if (left > 0) next.set(variantId, left);
    else next.delete(variantId);
  }
  return next;
}
