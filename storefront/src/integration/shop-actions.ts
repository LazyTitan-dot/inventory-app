import { facetKeys, productFacets, type FacetKey, type Facets } from './catalog-facets';
import { productMatchesSearch } from '../data/product-search';
import type { Product } from '../data/contracts';
export interface Filters {
  cat: string;
  brands: readonly string[];
  facets?: Facets;
  minimum: number;
  budget: number;
  onlyAvailable: boolean;
  offers: boolean;
  sort: string;
  search: string;
}
export type CheckoutAction = 'cart' | 'catalog';
export type NativeAction =
  | { type: 'catalog-search'; value: string }
  | { type: 'catalog-budget'; minimum: number; value: number }
  | { type: 'catalog-stock' | 'catalog-offer'; value: boolean }
  | { type: 'catalog-sort'; value: string }
  | { type: 'shop-dialog'; kind: string }
  | { type: 'shop-dialog-close' }
  | { type: 'shop-sheet'; action: 'open' | 'close' | 'apply' | 'reset' }
  | { type: 'detail-gallery'; index: number }
  | { type: 'detail-quantity'; delta: number }
  | { type: 'catalog-view'; value: 'grid' | 'list' }
  | { type: 'catalog-clear-search' }
  | { type: 'brand'; brand: string; selected: boolean }
  | { type: 'catalog-facet'; key: FacetKey; value?: string }
  | { type: 'category'; category: string }
  | { type: 'filter-remove'; key: string }
  | { type: 'filter-reset' }
  | { type: 'favorite'; id: string }
  | { type: 'product'; id: string; assistant?: boolean }
  | { type: 'detail-variant'; id: string }
  | { type: 'detail-back' }
  | { type: 'detail-zoom' }
  | { type: 'detail-save' }
  | { type: 'detail-add' }
  | { type: 'card-add'; id: string }
  | { type: 'checkout'; action: CheckoutAction }
  | { type: 'cart-quantity'; id: string; delta: -1 | 1 }
  | { type: 'cart-remove'; id: string };
export type NativeDispatch = (action: NativeAction, source: HTMLElement) => void;
export const normalize = (v: unknown) =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
export function selectProducts<T extends Product>(products: readonly T[], f: Filters) {
  const activeFacets = facetKeys.filter((key) => f.facets?.[key]);
  const result = products.filter((p) => {
    const specs = activeFacets.length ? productFacets(p) : {};
    return (
      (f.cat === 'Todos' || p.cat === f.cat) &&
      (!f.brands?.length || f.brands.includes(p.brand)) &&
      p.price >= f.minimum && p.price <= f.budget &&
      (!f.onlyAvailable || p.available) &&
      (!f.offers || p.offer) &&
      activeFacets.every((key) => specs[key] === f.facets?.[key]) &&
      productMatchesSearch(p, f.search)
    );
  });
  if (f.sort === 'featured') {
    // The feed already carries the Inventory Manager positions. The stable
    // partition keeps that ordering within the featured and regular groups.
    result.sort((a, b) => Number(b.featured === true) - Number(a.featured === true));
  } else if (f.sort === 'newest') {
    const stamp = (p: Product) => {
      const time = p.publishedAt ? Date.parse(p.publishedAt) : Number.NaN;
      return Number.isFinite(time) ? time : Number.NEGATIVE_INFINITY;
    };
    result.sort((a, b) => (stamp(b) - stamp(a)) || 0);
  }
  else if (f.sort === 'priceAsc') result.sort((a, b) => a.price - b.price);
  else if (f.sort === 'priceDesc') result.sort((a, b) => b.price - a.price);
  else if (f.sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return result;
}
export function brandsFor(products: readonly Product[], category: string) {
  return [
    ...new Set(
      products.filter((p) => p.brand && (category === 'Todos' || p.cat === category)).map((p) => p.brand),
    ),
  ].sort((a, b) => a.localeCompare(b, 'es'));
}
export function changeBrand(brands: readonly string[], brand: string, selected: boolean) {
  return selected ? [...new Set([...brands, brand])] : brands.filter((x) => x !== brand);
}
export const changeQuantity = (quantity: number, delta: number) =>
  Math.min(9, Math.max(1, quantity + delta));
