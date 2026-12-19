import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { Storefront } from '../../../src/components/Storefront';
import { catalogOrigin } from '../../../src/server/catalog-origin';
import { validateSnapshot } from '../../../src/data/commercial/repository';
import { purchaseName } from '../../../src/data/product-facts';
import { storefrontProducts } from '../../../src/data/editorial';
import { commercialMoney } from '../../../src/data/commercial/contract';
import { productPath, storeOrigin, validSlug } from '../../../src/integration/product-links';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ variante?: string | string[] }> };
const publicProduct = cache(async (slug: string, variant: string | undefined) => {
  if (!validSlug(slug) || (variant && !/^[a-zA-Z0-9_-]{1,120}$/.test(variant))) notFound();
  const response = await fetch(catalogOrigin + 'products', {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error('Catálogo comercial no disponible');
  const data = await response.json();
  if (data?.mode !== 'commercial-fixture' || !Array.isArray(data.products)) throw Error('Catálogo comercial no disponible');
  const { products: published } = validateSnapshot({
    mode: 'commercial',
    products: data.products.map((p: Record<string, unknown>) => {
      if (p.source !== 'commercial-fixture') throw Error('Origen inválido');
      return { ...p, source: 'commercial' };
    }),
  });
  const products = storefrontProducts(published);
  const p = products.find(p => p.slug === slug && (!variant || p.id === variant));
  if (!p) notFound();
  return { p, products };
});
async function resolve(props: Props) {
  const { slug } = await props.params;
  const { variante } = await props.searchParams;
  if (Array.isArray(variante)) notFound();
  return publicProduct(slug, variante);
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { p, products } = await resolve(props);
  const title = p.brand + ' ' + purchaseName(p.name, p.variantName) + ' | S-Mart Living';
  const description = [commercialMoney(p.priceMinor), p.available ? 'Disponible' : 'Agotado', p.spec.trim()].filter(Boolean).join(' · ');
  const url = storeOrigin + productPath(p, products);
  const image = storeOrigin + p.img;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'S-Mart Living', type: 'website', images: [{ url: image, alt: p.name }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    other: { 'product:price:amount': (p.priceMinor / 100).toFixed(2), 'product:price:currency': 'DOP' },
  };
}
export default async function ProductPage(props: Props) {
  const { p } = await resolve(props);
  return <Storefront productSlug={p.slug} />;
}
