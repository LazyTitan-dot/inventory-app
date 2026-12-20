import { cache } from 'react';
import { catalogOrigin } from './catalog-origin';
import type { CommercialSnapshot, CommercialVariant } from '../data/commercial/contract';
import { validateSnapshot } from '../data/commercial/repository';
import { storefrontProducts } from '../data/editorial';

// Share one validated snapshot between metadata, visible HTML and structured
// data within a single request. A new page request always reads publication.
export const publicCatalog = cache(async () => {
  // Bound the wait for first HTML. Both routes can retry in the browser.
  const response = await fetch(catalogOrigin + 'products', {
    cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw Error('Catálogo comercial no disponible');
  const data = await response.json();
  if (data?.mode !== 'commercial-fixture' || !Array.isArray(data.products)) {
    throw Error('Catálogo comercial no disponible');
  }
  const { products } = validateSnapshot({
    mode: 'commercial',
    products: data.products.map((p: Record<string, unknown>) => {
      if (p?.source !== 'commercial-fixture') throw Error('Origen inválido');
      return { ...p, source: 'commercial' };
    }),
  });
  return storefrontProducts(products);
});

// Send only the projected public fields. Keep unusually large feeds out of
// the document and let those clients fetch through the usual catalog route.
export function initialCatalog(products: CommercialVariant[] | null): CommercialSnapshot | undefined {
  if (!products || Buffer.byteLength(JSON.stringify(products)) > 256 * 1024) return;
  return { mode: 'commercial', products };
}
