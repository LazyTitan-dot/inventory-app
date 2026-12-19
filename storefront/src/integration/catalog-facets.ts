import type { Product } from '../data/contracts';

export const catalogFromLocation = '__sml_catalog_location__';
export const facetKeys = ['pulgadas', 'btu', 'voltaje', 'capacidad', 'condicion'] as const;
export type FacetKey = (typeof facetKeys)[number];
export type Facets = Partial<Record<FacetKey, string>>;
export const facetTitles: Record<FacetKey, string> = {
  pulgadas: 'Tamaño de pantalla', btu: 'Capacidad de enfriamiento', voltaje: 'Voltaje',
  capacidad: 'Almacenamiento', condicion: 'Condición',
};
export const facetLabel = (key: FacetKey, value: string) => {
  switch (key) {
    case 'pulgadas': return value + '″';
    case 'btu': return Number(value).toLocaleString('en-US') + ' BTU';
    case 'voltaje': return value + ' V';
    case 'capacidad': return Number(value) >= 1024 ? Number(value) / 1024 + ' TB' : value + ' GB';
    case 'condicion': return value === 'nuevo' ? 'Nuevo' : 'Usado';
  }
};
export function facetKeysFor(category: string): readonly FacetKey[] {
  switch (category) {
    case 'Televisores': return ['pulgadas'];
    case 'Aires': return ['btu', 'voltaje'];
    case 'Celulares': return ['capacidad', 'condicion'];
    default: return [];
  }
}
export function productFacets(p: Product): Facets {
  // Variant labels take precedence over general descriptions shared by multiple variants.
  const preferred = [p.variantName, p.name, p.model].filter(Boolean).join(' ');
  if (p.cat === 'Televisores') {
    const inches = preferred.match(/\b(\d{2,3})\s*(?:["″”]|(?:pulgadas?|inches?|inch)\b)/i);
    return inches ? { pulgadas: inches[1] } : {};
  }
  if (p.cat === 'Aires') {
    const input = preferred + ' ' + p.spec;
    const cooling = input.match(/\b(\d{1,3}(?:[,.\s]\d{3})|\d{4,6})\s*BTU\b/i);
    const voltage = input.match(/\b(\d{2,3}(?:\s*[-–/]\s*\d{2,3})?)\s*(?:V(?:AC)?|voltios?|volts?)\b/i);
    const v = voltage?.[1].replace(/\s+/g, '').replace('–', '-');
    return {
      ...(cooling ? { btu: cooling[1].replace(/[^\d]/g, '') } : {}),
      ...(v ? { voltaje: v } : {}),
    };
  }
  if (p.cat === 'Celulares') {
    const mem = preferred.match(/\b(\d{1,4})\s*(GB|TB)\b/i);
    const condition = /\busad[oa]\b/i.test(preferred) ? 'usado' : /\bnuev[oa]\b/i.test(preferred) ? 'nuevo' : undefined;
    return {
      ...(mem ? { capacidad: String(Number(mem[1]) * (mem[2].toUpperCase() === 'TB' ? 1024 : 1)) } : {}),
      ...(condition ? { condicion: condition } : {}),
    };
  }
  return {};
}
export function availableFacetValues(products: readonly Product[], key: FacetKey) {
  return [...new Set(products.flatMap((p) => {
    const value = productFacets(p)[key];
    return value ? [value] : [];
  }))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
}

type CatalogOptions = {
  cat: string; brands: readonly string[]; search: string; sort: string; view: string;
  minimum: number; budget: number; onlyAvailable: boolean; offers: boolean; facets: Facets;
};
const sortFromSlug = { 'mas-nuevo': 'newest', 'precio-asc': 'priceAsc', 'precio-desc': 'priceDesc', 'nombre': 'name' } as const;
export function catalogPath(f: CatalogOptions) {
  const q = new URLSearchParams();
  if (f.cat !== 'Todos') q.set('categoria', f.cat);
  if (f.search.trim()) q.set('q', f.search.trim().slice(0, 120));
  for (const brand of f.brands) q.append('marca', brand);
  if (f.minimum > 0) q.set('precio-min', String(f.minimum));
  if (Number.isFinite(f.budget)) q.set('precio-max', String(f.budget));
  if (f.onlyAvailable) q.set('disponibles', '1');
  if (f.offers) q.set('ofertas', '1');
  for (const [slug, key] of Object.entries(sortFromSlug)) {
    if (f.sort === key) q.set('orden', slug);
  }
  if (f.view === 'grid') q.set('vista', 'cuadricula');
  for (const key of facetKeysFor(f.cat)) if (f.facets[key]) q.set(key, f.facets[key]!);
  const search = q.toString();
  return '/catalogo' + (search ? '?' + search : '');
}
export function catalogOptions(url: string, products: readonly Product[]): CatalogOptions {
  const q = new URL(url, 'https://example.invalid').searchParams;
  const category = q.get('categoria');
  const cat = products.some((p) => p.cat === category) ? category! : 'Todos';
  const subset = products.filter((p) => cat === 'Todos' || p.cat === cat);
  // Resolve legacy links such as ?marca=HIsense to the same displayed filter.
  const labels = new Map(subset.map(p => [p.brand.toLowerCase(), p.brand]));
  const brands = new Set<string>();
  for (const brand of q.getAll('marca')) {
    const label = labels.get(brand.trim().replace(/\s+/g, ' ').toLowerCase());
    if (label) brands.add(label);
  }
  const price = (name: string, fallback: number) => {
    const value = q.get(name);
    return value && /^\d{1,9}(?:\.\d{1,2})?$/.test(value) ? Number(value) : fallback;
  };
  const budget = price('precio-max', Infinity);
  const minimum = price('precio-min', 0);
  const facets: Facets = {};
  for (const key of facetKeysFor(cat)) {
    const value = q.get(key);
    if (value && availableFacetValues(subset, key).includes(value)) facets[key] = value;
  }
  return {
    cat, facets, brands: [...brands],
    search: (q.get('q') ?? '').slice(0, 120), minimum: minimum <= budget ? minimum : 0, budget,
    sort: Object.entries(sortFromSlug).find(([slug]) => slug === q.get('orden'))?.[1] ?? 'featured',
    view: q.get('vista') === 'cuadricula' ? 'grid' : 'list',
    onlyAvailable: q.get('disponibles') === '1', offers: q.get('ofertas') === '1',
  };
}
