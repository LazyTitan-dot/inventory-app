import type { CommercialVariant } from '../data/commercial/contract';
import { commercialMoney } from '../data/commercial/contract';
import { brandedPurchaseName, productFacts } from '../data/product-facts';
import { productPublication } from '../data/product-publication';
import { isHisenseUltra } from '../data/hisense-ultra';
import { coverFraming, detailImage } from '../integration/catalog-image';
import { catalogOptions } from '../integration/catalog-facets';
import { productPath, variantPath } from '../integration/product-links';
import { selectProducts } from '../integration/shop-actions';

type Props = { products: CommercialVariant[] };

export function PublicCatalog({ products, query }: Props & { query: string }) {
  const options = catalogOptions('/catalogo?' + query, products);
  const items = selectProducts(products, options);
  // Count against the whole publication. A filter can hide a sibling
  // without making its slug unique.
  const slugs = new Map<string, number>();
  for (const { slug } of products) slugs.set(slug, (slugs.get(slug) ?? 0) + 1);
  return <section className="public-catalog">
    <h1>{options.cat === 'Todos' ? 'Catálogo' : options.cat}</h1>
    {items.length ? <ul>
      {items.map(p => {
        const url = variantPath(p, slugs.get(p.slug) !== 1);
        if (!url) return null;
        return <li key={p.id}>
          <a href={url}>
            <span>{brandedPurchaseName(p.brand, p.name, p.variantName)}</span>
            <strong>{commercialMoney(p.priceMinor)}</strong>
            <small>{p.available ? 'Disponible' : 'Agotado'}</small>
          </a>
        </li>;
      })}
    </ul> : <p>No encontramos productos con estos filtros.</p>}
    {query && <a className="public-back" href="/catalogo">Ver todo el catálogo</a>}
  </section>;
}

export function PublicProduct({ p, products }: Props & { p: CommercialVariant }) {
  const item = productPublication(p, products);
  const facts = productFacts(p);
  const scale = coverFraming(p.id, p.img)?.detail ?? (isHisenseUltra(p) ? 1.12 : undefined);
  const siblings = products.filter(other => other.productId === p.productId && other.id !== p.id);
  return <article className="public-product">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: item.json }} />
    <a className="public-back" href="/catalogo">Volver al catálogo</a>
    <div className="public-summary">
      <img {...detailImage(p.img, scale)} fetchPriority="high" alt={item.name} width={480} height={400} />
      <div>
        <h1>{item.name}</h1>
        <p className="public-price">{commercialMoney(p.priceMinor)}</p>
        <p>{item.stock} · ITBIS incluido</p>
        {facts.warranty && <p>{facts.warranty}</p>}
        {p.spec.trim() && <p>{p.spec}</p>}
        <p>Entrega gratis en Santo Domingo. Envío nacional por cotizar.</p>
        {siblings.length > 0 && <nav aria-label="Otras variantes">
          {siblings.map(other => <a key={other.id} href={productPath(other, products) ?? undefined}>
            {other.variantName} · {commercialMoney(other.priceMinor)}
          </a>)}
        </nav>}
        <noscript><p>Activa JavaScript para añadir este producto al carrito y enviar una solicitud.</p></noscript>
      </div>
    </div>
  </article>;
}
