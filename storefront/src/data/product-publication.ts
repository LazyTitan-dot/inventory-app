import type { CommercialVariant } from './commercial/contract';
import { commercialMoney } from './commercial/contract';
import { brandedPurchaseName } from './product-facts';
import { productPath, storeOrigin } from '../integration/product-links';

export function productPublication(p: CommercialVariant, products: readonly CommercialVariant[]) {
  const path = productPath(p, products);
  if (!path) throw Error('Enlace de producto inválido');
  const url = storeOrigin + path;
  const image = storeOrigin + p.img;
  const name = brandedPurchaseName(p.brand, p.name, p.variantName);
  const price = (p.priceMinor / 100).toFixed(2);
  const stock = p.available ? 'Disponible' : 'Agotado';
  const description = [commercialMoney(p.priceMinor), stock, p.spec.trim()].filter(Boolean).join(' · ');
  const title = name + ' | S-Mart Living';
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name, url, image, description,
    sku: p.variantId,
    ...(p.model && { model: p.model }),
    ...(p.brand && { brand: { '@type': 'Brand', name: p.brand } }),
    offers: {
      '@type': 'Offer', url, price, priceCurrency: p.currency,
      availability: 'https://schema.org/' + (p.available ? 'InStock' : 'OutOfStock'),
    },
  };
  // Published text can include markup. A literal '<' can end a JSON-LD script.
  const json = JSON.stringify(schema).replace(/</g, '\\u003c');
  return { name, title, description, url, image, price, stock, json };
}
