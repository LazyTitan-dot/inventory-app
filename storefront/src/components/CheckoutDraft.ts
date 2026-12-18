import { createContext, type Dispatch, type SetStateAction } from 'react';
import type { useOrders } from './useOrders';
import type { Fulfillment } from './orderFulfillment';

export type CheckoutDraft = {
  name: string;
  phone: string;
  address: string;
  unit: string;
  sector: string;
  city: string;
  province: string;
  postal: string;
  pickup: boolean;
};
export const emptyCheckoutDraft = (): CheckoutDraft => ({
  name: '', phone: '', address: '', unit: '', sector: '', city: '', province: '', postal: '', pickup: false,
});
export function checkoutFulfillment(draft: CheckoutDraft): Fulfillment | null {
  if (draft.pickup) return 'pickup';
  if (!draft.province) return null;
  return ['Distrito Nacional', 'Santo Domingo'].includes(draft.province) ? 'santo-domingo' : 'outside';
}
export const dominicanProvinces = [
  'Distrito Nacional', 'Azua', 'Bahoruco', 'Barahona', 'Dajabón', 'Duarte', 'El Seibo', 'Elías Piña',
  'Espaillat', 'Hato Mayor', 'Hermanas Mirabal', 'Independencia', 'La Altagracia', 'La Romana', 'La Vega',
  'María Trinidad Sánchez', 'Monseñor Nouel', 'Monte Cristi', 'Monte Plata', 'Pedernales', 'Peravia',
  'Puerto Plata', 'Samaná', 'San Cristóbal', 'San José de Ocoa', 'San Juan', 'San Pedro de Macorís',
  'Sánchez Ramírez', 'Santiago', 'Santiago Rodríguez', 'Santo Domingo', 'Valverde',
] as const;
export function matchProvince(province: string, code: string) {
  const norm = (value:string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
    .replace(/^provincia(?: de)?\s+/, '').replace(/\s+province$/, '').replace(/[^a-z]/g, '');
  if (/^(?:DO-)?01$/i.test(code) || ['distritonacional','dn','nationaldistrict'].includes(norm(province))) return 'Distrito Nacional';
  if (/^(?:DO-)?32$/i.test(code)) return 'Santo Domingo';
  return dominicanProvinces.find(p => norm(p) === norm(province)) ?? '';
}
export const CheckoutDraftContext = createContext<{
  draft: CheckoutDraft;
  setDraft: Dispatch<SetStateAction<CheckoutDraft>>;
  order: ReturnType<typeof useOrders>;
} | null>(null);
