import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inStockCampaigns } from '../src/data/commercial/content.ts';

const banner = { id: 'banner', title: 'TV', target: 'samsung' };
const generic = { id: 'all', title: 'Selección de la tienda', target: null };
const promo = { id: 'promo', title: 'Oferta', target: 'hisense' };
const soldOut = { id: 'tv-55', slug: 'samsung', available: false };
const available = { id: 'tv-65', slug: 'samsung', available: true };

test('campaigns target an in-stock variant and retain projected campaign order', () => {
  const result = inStockCampaigns({ banners: [generic, banner], promos: [promo] }, [
    soldOut, available, { id: 'ac', slug: 'hisense', available: false },
  ]);
  assert.equal(result.variant('samsung'), 'tv-65');
  assert.equal(result.variant('hisense'), undefined);
  assert.deepEqual(result.banners.map(x => x.id), ['all', 'banner']);
  assert.deepEqual(result.promos, []);
});

test('managed banners and promotions disappear when there is no relevant available stock', () => {
  const campaigns = { banners: [banner, generic], promos: [promo, generic] };
  const filtered = inStockCampaigns(campaigns, [soldOut]);
  assert.deepEqual(filtered.banners, []);
  assert.deepEqual(filtered.promos, []);
  assert.equal(filtered.variant('samsung'), undefined);
});

test('managed Principal flag survives the public feed and availability filter', async () => {
  const { projectCampaigns } = await import('../src/data/commercial/content.ts');
  const legacy = projectCampaigns({ banners: [], promos: [] });
  assert.equal(legacy.managedPrincipal, undefined);
  const projected = projectCampaigns({ managedPrincipal: true, banners: [], promos: [] });
  assert.equal(inStockCampaigns(projected, []).managedPrincipal, true);
});
