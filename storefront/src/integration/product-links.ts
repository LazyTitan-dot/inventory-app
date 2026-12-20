import type { Product } from '../data/contracts';

// Public links must agree in server HTML and the browser, even when a
// customer returns to a saved cart using the original Vercel address.
export function publicStoreOrigin(configured?: string) {
  if (!configured) return 'https://s-mart-living-storefront.vercel.app';
  const url = new URL(configured);
  if (url.protocol !== 'https:' || url.port || !url.hostname.includes('.') ||
      (configured !== url.origin && configured !== url.origin + '/')) {
    throw new Error('NEXT_PUBLIC_STOREFRONT_ORIGIN must be a lowercase HTTPS origin without a path');
  }
  return url.origin;
}

export const storeOrigin = publicStoreOrigin(process.env.NEXT_PUBLIC_STOREFRONT_ORIGIN);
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
