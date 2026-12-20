import { Storefront } from '../../src/components/Storefront';
import { initialCatalog, publicCatalog } from '../../src/server/public-catalog';
import { PublicCatalog } from '../../src/server/PublicSummary';

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CatalogPage({ searchParams }: Props) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) query.append(key, v);
  }
  // A failed first read must leave the interactive retry path available.
  const products = await publicCatalog().catch(() => null);
  return <Storefront catalog initial={initialCatalog(products)}>
    {products ? <PublicCatalog products={products} query={query.toString()} /> :
      <section className="opening-error">
        <h1>Catálogo</h1>
        <p>No pudimos cargar los productos. <a className="public-back" href="/catalogo">Reintentar</a></p>
      </section>}
  </Storefront>;
}
