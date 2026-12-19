'use client';
import { HttpCommercialRepository } from '../data/commercial/repository';
import { CommercialSession } from './CommercialSession';
const readCommercial = () => new HttpCommercialRepository().snapshot();
export function Storefront({
  catalog = false,
  productSlug,
}: { catalog?: boolean; productSlug?: string } = {}) {
  return <CommercialSession read={readCommercial} catalog={catalog} productSlug={productSlug} />;
}
