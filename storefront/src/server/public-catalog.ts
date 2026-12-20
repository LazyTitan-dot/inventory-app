import { cache } from 'react';
import { catalogOrigin } from './catalog-origin';
import { validateSnapshot } from '../data/commercial/repository';
import { storefrontProducts } from '../data/editorial';

// Share one validated snapshot between metadata, visible HTML and structured
// data within a single request. A new page request always reads publication.
export const publicCatalog = cache(async () => {
  const response = await fetch(catalogOrigin + 'products', {
    cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(12000),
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
