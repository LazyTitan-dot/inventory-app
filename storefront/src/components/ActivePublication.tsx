import { useEffect, useMemo } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import type { CommercialVariant } from '../data/commercial/contract';
import { productPublication } from '../data/product-publication';
import { productAtPath } from '../integration/product-links';

// The store switches variants with the History API, without a page request.
// Keep the document's product data in sync even when inventory is refreshed.
export function ActivePublication({ products }: { products: CommercialVariant[] }) {
  const pathname = usePathname();
  const query = useSearchParams();
  const item = useMemo(() => {
    const p = productAtPath(pathname + '?' + query, products);
    return p && productPublication(p, products);
  }, [pathname, query, products]);

  useEffect(() => {
    document.title = item?.title ?? 'S-mart Living | Tienda online';
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute('content', item?.description ??
      'Explora el catálogo de tecnología y electrodomésticos de S-mart Living.');
    // Next emits these on direct product links. Replace their values on
    // navigation, and don't leave an old offer attached to the cart or home.
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (item && !canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    if (item) canonical?.setAttribute('href', item.url);
    else canonical?.removeAttribute('href');
    const fields = {
      'og:title': item?.title, 'og:description': item?.description, 'og:url': item?.url,
      'og:image': item?.image, 'og:image:alt': item?.name,
      'twitter:title': item?.title, 'twitter:description': item?.description, 'twitter:image': item?.image,
      'product:price:amount': item?.price, 'product:price:currency': item && 'DOP',
    };
    for (const [key, value] of Object.entries(fields)) {
      const tag = document.querySelector(`meta[property="${key}"],meta[name="${key}"]`);
      if (value) tag?.setAttribute('content', value);
      else tag?.removeAttribute('content');
    }
  }, [item]);

  return item ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: item.json }} /> : null;
}
