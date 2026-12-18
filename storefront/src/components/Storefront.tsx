'use client';
import * as React from 'react';
import { HttpCommercialRepository } from '../data/commercial/repository';
import { CommercialSession } from './CommercialSession';
import type { HomePayload } from '../integration/shadow-home';

async function loadVisual(kind: 'home' | 'shop', signal: AbortSignal): Promise<HomePayload> {
  const r = await fetch('/catalog-visuals/' + kind + '.json', { signal });
  if (!r.ok) throw Error('Recurso visual no disponible');
  return r.json();
}
const readCommercial = () => new HttpCommercialRepository().snapshot();
export function Storefront({
  catalog = false,
  productSlug,
}: { catalog?: boolean; productSlug?: string } = {}) {
  const [visuals, setVisuals] = React.useState<{ home: HomePayload; shop: HomePayload } | null>(null);
  const [error, setError] = React.useState(false);
  React.useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 15000);
    const { signal } = controller;
    Promise.all([loadVisual('home', signal), loadVisual('shop', signal)])
      .then(([home, shop]) => {
        if (active) setVisuals({ home, shop });
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);
  return (
    <CommercialSession
      home={visuals?.home}
      shop={visuals?.shop}
      visualError={error}
      read={readCommercial}
      catalog={catalog}
      productSlug={productSlug}
    />
  );
}
