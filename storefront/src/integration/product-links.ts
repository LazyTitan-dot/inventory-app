import type { Product } from '../data/contracts';
export const storeOrigin = 'https://s-mart-living-storefront.vercel.app';
export const validSlug = (slug: string) => slug.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
export function productPath(p: Product, products: readonly Product[] = []): string | null {
  return variantPath(p, products.some(other => other.id !== p.id && other.slug === p.slug));
}
// A public variant identifier disambiguates any shared product slug.
export function variantPath(p: Product, duplicate: boolean): string | null {
  if (!p.slug || !validSlug(p.slug)) return null;
  return '/producto/' + p.slug + (duplicate ? '?variante=' + encodeURIComponent(p.id) : '');
}
export function productAtPath<T extends Product>(path: string, products: readonly T[]): T | undefined {
  const url = new URL(path, storeOrigin);
  const slug = /^\/producto\/([a-z0-9-]+)\/?$/.exec(url.pathname)?.[1];
  if (!slug || !validSlug(slug)) return undefined;
  const id = url.searchParams.get('variante');
  return products.find(p => p.slug === slug && (!id || p.id === id));
}
