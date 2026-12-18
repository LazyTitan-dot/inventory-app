import type { Product } from './contracts';

export const burgundyProductId = '98b211d2-5489-4a5d-a229-9d8013ca3dc6';
export const isBurgundyUltra = (p?: Product | null) => p?.productId === burgundyProductId
  && p.variantId === 'ea906094-1f0a-43f8-9ca0-f1c9eedc68b9'
  && /256 GB\s*·\s*Burgundy/i.test(p.variantName ?? '');
