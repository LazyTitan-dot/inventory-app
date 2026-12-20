import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { Storefront } from '../../../src/components/Storefront';
import { publicCatalog } from '../../../src/server/public-catalog';
import { PublicProduct } from '../../../src/server/PublicSummary';
import { productPublication } from '../../../src/data/product-publication';
import { validSlug } from '../../../src/integration/product-links';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ variante?: string | string[] }> };
const publicProduct = cache(async (slug: string, variant: string | undefined) => {
  if (!validSlug(slug) || (variant !== undefined && !/^[a-zA-Z0-9_-]{1,120}$/.test(variant))) notFound();
  const products = await publicCatalog();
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
  const { title, description, url, image, price } = productPublication(p, products);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'S-Mart Living', type: 'website', images: [{ url: image, alt: p.name }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    other: { 'product:price:amount': price, 'product:price:currency': 'DOP' },
  };
}
export default async function ProductPage(props: Props) {
  const { p, products } = await resolve(props);
  return <Storefront productSlug={p.slug}><PublicProduct p={p} products={products} /></Storefront>;
}
