import { z } from 'zod';
import { stockHealth } from '../lib/catalog';
import type { RetailData } from '../lib/contracts';
import { calculateUnitPrice } from '../lib/pricing';
import { stockOverview } from '../lib/reports';
import { supabase } from '../lib/supabase';

// Mirror the existing order manager's list RPC. Discard unused contact fields.
const ordersSchema = z.array(z.object({
  id: z.string().uuid(),
  status: z.enum(['pending', 'confirmed', 'cancelled', 'converted']),
  created_at: z.string(),
  sale_id: z.string().uuid().nullish(),
  customer_name: z.string().nullish().transform((s) => s ?? ''),
  address: z.string().nullish().transform((s) => s ?? ''),
  payment_method: z.string().nullish(),
  total_minor: z.number(),
  items: z.array(z.object({
    variant_id: z.string().uuid().nullable(), label: z.string(), quantity: z.number(), price_minor: z.number(),
  })),
}));

export function canReadOrders(data: RetailData) {
  return data.permissions.manage_business && ['admin', 'owner'].includes(data.profile.role);
}

export async function listOrders(data: RetailData, signal: AbortSignal) {
  if (!canReadOrders(data)) return [];
  if (!supabase) throw new Error('Conexión no disponible.');
  const result = await supabase.rpc('storefront_list_orders_v1').abortSignal(signal);
  if (result.error) throw result.error;
  return ordersSchema.parse(result.data);
}

export function storeItems(data: RetailData) {
  const stocks = new Map(data.stocks.map(s => [s.variant_id, s]));
  return stockOverview(data).map(({product, variant, available, incoming}) => {
    const state = stockHealth(available, variant.min_stock);
    const stock = stocks.get(variant.id);
    return {
      id: variant.id, productId: product.id, name: [product.brand, product.model, variant.name].filter(Boolean).join(' · '),
      model: product.model, category: product.category, brand: product.brand, variantName: variant.name,
      price: calculateUnitPrice(variant.price, data.settings.tax_rate)?.total ?? null,
      sku: variant.sku, stock: available, reserved: stock?.reserved_web ?? 0, incoming,
      low: state === 'low', state, image: product.images[0] ?? null,
    };
  });
}
