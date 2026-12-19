import type { Product } from './contracts';

// Keep product codes intact. Only split a number from a recognized unit,
// so AC122CE and U8000H still work as model searches.
export function normalizedProductSearch(input: string): string {
  return input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d)[,.](?=\d{3}(?:\D|$))/g, '$1')
    .replace(/\b(\d{1,3})\s+(\d{3})(?=\s*btu\b)/g, '$1$2')
    .replace(/\b(\d+)\s*["″”]/g, '$1 pulgada ')
    .replace(/\b(\d+)(gb|tb|btu|hz|mp|kg|v|pulg(?:adas?)?|pies?)\b/g, '$1 $2')
    .replace(/\biphone(\d{1,2})\b/g, 'iphone $1')
    .replace(/\ba\/c\b/g, 'aire')
    .replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/\b(?:refrigerador(?:a|es|as)?|frigorificos?|neveras)\b/g, 'nevera')
    .replace(/\b(?:tvs?|televisores|television(?:es)?|teles?)\b/g, 'televisor')
    .replace(/\b(?:pulg|pulgadas|inch|inches)\b/g, 'pulgada')
    .replace(/\b(?:telefonos?|movil(?:es)?|celulares|smartphones?)\b/g, 'celular')
    .replace(/\baires?(?: acondicionados?)?\b/g, 'aire')
    .replace(/\b(?:lavaplatos|lavavajilla|fregaplatos)\b/g, 'lavavajillas')
    .replace(/\b(?:freezers?|frizer(?:es)?|congeladores)\b/g, 'congelador')
    .replace(/\b(secadora|lavadora)s\b/g, '$1');
}

function searchable(p: Product) {
  return normalizedProductSearch(
    [p.brand, p.model, p.name, p.variantName, p.spec, p.cat, p.tag].filter(Boolean).join(' '),
  );
}

function matches(product: Product, text: string, tokens: readonly string[]): boolean {
  const words = text.split(' ');
  // A shared TV description may list every size. Use the actual variant
  // first, then the title, never a sibling size in the common description.
  const tvSize = normalizedProductSearch(product.cat) === 'televisor'
    ? normalizedProductSearch([product.variantName, product.name].join(' ')).match(/\b(\d{2,3}) pulgada\b/)?.[1]
    : undefined;
  const phoneModel = product.cat === 'Celulares'
    ? normalizedProductSearch(product.model || product.name).split(' ') : undefined;
  return tokens.every((token, i) => {
    // Avoid brand and model collisions such as "LG" inside "pulgada",
    // "aire" in "Frigidaire" and "Pro" at the start of "propietario".
    if (token === 'lg' || token === 'aire') return words.includes(token);
    if (phoneModel && /^(pro|max|plus|mini|se)$/.test(token)) return phoneModel.includes(token);
    if (!/^\d+$/.test(token)) return words.some((word) => word.includes(token));
    const unit = tokens[i + 1];
    if (tvSize && unit === 'pulgada') return token === tvSize;
    // Do not match e.g. "iPhone 14 GB" to "iPhone 14 · 128 GB".
    if (/^(gb|tb|btu|hz|mp|kg|v|pulgada|pies?)$/.test(unit))
      return words.some((word, j) => word === token && words[j + 1] === unit);
    // An unqualified generation number must not match a warranty duration.
    if (phoneModel?.includes('iphone') && token.length <= 2) return phoneModel.includes(token);
    if (tvSize && Number(token) >= 19 && Number(token) <= 120) return token === tvSize;
    return words.includes(token);
  });
}

export function productMatchesSearch(product: Product, query: string): boolean {
  const norm = normalizedProductSearch(query);
  return !norm || matches(product, searchable(product), norm.split(' '));
}

export function productSearchMatches(products: readonly Product[], query: string, limit = 5): Product[] {
  const norm = normalizedProductSearch(query);
  if (norm.length < 2) return [];
  const tokens = norm.split(' ');
  return products.flatMap((product) => {
    const text = searchable(product);
    if (!matches(product, text, tokens)) return [];
    const model = normalizedProductSearch(product.model ?? '');
    const title = normalizedProductSearch(`${product.brand} ${product.name}`);
    const rank = Number(model === norm) * 8 + Number(title.startsWith(norm)) * 3
      + Number(text.includes(norm)) * 2 + Number(product.available);
    return [{ product, rank }];
  }).sort((a, b) => b.rank - a.rank).slice(0, limit).map(({ product }) => product);
}
