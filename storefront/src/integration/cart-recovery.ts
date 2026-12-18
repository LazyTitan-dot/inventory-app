// Save only public variant identifiers and quantities in this tab.
// Contact details, address, map coordinates and consent never go into storage.
export const cartStorageKey = 'sml.cart.v1';
const variantId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function decodeCart(raw: string | null): ReadonlyMap<string, number> {
  const cart = new Map<string, number>();
  if (!raw || raw.length > 64000) return cart;
  let rows: unknown;
  try { rows = JSON.parse(raw); } catch { return cart; }
  if (!Array.isArray(rows)) return cart;
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 2) continue;
    const [id, qty] = row;
    if (typeof id === 'string' && variantId.test(id) &&
        Number.isSafeInteger(qty) && qty >= 1 && qty <= 9 && !cart.has(id)) {
      cart.set(id, qty);
    }
  }
  return cart;
}

export function cartFromBrowser(): ReadonlyMap<string, number> {
  try { return decodeCart(window.sessionStorage.getItem(cartStorageKey)); }
  catch { return new Map(); }
}

export function saveCartToBrowser(cart: ReadonlyMap<string, number>): void {
  try {
    if (cart.size) window.sessionStorage.setItem(cartStorageKey, JSON.stringify([...cart]));
    else window.sessionStorage.removeItem(cartStorageKey);
  } catch { /* Private or restricted browsers still have an in-memory cart. */ }
}

export function sameCart(before: ReadonlyMap<string, number>, after: ReadonlyMap<string, number>) {
  return before.size === after.size && [...before].every(([id, qty]) => after.get(id) === qty);
}
