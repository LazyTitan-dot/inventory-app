import { useMemo, useRef, useState } from 'react';
import { initialSession, reduceSession, makeSessionPort } from './session-model';
import type { Session, SessionPort } from './session-model';
import { recordStoreEvent } from './metrics';
export type SessionBridge = SessionPort & { subscribe: (fn: () => void) => () => void };
export function useStoreSession(seed?: Session, saveCart?: (cart: Session['cart']) => void) {
  const [state, setState] = useState(() => seed ?? initialSession());
  const current = useRef(state);
  const persist = useRef(saveCart);
  persist.current = saveCart;
  const listeners = useRef(new Set<() => void>());
  const bridge = useMemo(
    () => ({
      ...makeSessionPort(
        () => current.current,
        (a) => {
          const next = reduceSession(current.current, a);
          if (next !== current.current) {
            const cartChanged = next.cart !== current.current.cart;
            // One transition per newly added variant, regardless of units.
            const added = a.type === 'cart-set' && !current.current.cart.has(a.id);
            current.current = next;
            if (cartChanged) persist.current?.(next.cart);
            if (added) recordStoreEvent('add_to_cart');
            setState(next);
            listeners.current.forEach((fn) => fn());
          }
        },
      ),
      subscribe: (fn: () => void) => {
        listeners.current.add(fn);
        return () => {
          listeners.current.delete(fn);
        };
      },
    }),
    [],
  );
  return { state, bridge };
}
