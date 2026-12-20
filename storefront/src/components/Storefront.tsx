'use client';
import type { CommercialSnapshot } from '../data/commercial/contract';
import { HttpCommercialRepository } from '../data/commercial/repository';
import { CommercialSession } from './CommercialSession';
const readCommercial = () => new HttpCommercialRepository().snapshot();
export function Storefront({
  catalog = false,
  productSlug, initial, children,
}: { catalog?: boolean; productSlug?: string; initial?: CommercialSnapshot; children?: React.ReactNode } = {}) {
  return <CommercialSession initial={initial} read={readCommercial} catalog={catalog} productSlug={productSlug}>{children}</CommercialSession>;
}
