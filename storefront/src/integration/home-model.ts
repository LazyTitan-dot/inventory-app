import type { Product } from '../data/contracts';
import { productMatchesSearch } from '../data/product-search';
import type { Route } from './controller';
export function homeRoute(
  p: Record<string, unknown>,
): { route: Route; value?: string } | undefined {
  if (typeof p['data-filter'] === 'string') return { route: 'category', value: p['data-filter'] };
  if (p['data-scroll'] === 'products') return { route: 'category', value: 'Todos' };
  const d = p['data-dialog'];
  if (d === 'carrito' || d === 'favoritos' || d === 'ofertas') return { route: d };
  const t = p['data-mobiletab'];
  if (t === 'categorias') return { route: 'category', value: 'Todos' };
  if (t === 'carrito' || t === 'ofertas') return { route: t, value: 'Todos' };
  return undefined;
}
export function homeItems<T extends { id: string }>(
  products: readonly T[],
  term: string,
  catalog: readonly Product[],
): T[] {
  if (!term.trim()) return [...products];
  // Home cards omit the model and specs. Match against the full variant but
  // preserve the featured subset and its original ordering.
  const matching = new Set(catalog.filter((p) => productMatchesSearch(p, term)).map((p) => p.id));
  return products.filter((p) => matching.has(p.id));
}
