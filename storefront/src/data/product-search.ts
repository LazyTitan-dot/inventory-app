import type { Product } from './contracts';

export function normalizedProductSearch(input: string): string {
  return input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d)[,.](?=\d{3}(?:\D|$))/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

function searchable(p: Product) {
  return normalizedProductSearch(
    [p.brand, p.model, p.name, p.variantName, p.spec, p.cat, p.tag].filter(Boolean).join(' '),
  );
}

export function productMatchesSearch(product: Product, query: string): boolean {
  const tokens = normalizedProductSearch(query).split(' ').filter(Boolean);
  if (!tokens.length) return true;
  const words = searchable(product).split(' ');
  // A shared TV description may list every size. Prefer the actual variant's
  // own title/label for screen sizes, so 55 does not suggest 50 or 65.
  const tv = normalizedProductSearch(product.cat).includes('televisor');
  const variantSizes = Array.from(
    [product.variantName, product.name].filter(Boolean).join(' ').matchAll(/\b(\d{2,3})\s*(?:["″”]|pulgadas?\b)/gi),
    (match) => match[1],
  );
  return tokens.every((token) => {
    if (/^\d+$/.test(token)) {
      if (tv && variantSizes.length && Number(token) >= 19 && Number(token) <= 120)
        return variantSizes.includes(token);
      return words.includes(token);
    }
    return words.some((word) => word.includes(token));
  });
}

export function productSearchMatches(products: readonly Product[], query: string, limit = 5): Product[] {
  const norm = normalizedProductSearch(query);
  if (norm.length < 2) return [];
  return products.filter((product) => productMatchesSearch(product, norm))
    .sort((a, b) => {
      const rank = (p: Product) => {
        const title = normalizedProductSearch(`${p.brand} ${p.name}`);
        return Number(title.startsWith(norm)) * 3 + Number(searchable(p).includes(norm)) * 2 + Number(p.available);
      };
      return rank(b) - rank(a);
    }).slice(0, limit);
}
