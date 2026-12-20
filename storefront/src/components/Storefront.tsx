'use client';
import { HttpCommercialRepository } from '../data/commercial/repository';
import { CommercialSession } from './CommercialSession';
const readCommercial = () => new HttpCommercialRepository().snapshot();
export function Storefront({
  catalog = false,
  productSlug, children,
}: { catalog?: boolean; productSlug?: string; children?: React.ReactNode } = {}) {
  return <CommercialSession read={readCommercial} catalog={catalog} productSlug={productSlug}>{children}</CommercialSession>;
}
