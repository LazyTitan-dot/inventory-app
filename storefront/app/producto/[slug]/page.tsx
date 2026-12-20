import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { Storefront } from '../../../src/components/Storefront';
import { initialCatalog, publicCatalog } from '../../../src/server/public-catalog';
import { PublicProduct } from '../../../src/server/PublicSummary';
import { productPublication } from '../../../src/data/product-publication';
import { validSlug } from '../../../src/integration/product-links';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ variante?: string | string[] }> };
const publicProduct = cache(async (slug: string, variant: string | undefined) => {
  if (!validSlug(slug) || (variant !== undefined && !/^[a-zA-Z0-9_-]{1,120}$/.test(variant))) notFound();
  // Failure to read publication is distinct from an absent product. Keep
  // the requested variant in the URL for an interactive or manual retry.
  const products = await publicCatalog().catch(() => null);
  if (!products) return { p: null, products, slug, variant };
  const p = products.find(p => p.slug === slug && (!variant || p.id === variant));
  if (!p) notFound();
  return { p, products, slug, variant };
});
async function resolve(props: Props) {
  const { slug } = await props.params;
  const { variante } = await props.searchParams;
  if (Array.isArray(variante)) notFound();
  return publicProduct(slug, variante);
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { p, products } = await resolve(props);
  if (!p) return { title: 'Producto | S-Mart Living' };
  const { title, description, url, image, price } = productPublication(p, products);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'S-Mart Living', type: 'website', images: [{ url: image, alt: p.name }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    other: { 'product:price:amount': price, 'product:price:currency': 'DOP' },
  };
}
export default async function ProductPage(props: Props) {
  const { p, products, slug, variant } = await resolve(props);
  if (!p) return <Storefront productSlug={slug}>
    <section className="opening-error">
      <h1>No pudimos cargar este producto</h1>
      <a className="public-back" href={'/producto/' + slug + (variant ? '?variante=' + variant : '')}>Reintentar</a>
      <a className="public-back" href="/catalogo">Volver al catálogo</a>
    </section>
  </Storefront>;
  return <Storefront productSlug={p.slug} initial={initialCatalog(products)}>
    <PublicProduct p={p} products={products} />
  </Storefront>;
}
