import type { Product } from './contracts';

const editorial = [
  { name: 'Celulares', image: '/editorial/cat-phone.png' },
  { name: 'Televisores', image: '/editorial/cat-tv.png' },
  { name: 'Aires', image: '/editorial/cat-air.png' },
  { name: 'Neveras', image: '/editorial/cat-fridge.png' },
  { name: 'Estufa', image: '/editorial/cat-stove.png' },
];
const preferredBrands = ['Samsung', 'LG', 'Hisense', 'Whirlpool', 'Frigidaire'];

function categoryFor(p: Product) {
  const category = p.cat.trim() || 'Otros';
  if (category !== 'Otros') return category;
  // Only infer a missing family from a product or variant label. Accessories
  // can mention a compatible appliance in their description or name.
  const label = [p.variantName, p.name].join(' · ');
  if (/(?:^|·)\s*secadoras?\b/i.test(label)) return 'Secadoras';
  if (/(?:^|·)\s*lavavajillas\b/i.test(label)) return 'Lavavajillas';
  return category;
}

const cleanBrand = (name: string) => name.trim().replace(/\s+/g, ' ');
function brandLabels(products: readonly Product[]) {
  const labels = new Map<string, string>();
  for (const p of products) {
    const brand = cleanBrand(p.brand);
    const key = brand.toLowerCase();
    if (brand && !labels.has(key)) labels.set(key, brand);
  }
  for (const brand of preferredBrands) {
    const key = brand.toLowerCase();
    if (labels.has(key)) labels.set(key, brand);
  }
  return labels;
}

// Some public descriptions end with dated pricing or internal intake notes.
// Keep the actual item disclosure, and use the live price and warranty fields.
function publicDescription(p: Product) {
  const spec = p.spec ?? '';
  if (p.cat === 'Celulares' && /Precio retail RD\$.*batería pendientes de verificación por unidad/i.test(spec)) {
    const description = spec.split(/Precio retail RD\$/i, 1)[0].trim();
    return [description, 'Confirma el grado, la salud de la batería y los accesorios de esta unidad antes de comprar.']
      .filter(Boolean).join(' ');
  }
  return spec.replace(/\s*Precio de venta por conjunto completo:\s*RD\$[\d,.]+\s*$/i, '').trim();
}

// Apply display labels only after validation of the published public feed.
// Preserve every variant, publication flag, price, image and its position.
export function storefrontProducts<T extends Product>(products: readonly T[]): T[] {
  const labels = brandLabels(products);
  return products.map((p) => ({
    ...p,
    cat: categoryFor(p),
    ...(p.spec ? { spec: publicDescription(p) } : {}),
    brand: labels.get(cleanBrand(p.brand).toLowerCase()) ?? '',
  }));
}

export function categoryCards(products: readonly Product[]) {
  const covers = new Map<string, string>();
  for (const p of products) {
    const category = categoryFor(p);
    if (!covers.has(category)) covers.set(category, p.img);
  }
  const cards = editorial.filter(c => covers.has(c.name));
  for (const card of cards) covers.delete(card.name);
  for (const [name, image] of covers) cards.push({ name, image });
  return cards.map(card => ({ ...card, label: card.name }));
}

export function featuredBrands(products: readonly Product[]) {
  const labels = brandLabels(products);
  const first = preferredBrands.filter(name => labels.has(name.toLowerCase()));
  for (const name of first) labels.delete(name.toLowerCase());
  return [...first, ...labels.values()];
}
