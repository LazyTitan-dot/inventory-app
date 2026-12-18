import type { Product } from './contracts';

export const hisenseAc122ce = 'e5c0d378-0630-47a0-bbd1-40d93e6afb0a';
export const isHisenseUltra = (p?: Product | null) =>
  p?.productId === hisenseAc122ce && p.variantId === 'f3397a54-0639-49d1-a554-3676744a5e8a';

export const hisenseDimensions = [
  { label: 'Unidad interior', width: '79', height: '25,5', depth: '20,3', weight: '8,5', wide: true },
  { label: 'Unidad exterior', width: '66', height: '48,2', depth: '24', weight: '25', wide: false },
] as const;
export const hisenseSpecSheet = 'https://nidux-stores.s3.amazonaws.com/10635/ft-hisense-ce.pdf#page=2';
