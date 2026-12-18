export interface Campaign {
  id: string;
  title: string;
  target: string | null;
  subtitle?: string;
  asset?: string | null;
  slot?: string;
  code?: string;
}
export interface Campaigns {
  banners: Campaign[];
  promos: Campaign[];
  managedPrincipal?: boolean;
}
const pattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function projectCampaigns(value: unknown): Campaigns {
  if (!value || typeof value !== 'object' || !('banners' in value) || !('promos' in value))
    throw Error('Contenido inválido');
  const data = value;
  function valid(items: unknown, banner: boolean): boolean {
    return (
      Array.isArray(items) &&
      items.length <= 10000 &&
      items.every(
        (item) =>
          item &&
          typeof item.title === 'string' &&
          typeof item.id === 'string' &&
          /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(item.id) &&
          (item.target === null ||
            (typeof item.target === 'string' && pattern.test(item.target))) &&
          (banner
            ? typeof item.subtitle === 'string' &&
              ['Principal', 'Franja superior'].includes(item.slot) &&
              (item.asset === null || item.asset === '/api/catalog/v1/banner-media/' + item.id)
            : typeof item.code === 'string'),
      )
    );
  }
  if (!data || !valid(data.banners, true) || !valid(data.promos, false))
    throw Error('Contenido comercial inválido');
  const clean = (x: Campaign) => ({ id: x.id, title: x.title, target: x.target });
  return {
    ...('managedPrincipal' in data && data.managedPrincipal === true ? { managedPrincipal: true } : {}),
    banners: (data.banners as Campaign[]).map((b) => ({
      ...clean(b),
      slot: b.slot,
      subtitle: b.subtitle,
      asset: b.asset,
    })),
    promos: (data.promos as Campaign[]).map((p) => ({ ...clean(p), code: p.code })),
  };
}

/** Resolve a managed campaign to an in-stock public variant, even when a
 * published but sold-out variant is sorted first. Upstream remains authoritative
 * for campaign dates and any narrower promotion scope not in the public feed.
 */
export function inStockCampaigns(
  campaigns: Campaigns,
  products: readonly { id: string; slug?: string; available: boolean }[],
): Campaigns & { variant: (slug: string) => string | undefined } {
  const bySlug = new Map<string, string>();
  let anyAvailable = false;
  for (const { slug, available, id } of products) {
    if (!available) continue;
    anyAvailable = true;
    if (slug && !bySlug.has(slug)) bySlug.set(slug, id);
  }
  const variant = (slug: string) => bySlug.get(slug);
  const hasStock = (campaign: Campaign) =>
    campaign.target === null ? anyAvailable : bySlug.has(campaign.target);
  return {
    ...(campaigns.managedPrincipal ? { managedPrincipal: true } : {}),
    banners: campaigns.banners.filter(hasStock),
    promos: campaigns.promos.filter(hasStock),
    variant,
  };
}
